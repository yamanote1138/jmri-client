/**
 * Power control manager
 */

import { EventEmitter } from 'eventemitter3';
import { WebSocketClient } from '../core/websocket-client.js';
import { PowerState } from '../types/jmri-messages.js';
import type { TypedReply } from '../types/protocol.js';

/**
 * Manages track power control
 */
export class PowerManager extends EventEmitter {
  private client: WebSocketClient;
  /** Last state JMRI reported for each connection, by prefix */
  private states: Map<string, PowerState> = new Map();
  /** Prefix of the connection JMRI treats as the default */
  private defaultPrefix: string | undefined;

  constructor(client: WebSocketClient) {
    super();
    this.client = client;

    // Listen for power updates
    this.client.on('update', (message: any) => {
      if (message.type === 'power') {
        this.record(message.data);
      }
    });

    // Power may have changed while the connection was down
    this.client.on('reconnected', () => {
      void this.refresh();
    });
  }

  /** Read the power state again for every connection seen so far, announcing any change */
  private async refresh(): Promise<void> {
    await Promise.all([...this.states.keys()].map(async prefix => {
      try {
        await this.getPower(prefix || undefined);
      } catch (error) {
        this.emit('error', error);
      }
    }));
  }

  /**
   * Get current track power state
   * @param prefix - Optional JMRI connection prefix to target a specific hardware connection
   */
  async getPower(prefix?: string): Promise<PowerState> {
    const response = await this.client.request({
      type: 'power',
      ...(prefix !== undefined && { data: { prefix } })
    });

    return this.record(response.data, prefix) ?? PowerState.UNKNOWN;
  }

  /**
   * Set track power state
   * @param state - The desired power state
   * @param prefix - Optional JMRI connection prefix to target a specific hardware connection
   * @returns The state JMRI reports in its reply
   */
  async setPower(state: PowerState, prefix?: string): Promise<PowerState> {
    const response = await this.client.request({
      type: 'power',
      method: 'post',
      data: { state, ...(prefix !== undefined && { prefix }) }
    });

    return this.record(response.data, prefix) ?? state;
  }

  /**
   * Turn track power on
   * @param prefix - Optional JMRI connection prefix to target a specific hardware connection
   */
  async powerOn(prefix?: string): Promise<PowerState> {
    return this.setPower(PowerState.ON, prefix);
  }

  /**
   * Turn track power off
   * @param prefix - Optional JMRI connection prefix to target a specific hardware connection
   */
  async powerOff(prefix?: string): Promise<PowerState> {
    return this.setPower(PowerState.OFF, prefix);
  }

  /**
   * Last power state JMRI reported (no network request)
   * @param prefix - Connection prefix; omit for the default connection
   */
  getCachedState(prefix?: string): PowerState {
    return this.states.get(prefix ?? this.defaultPrefix ?? '') ?? PowerState.UNKNOWN;
  }

  /**
   * Remember the state in a power message from JMRI and announce a change.
   * Returns the reported state, if the message had one.
   */
  private record(data: TypedReply<'power'>['data'] | undefined, requestedPrefix?: string): PowerState | undefined {
    if (data?.state === undefined) {
      return undefined;
    }
    const prefix = data.prefix ?? requestedPrefix ?? '';
    if (data.default) {
      this.defaultPrefix = prefix;
    }

    const previous = this.states.get(prefix) ?? PowerState.UNKNOWN;
    this.states.set(prefix, data.state);
    if (previous !== data.state) {
      this.emit('power:changed', data.state, prefix || undefined);
    }
    return data.state;
  }
}
