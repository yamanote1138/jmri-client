/**
 * Event types for JmriClient EventEmitter
 */

import { PowerState, TurnoutState, LightState, SensorState, RouteState, MemoryValue } from './jmri-messages.js';
import type { MessageServer } from '../generated/message/message-server.js';
import type { ThrottleServer } from '../generated/throttle/throttle-server.js';
import type { HelloServer } from '../generated/util/hello-server.js';
import type { CompatibilityResult } from '../core/compatibility.js';

/**
 * Connection states
 */
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting'
}

/**
 * Event payload types
 */
export interface EventPayloads {
  // Connection events
  'connected': void;
  'disconnected': string; // reason
  'reconnecting': [attempt: number, delay: number];
  'reconnected': void;
  'reconnectionFailed': number; // attempts made
  'connectionStateChanged': ConnectionState;
  'error': Error;
  'debug': string; // reconnection progress, for logging

  // Server events
  'hello': HelloServer; // JMRI's greeting, sent on every (re)connect
  'ready': void; // after each hello that passes the compatibility check: safe to read state from JMRI
  'compatibility': CompatibilityResult; // how the server's JMRI version compares with what this client supports

  // Power events
  'power:changed': [state: PowerState, prefix?: string]; // prefix of the connection that changed

  // Turnout events
  'turnout:changed': [name: string, state: TurnoutState];

  // Light events
  'light:changed': [name: string, state: LightState];

  // Sensor events
  'sensor:changed': [name: string, state: SensorState];

  // Route events
  'route:changed': [name: string, state: RouteState];

  // Memory events
  'memory:changed': [name: string, value: MemoryValue];

  // Messages JMRI sends on its own: warnings, errors and notices for the user
  'notification': MessageServer;

  // Throttle events
  'throttle:acquired': string; // throttle ID
  'throttle:updated': [throttleId: string, data: Partial<ThrottleServer>];
  'throttle:released': string; // throttle ID
  'throttle:lost': string; // throttle ID (server removed it)

  // Heartbeat events
  'heartbeat:sent': void;
  'heartbeat:timeout': void;

  // Message events
  'message:sent': [message: any];
  'message:received': [message: any];
}

/**
 * Listener arguments for each event, as EventEmitter wants them
 */
export type EventArgs = {
  [K in keyof EventPayloads]: [EventPayloads[K]] extends [void]
    ? []
    : EventPayloads[K] extends unknown[]
    ? EventPayloads[K]
    : [EventPayloads[K]];
};

/**
 * Event listener type
 */
export type EventListener<T> = (payload: T) => void;

/**
 * Event map for type-safe event emitter
 */
export type EventMap = {
  [K in keyof EventPayloads]: EventPayloads[K] extends void
    ? () => void
    : EventPayloads[K] extends [infer A, infer B]
    ? (arg1: A, arg2: B) => void
    : (payload: EventPayloads[K]) => void;
};
