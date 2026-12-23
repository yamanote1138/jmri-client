/**
 * Throttle control manager
 */

import { EventEmitter } from 'eventemitter3';
import { WebSocketClient } from '../core/websocket-client.js';
import type { TypedReply, TypedRequest } from '../types/protocol.js';
import type { ThrottleClient } from '../generated/throttle/throttle-client.js';
import type { ThrottleServer } from '../generated/throttle/throttle-server.js';
import { JmriClientError } from '../types/errors.js';
import {
  ThrottleAcquireOptions,
  ThrottleFunctionKey,
  ThrottleState,
  isThrottleFunctionKey,
  isValidSpeed
} from '../types/throttle.js';

/** Speeds at or below this count as stopped */
const MIN_BRAKE_SPEED = 0.01;
const DEFAULT_BRAKE_STEP_MS = 100;

/** How to release a throttle */
export interface ReleaseOptions {
  /** Slow a moving locomotive to a stop over this many milliseconds before releasing */
  brakeMs?: number;
  /** Time between speed steps while braking (default 100) */
  brakeStepMs?: number;
}

/**
 * Manages multiple throttles
 */
export class ThrottleManager extends EventEmitter {
  private client: WebSocketClient;
  private throttles: Map<string, ThrottleState> = new Map();
  /** Throttles this client released: JMRI's last confirmations may still arrive, and aren't "lost" throttles */
  private released: Set<string> = new Set();
  /** The throttle held for each requested connection and address, so a repeat request finds it */
  private held: Map<string, string> = new Map();
  /** Acquisitions waiting for JMRI's reply, so a second request for the same locomotive joins the first */
  private acquiring: Map<string, Promise<string>> = new Map();
  private clientId: string;

  constructor(client: WebSocketClient) {
    super();
    this.client = client;
    // Generate a unique client ID
    this.clientId = `jmri-client-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Listen for throttle updates
    this.client.on('update', (message: any) => {
      if (message.type === 'throttle') {
        this.handleThrottleUpdate(message);
      }
    });

    // Clean up throttles on disconnect
    this.client.on('disconnected', () => {
      this.handleDisconnect();
    });
  }

  /**
   * Acquire a throttle for a locomotive.
   * The throttle's state starts from what JMRI reports in its reply (speed, direction, functions).
   * Acquiring an address this client already holds returns the existing throttle.
   */
  async acquireThrottle(options: ThrottleAcquireOptions): Promise<string> {
    // No prefix means JMRI's default connection, which is not the same slot as a named one
    const slot = `${options.prefix ?? ''}|${options.address}`;

    const heldId = this.held.get(slot);
    if (heldId !== undefined && this.throttles.get(heldId)?.acquired) {
      return heldId;
    }

    const pending = this.acquiring.get(slot);
    if (pending) {
      return pending;
    }

    const acquisition = this.requestThrottle(options).then(id => {
      this.held.set(slot, id);
      return id;
    });
    this.acquiring.set(slot, acquisition);
    try {
      return await acquisition;
    } finally {
      this.acquiring.delete(slot);
    }
  }

  /** Ask JMRI for a throttle and record it */
  private async requestThrottle(options: ThrottleAcquireOptions): Promise<string> {
    // Name the throttle after this client, the connection and the address, so each is unique
    const throttleName = `${this.clientId}-${options.prefix ? `${options.prefix}-` : ''}${options.address}`;

    const response = await this.client.request({
      type: 'throttle',
      data: {
        name: throttleName,
        address: options.address,
        ...(options.isLongAddress !== undefined && { isLongAddress: options.isLongAddress }),
        ...(options.prefix !== undefined && { prefix: options.prefix })
      }
    });

    // JMRI returns the throttle ID in the "throttle" field, or we can use our name
    const throttleId = response.data?.throttle || throttleName;

    const state: ThrottleState = {
      id: throttleId,
      address: options.address,
      speed: 0,
      forward: true,
      functions: new Map(),
      prefix: response.data?.prefix ?? options.prefix,
      acquired: true
    };
    this.applyUpdate(state, response.data);

    this.throttles.set(throttleId, state);
    this.released.delete(throttleId);
    this.emit('throttle:acquired', throttleId);

    return throttleId;
  }

  /**
   * Release a throttle.
   * With `brakeMs`, a moving locomotive is slowed to a stop over that time first. A failure
   * during the slowdown ends it early; the throttle is still released.
   */
  async releaseThrottle(throttleId: string, options: ReleaseOptions = {}): Promise<void> {
    const state = this.throttles.get(throttleId);
    if (!state) {
      throw new JmriClientError('THROTTLE_NOT_FOUND', `Throttle not found: ${throttleId}`);
    }

    if (options.brakeMs && options.brakeMs > 0 && state.speed > MIN_BRAKE_SPEED) {
      await this.brake(throttleId, state.speed, options.brakeMs, options.brakeStepMs ?? DEFAULT_BRAKE_STEP_MS);
    }

    await this.client.request({
      type: 'throttle',
      data: {
        throttle: throttleId,
        release: null
      }
    });

    this.throttles.delete(throttleId);
    this.forget(throttleId);
    this.released.add(throttleId);
    if (this.released.size > 100) {
      this.released.delete(this.released.values().next().value as string);
    }
    this.emit('throttle:released', throttleId);
  }

  /**
   * Step the speed down in a straight line to zero. Stops quietly on the first failure.
   */
  private async brake(throttleId: string, startSpeed: number, brakeMs: number, stepMs: number): Promise<void> {
    const steps = Math.max(1, Math.ceil(brakeMs / stepMs));
    try {
      for (let i = 1; i < steps; i++) {
        await this.setSpeed(throttleId, Math.max(0, startSpeed * (1 - i / steps)));
        await new Promise(resolve => setTimeout(resolve, stepMs));
      }
      await this.setSpeed(throttleId, 0);
    } catch {
      // Connection trouble or a vanished throttle: go on to release
    }
  }

  /**
   * Set throttle speed (0.0 to 1.0)
   */
  async setSpeed(throttleId: string, speed: number): Promise<void> {
    const state = this.throttles.get(throttleId);
    if (!state) {
      throw new JmriClientError('THROTTLE_NOT_FOUND', `Throttle not found: ${throttleId}`);
    }

    if (!isValidSpeed(speed)) {
      throw new JmriClientError('INVALID_SPEED', `Invalid speed: ${speed}. Must be between 0.0 and 1.0`);
    }

    const message: TypedRequest<'throttle'> = {
      type: 'throttle',
      data: {
        throttle: throttleId,
        speed
      }
    };

    // JMRI confirms a change by sending the new state back; the state updates then
    this.client.send(message);

  }

  /**
   * Set throttle direction
   */
  async setDirection(throttleId: string, forward: boolean): Promise<void> {
    const state = this.throttles.get(throttleId);
    if (!state) {
      throw new JmriClientError('THROTTLE_NOT_FOUND', `Throttle not found: ${throttleId}`);
    }

    const message: TypedRequest<'throttle'> = {
      type: 'throttle',
      data: {
        throttle: throttleId,
        forward
      }
    };

    // JMRI confirms a change by sending the new state back; the state updates then
    this.client.send(message);

  }

  /**
   * Set throttle function (F0-F84)
   */
  async setFunction(throttleId: string, functionKey: ThrottleFunctionKey, value: boolean): Promise<void> {
    const state = this.throttles.get(throttleId);
    if (!state) {
      throw new JmriClientError('THROTTLE_NOT_FOUND', `Throttle not found: ${throttleId}`);
    }

    if (!isThrottleFunctionKey(functionKey)) {
      throw new JmriClientError('INVALID_FUNCTION_KEY', `Invalid function key: ${functionKey}`);
    }

    const message: TypedRequest<'throttle'> = {
      type: 'throttle',
      data: { throttle: throttleId, [functionKey]: value } as ThrottleClient
    };

    // JMRI confirms a change by sending the new state back; the state updates then
    this.client.send(message);

  }

  /**
   * Set throttle to idle (speed to 0, maintain direction). JMRI's JSON throttle has no separate emergency stop.
   */
  async idle(throttleId: string): Promise<void> {
    await this.setSpeed(throttleId, 0);
  }

  /**
   * Get throttle state
   */
  getThrottleState(throttleId: string): ThrottleState | undefined {
    return this.throttles.get(throttleId);
  }

  /**
   * Find the throttle this client holds for an address (and connection prefix, if given)
   */
  getThrottleByAddress(address: number, prefix?: string): ThrottleState | undefined {
    for (const state of this.throttles.values()) {
      if (state.address === address && (prefix === undefined || state.prefix === prefix)) {
        return state;
      }
    }
    return undefined;
  }

  /**
   * Get all throttle IDs
   */
  getThrottleIds(): string[] {
    return Array.from(this.throttles.keys());
  }

  /**
   * Get all throttle states
   */
  getAllThrottles(): ThrottleState[] {
    return Array.from(this.throttles.values());
  }

  /**
   * Release all throttles
   */
  async releaseAllThrottles(options: ReleaseOptions = {}): Promise<void> {
    const throttleIds = this.getThrottleIds();

    // One at a time: JMRI handles a client's messages in order, and the braking stays easy to follow
    for (const throttleId of throttleIds) {
      try {
        await this.releaseThrottle(throttleId, options);
      } catch (error) {
        // Continue releasing others even if one fails
        this.emit('error', error);
      }
    }
  }

  /**
   * Handle unsolicited throttle updates from JMRI
   */
  private handleThrottleUpdate(message: TypedReply<'throttle'>): void {
    const throttleId = message.data?.throttle;
    if (!throttleId) {
      return;
    }

    const state = this.throttles.get(throttleId);
    if (!state) {
      // Not one we hold: a late confirmation for a throttle we released is expected, anything else was taken from us
      if (!this.released.has(throttleId)) {
        this.emit('throttle:lost', throttleId);
      }
      return;
    }

    this.applyUpdate(state, message.data);

    this.emit('throttle:updated', throttleId, message.data);
  }

  /** Drop a throttle from the table of held throttles */
  private forget(throttleId: string): void {
    for (const [slot, id] of this.held) {
      if (id === throttleId) this.held.delete(slot);
    }
  }

  /**
   * Copy the speed, direction and function states JMRI reported onto a throttle's state
   */
  private applyUpdate(state: ThrottleState, data: Partial<ThrottleServer> | undefined): void {
    if (!data) return;
    if (data.speed !== undefined) state.speed = data.speed;
    if (data.forward !== undefined) state.forward = data.forward;
    for (const [key, value] of Object.entries(data)) {
      if (isThrottleFunctionKey(key) && typeof value === 'boolean') {
        state.functions.set(key, value);
      }
    }
  }

  /**
   * JMRI releases a client's throttles when its connection ends, so none survives a disconnect
   */
  private handleDisconnect(): void {
    this.held.clear();
    for (const throttleId of this.throttles.keys()) {
      this.emit('throttle:lost', throttleId);
    }
    this.throttles.clear();
  }
}
