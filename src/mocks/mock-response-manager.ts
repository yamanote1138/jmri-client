/**
 * Mock Response Manager
 * Generates mock JMRI responses for testing and demo purposes.
 *
 * Replies copy the wire format of a real JMRI 5.19 server: lists arrive in a `{type: "list"}`
 * envelope of `{type, data}` elements, unknown objects answer a 404 error, and every payload
 * carries the fields its JMRI schema requires.
 */

import { JmriMessage, PowerState, TurnoutState, LightState, SensorState } from '../types/jmri-messages.js';
import { mockData } from './mock-data.js';

export interface MockResponseManagerOptions {
  /**
   * Delay in milliseconds before returning responses (simulates network latency)
   * Set to 0 for instant responses
   */
  responseDelay?: number;

  /**
   * Current power state (used to track state changes)
   */
  initialPowerState?: PowerState;
}

/** JMRI's name for the virtual roster group that holds every entry */
const ALL_ENTRIES = 'All Entries';

/** The connection that answers when a request names no prefix */
const DEFAULT_PREFIX = 'D';
const DEFAULT_CONNECTION_NAME = 'DCC-EX';

/** Function keys a new throttle reports (a DCC decoder has F0-F28) */
const DEFAULT_FUNCTION_COUNT = 29;

/** Route states a client can set: 2 sets the route, 8 toggles it */
const ACTIVE_ROUTE = 2;
const TOGGLE_ROUTE = 8;
const INACTIVE_ROUTE = 4;

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const error = (code: number, message: string): JmriMessage => ({ type: 'error', data: { code, message } });
const list = (elements: Array<{ type: string; data: unknown }>): JmriMessage => ({ type: 'list', data: elements });

/** A named bean in the mock data: has a state that clients can read and, for some states, set */
interface BeanEntry { name: string; userName: string | null; state: number }

/** A memory in the mock data: its value is text (or empty) */
interface MemoryEntry { name: string; userName: string | null; value: unknown }

/** Starting states, taken from the mock lists */
const initialStates = (entries: readonly BeanEntry[]): Map<string, number> =>
  new Map(entries.map(entry => [entry.name, entry.state]));

/**
 * Manages mock responses for JMRI protocol
 */
export class MockResponseManager {
  private responseDelay: number;
  private powerState: PowerState;
  private powerStateByPrefix: Map<string, PowerState> = new Map();
  private throttles: Map<string, any> = new Map();
  private lights: Map<string, LightState> = initialStates(mockData.light.list) as Map<string, LightState>;
  private sensors: Map<string, SensorState> = initialStates(mockData.sensor.list) as Map<string, SensorState>;
  private turnouts: Map<string, TurnoutState> = initialStates(mockData.turnout.list) as Map<string, TurnoutState>;
  private routes: Map<string, number> = initialStates(mockData.route.list);
  private memories: Map<string, unknown> = new Map(mockData.memory.list.map(m => [m.name, m.value]));

  constructor(options: MockResponseManagerOptions = {}) {
    this.responseDelay = options.responseDelay ?? 50;
    this.powerState = options.initialPowerState ?? PowerState.OFF;
  }

  /**
   * Get a mock response for a given message
   */
  async getMockResponse(message: JmriMessage): Promise<JmriMessage | null> {
    // Simulate network delay
    if (this.responseDelay > 0) {
      await this.delay(this.responseDelay);
    }

    switch (message.type) {
      case 'hello':
        return { type: 'hello', data: copy(mockData.hello) };

      case 'client':
        return { type: 'client', data: { client: 'mock-message-client' } };

      case 'power':
        return this.getPowerResponse(message);

      case 'systemConnections':
        return list(mockData.systemConnection.list.map(data => ({ type: 'systemConnection', data: copy(data) })));

      case 'roster':
        return this.getRosterResponse(message);

      case 'rosterGroup':
        return this.getRosterGroupResponse();

      case 'throttle':
        return this.getThrottleResponse(message);

      case 'light':
        return this.getBeanResponse('light', message, mockData.light.list, this.lights, [LightState.ON, LightState.OFF]);

      case 'turnout':
        return this.getBeanResponse('turnout', message, mockData.turnout.list, this.turnouts, [TurnoutState.CLOSED, TurnoutState.THROWN]);

      case 'sensor':
        return this.getBeanResponse('sensor', message, mockData.sensor.list, this.sensors, [SensorState.ACTIVE, SensorState.INACTIVE]);

      case 'route':
        return this.getBeanResponse('route', message, mockData.route.list, this.routes, [ACTIVE_ROUTE, TOGGLE_ROUTE], this.toggleRoute);

      case 'memory':
        return this.getMemoryResponse(message);

      case 'ping':
        return { type: 'pong' };

      case 'goodbye':
        return { type: 'goodbye' };

      default:
        return null;
    }
  }

  /**
   * Get power response, with optional per-prefix state tracking.
   * Like JMRI, a request without a prefix is answered by the default connection.
   */
  private getPowerResponse(message: JmriMessage): JmriMessage {
    if (message.method === 'list') {
      return list([{
        type: 'power',
        data: { name: DEFAULT_CONNECTION_NAME, state: this.powerState, default: true, prefix: DEFAULT_PREFIX }
      }]);
    }

    const requested = message.data?.prefix as string | undefined;
    const isDefault = requested === undefined || requested === DEFAULT_PREFIX;
    const prefix = requested ?? DEFAULT_PREFIX;

    if (message.method === 'post' && message.data?.state !== undefined) {
      if (isDefault) {
        this.powerState = message.data.state;
      } else {
        this.powerStateByPrefix.set(prefix, message.data.state);
      }
    }

    const state = isDefault ? this.powerState : (this.powerStateByPrefix.get(prefix) ?? PowerState.UNKNOWN);
    return {
      type: 'power',
      data: { name: isDefault ? DEFAULT_CONNECTION_NAME : prefix, state, default: isDefault, prefix }
    };
  }

  /**
   * Get roster response. Filters in `data` narrow the list, as in JMRI's roster schema;
   * a group filter of "All Entries" keeps everything.
   */
  private getRosterResponse(message: JmriMessage): JmriMessage {
    if (message.method && message.method !== 'list' && message.method !== 'get') {
      return error(405, `Method ${message.method} is not allowed for roster.`);
    }

    const filter = message.data ?? {};
    const matches = mockData.roster.list.filter(entry =>
      (filter.group === undefined || filter.group === ALL_ENTRIES || entry.rosterGroups.includes(filter.group)) &&
      (filter.name === undefined || entry.name === filter.name) &&
      (filter.address === undefined || entry.address === filter.address) &&
      (filter.road === undefined || entry.road === filter.road) &&
      (filter.number === undefined || entry.number === filter.number) &&
      (filter.mfg === undefined || entry.mfg === filter.mfg) &&
      (filter.decoderModel === undefined || entry.decoderModel === filter.decoderModel) &&
      (filter.decoderFamily === undefined || entry.decoderFamily === filter.decoderFamily)
    );

    return list(matches.map(data => ({ type: 'rosterEntry', data: copy(data) })));
  }

  /**
   * Get roster group response: the virtual "All Entries" group, then each group with its size
   */
  private getRosterGroupResponse(): JmriMessage {
    const counts = new Map<string, number>();
    for (const entry of mockData.roster.list) {
      for (const group of entry.rosterGroups) {
        counts.set(group, (counts.get(group) ?? 0) + 1);
      }
    }

    return list([
      { type: 'rosterGroup', data: { name: ALL_ENTRIES, length: mockData.roster.list.length } },
      ...[...counts].map(([name, length]) => ({ type: 'rosterGroup', data: { name, length } }))
    ]);
  }

  /**
   * Get throttle response.
   * JMRI sends throttle replies without an id; the mock does the same by omitting it.
   */
  private getThrottleResponse(message: JmriMessage): JmriMessage {
    const data = message.data || {};

    // Acquire throttle
    if (data.address !== undefined && !data.throttle) {
      const throttleId = data.name || `MOCK-${data.address}`;
      const functions: Record<string, boolean> = {};
      for (let i = 0; i < DEFAULT_FUNCTION_COUNT; i++) functions[`F${i}`] = false;

      const throttleState: any = {
        name: throttleId,
        throttle: throttleId,
        address: data.address,
        speed: 0,
        forward: true,
        speedSteps: 126,
        clients: 1,
        ...functions,
        ...(data.prefix !== undefined && { prefix: data.prefix })
      };

      this.throttles.set(throttleId, throttleState);

      return { type: 'throttle', data: { ...throttleState } };
    }

    // Release throttle
    if (data.release !== undefined && data.throttle) {
      this.throttles.delete(data.throttle);
      return { type: 'throttle', data: { release: null, name: data.throttle, throttle: data.throttle } };
    }

    // Throttle control (speed, direction, functions): JMRI answers with the values that changed
    if (data.throttle) {
      const throttleState = this.throttles.get(data.throttle) ?? { name: data.throttle, throttle: data.throttle, address: 0, speed: 0, forward: true };
      this.throttles.set(data.throttle, throttleState);

      const changed: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(data)) {
        if (key === 'speed' || key === 'forward' || /^F\d+$/.test(key)) {
          throttleState[key] = value;
          changed[key] = value;
        }
      }

      return { type: 'throttle', data: { name: data.throttle, throttle: data.throttle, ...changed } };
    }

    return error(400, 'A throttle message needs a throttle name.');
  }

  /**
   * Get the response for a named bean (turnout, light or sensor).
   * Objects are found by system or user name; only the `settable` states change a bean, like JMRI.
   */
  private getBeanResponse(
    type: 'turnout' | 'light' | 'sensor' | 'route',
    message: JmriMessage,
    entries: readonly BeanEntry[],
    states: Map<string, number>,
    settable: number[],
    resolve: (requested: number, current: number) => number = requested => requested
  ): JmriMessage {
    const current = (entry: BeanEntry) => ({ ...copy(entry), state: states.get(entry.name) ?? entry.state });

    if (message.method === 'list') {
      return list(entries.map(entry => ({ type, data: current(entry) })));
    }

    const requested = message.data?.name;
    if (!requested) {
      return error(400, `A ${type} message needs a name.`);
    }

    const entry = entries.find(e => e.name === requested || e.userName === requested);
    if (!entry) {
      return error(404, `Object type ${type} named "${requested}" not found.`);
    }

    if (message.method === 'post' && settable.includes(message.data?.state)) {
      states.set(entry.name, resolve(message.data.state, current(entry).state));
    }

    return { type, data: current(entry) };
  }

  /** A route set to 2 becomes active; 8 toggles it (a simplification: JMRI runs the route's actions) */
  private toggleRoute = (requested: number, current: number): number =>
    requested === TOGGLE_ROUTE ? (current === ACTIVE_ROUTE ? INACTIVE_ROUTE : ACTIVE_ROUTE) : requested;

  /** Get the response for a memory: found by system or user name, set with `value` */
  private getMemoryResponse(message: JmriMessage): JmriMessage {
    const memory = (entry: MemoryEntry) => ({ ...copy(entry), value: this.memories.get(entry.name) ?? null });

    if (message.method === 'list') {
      return list(mockData.memory.list.map(entry => ({ type: 'memory', data: memory(entry) })));
    }

    const requested = message.data?.name;
    if (!requested) {
      return error(400, 'A memory message needs a name.');
    }

    const entry = mockData.memory.list.find(e => e.name === requested || e.userName === requested);
    if (!entry) {
      return error(404, `Object type memory named "${requested}" not found.`);
    }

    if (message.method === 'post' && message.data && 'value' in message.data) {
      this.memories.set(entry.name, message.data.value);
    }

    return { type: 'memory', data: memory(entry) };
  }

  /**
   * Get current power state
   */
  getPowerState(): PowerState {
    return this.powerState;
  }

  /**
   * Set power state (for testing)
   */
  setPowerState(state: PowerState): void {
    this.powerState = state;
  }

  /**
   * Get all throttles (for testing)
   */
  getThrottles(): Map<string, any> {
    return this.throttles;
  }

  /**
   * Get all light states (for testing)
   */
  getLights(): Map<string, LightState> {
    return this.lights;
  }

  /** Get all sensor states (for testing) */
  getSensors(): Map<string, SensorState> {
    return this.sensors;
  }

  /** Get all route states (for testing) */
  getRoutes(): Map<string, number> {
    return this.routes;
  }

  /** Get all memory values (for testing) */
  getMemories(): Map<string, unknown> {
    return this.memories;
  }

  /**
   * Get all turnout states (for testing)
   */
  getTurnouts(): Map<string, TurnoutState> {
    return this.turnouts;
  }

  /**
   * Reset all state (for testing)
   */
  reset(): void {
    this.powerState = PowerState.OFF;
    this.powerStateByPrefix.clear();
    this.throttles.clear();
    this.lights = initialStates(mockData.light.list) as Map<string, LightState>;
    this.sensors = initialStates(mockData.sensor.list) as Map<string, SensorState>;
    this.turnouts = initialStates(mockData.turnout.list) as Map<string, TurnoutState>;
    this.routes = initialStates(mockData.route.list);
    this.memories = new Map(mockData.memory.list.map(m => [m.name, m.value]));
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Singleton instance for shared use across tests
 */
export const mockResponseManager = new MockResponseManager({ responseDelay: 0 });
