/**
 * Power control manager
 */

import { EventEmitter } from 'eventemitter3';
import { WebSocketClient } from '../core/websocket-client.js';
import { PowerState } from '../types/jmri-messages.js';
import type { TypedReply } from '../types/protocol.js';
import { JmriClientError } from '../types/errors.js';
import { powerCapable } from '../utils/power-capability.js';

/** How long setPower waits for JMRI to settle on a state after it first reports UNKNOWN */
const SETTLE_TIMEOUT_MS = 3000;

/** One of JMRI's power managers, joined to its system connection */
export interface PowerManagerInfo {
  /** Connection name, e.g. "DCC-EX TCP" */
  name: string;
  /** Connection prefix, e.g. "D" */
  prefix: string;
  /** Power state JMRI last reported for it */
  state: PowerState;
  /** True for the connection JMRI treats as its default */
  default: boolean;
  /** Class name of the connection type, when JMRI gave one */
  connectionType?: string;
  /**
   * `false` when the connection is known not to supply track power (for example a
   * programmer-only LocoNet PR2 or PR4, or LCC). `undefined` means unknown, not "yes".
   */
  powerCapable?: false;
}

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
    // JMRI can answer a post with UNKNOWN while the command station is still working,
    // then announce the real state a moment later. Listen for it before sending.
    const settled = this.watchForSettledState(prefix);
    try {
      const response = await this.client.request({
        type: 'power',
        method: 'post',
        data: { state, ...(prefix !== undefined && { prefix }) }
      });

      const reported = this.record(response.data, prefix);
      if (reported === undefined) {
        return state;
      }
      if (reported === PowerState.UNKNOWN && state !== PowerState.UNKNOWN) {
        return await settled.wait(SETTLE_TIMEOUT_MS) ?? reported;
      }
      return reported;
    } catch (error) {
      if (error instanceof JmriClientError && error.code === 'CONNECTION_LOST') {
        throw new JmriClientError(
          'CONNECTION_LOST',
          `JMRI closed the connection while setting power${prefix ? ` on connection '${prefix}'` : ''}. ` +
          'JMRI does this for a connection that cannot supply power, such as a LocoNet PR2 or PR4 programmer.'
        );
      }
      throw error;
    } finally {
      settled.stop();
    }
  }

  /**
   * List JMRI's power managers, joined to their system connections.
   * `powerCapable` is `false` for connections known not to supply power; `undefined` means unknown.
   */
  async listPowerManagers(): Promise<PowerManagerInfo[]> {
    const [managers, connections] = await Promise.all([
      this.client.requestList('power'),
      this.client.requestList('systemConnections')
    ]);

    return managers.map(m => {
      const prefix = m.prefix ?? '';
      const connection = connections.find(c => c.prefix === prefix);
      if (m.state !== undefined) {
        this.record({ ...m, prefix } as TypedReply<'power'>['data']);
      }
      const capable = powerCapable(connection);
      return {
        name: m.name ?? connection?.name ?? prefix,
        prefix,
        state: m.state ?? PowerState.UNKNOWN,
        default: m.default ?? false,
        ...(connection?.connectionType && { connectionType: connection.connectionType }),
        ...(capable === false && { powerCapable: false as const })
      };
    });
  }

  /** Remember the first settled (non UNKNOWN) state announced for a connection while a request is out */
  private watchForSettledState(prefix?: string) {
    let value: PowerState | undefined;
    let notify: (() => void) | undefined;
    const matches = (eventPrefix: string | undefined) => {
      const wanted = prefix ?? this.defaultPrefix;
      return wanted === undefined || (eventPrefix ?? '') === wanted;
    };

    const onChange = (state: PowerState, eventPrefix?: string) => {
      if (state !== PowerState.UNKNOWN && value === undefined && matches(eventPrefix)) {
        value = state;
        notify?.();
      }
    };
    this.on('power:changed', onChange);

    return {
      stop: () => { this.off('power:changed', onChange); },
      wait: (timeoutMs: number): Promise<PowerState | undefined> => {
        if (value !== undefined) {
          return Promise.resolve(value);
        }
        return new Promise(resolve => {
          const timer = setTimeout(() => resolve(undefined), timeoutMs);
          notify = () => { clearTimeout(timer); resolve(value); };
        });
      }
    };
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
