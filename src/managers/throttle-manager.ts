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

/**
 * Manages multiple throttles
 */
export class ThrottleManager extends EventEmitter {
  private client: WebSocketClient;
  private throttles: Map<string, ThrottleState> = new Map();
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
    const existing = this.getThrottleByAddress(options.address, options.prefix);
    if (existing?.acquired) {
      return existing.id;
    }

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
    this.emit('throttle:acquired', throttleId);

    return throttleId;
  }

  /**
   * Release a throttle
   */
  async releaseThrottle(throttleId: string): Promise<void> {
    const state = this.throttles.get(throttleId);
    if (!state) {
      throw new JmriClientError('THROTTLE_NOT_FOUND', `Throttle not found: ${throttleId}`);
    }

    await this.client.request({
      type: 'throttle',
      data: {
        throttle: throttleId,
        release: null
      }
    });

    this.throttles.delete(throttleId);
    this.emit('throttle:released', throttleId);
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
   * Emergency stop for a throttle (speed to 0)
   */
  async emergencyStop(throttleId: string): Promise<void> {
    await this.setSpeed(throttleId, 0);
  }

  /**
   * Set throttle to idle (speed to 0, maintain direction)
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
  async releaseAllThrottles(): Promise<void> {
    const throttleIds = this.getThrottleIds();

    for (const throttleId of throttleIds) {
      try {
        await this.releaseThrottle(throttleId);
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
      // Unknown throttle, possibly lost
      this.emit('throttle:lost', throttleId);
      return;
    }

    this.applyUpdate(state, message.data);

    this.emit('throttle:updated', throttleId, message.data);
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
    for (const throttleId of this.throttles.keys()) {
      this.emit('throttle:lost', throttleId);
    }
    this.throttles.clear();
  }
}
