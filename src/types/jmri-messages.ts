/**
 * JMRI WebSocket Protocol Message Types
 * Payload types come from JMRI's JSON schemas (see src/generated); the enums and
 * helpers here give the schema's state numbers readable names.
 */

import type { RosterEntryServer } from '../generated/roster/rosterEntry-server.js';
import type { RosterGroupServer } from '../generated/roster/rosterGroup-server.js';
import type { SystemConnectionServer } from '../generated/util/systemConnection-server.js';

/** A locomotive roster entry */
export type RosterEntry = RosterEntryServer;

/** A function key defined on a roster entry (label, lockable, icons) */
export type FunctionKey = RosterEntryServer['functionKeys'][number];

/** A roster group and how many entries it holds */
export type RosterGroup = RosterGroupServer;

/** A configured JMRI hardware connection */
export type SystemConnection = SystemConnectionServer;

/**
 * Base message structure for JMRI WebSocket communication
 */
export interface JmriMessage {
  type: string;
  method?: 'get' | 'post' | 'put' | 'delete' | 'list';
  data?: any;
  id?: number;
  params?: Record<string, string>;
}

/**
 * Power state values (from JMRI JSON protocol constants)
 * UNKNOWN = 0 (state cannot be determined)
 * ON = 2 (power is on)
 * OFF = 4 (power is off)
 */
export enum PowerState {
  UNKNOWN = 0,
  ON = 2,
  OFF = 4
}

/**
 * Convert PowerState enum to human-readable string
 * @param state - The power state
 * @returns 'ON', 'OFF', or 'UNKNOWN'
 */
export function powerStateToString(state: PowerState): string {
  switch (state) {
    case PowerState.ON:
      return 'ON';
    case PowerState.OFF:
      return 'OFF';
    case PowerState.UNKNOWN:
      return 'UNKNOWN';
    default:
      return 'UNKNOWN';
  }
}

/**
 * Power message data
 */
export interface PowerData {
  state: PowerState;
  prefix?: string;
}

/**
 * Power message
 */
export interface PowerMessage extends JmriMessage {
  type: 'power';
  data?: PowerData;
}

/**
 * Turnout state values (from JMRI JSON protocol constants)
 * UNKNOWN = 0 (state cannot be determined)
 * CLOSED = 2 (straight through / normal position)
 * THROWN = 4 (diverging route position)
 * INCONSISTENT = 8 (contradictory feedback state)
 */
export enum TurnoutState {
  UNKNOWN = 0,
  CLOSED = 2,
  THROWN = 4,
  INCONSISTENT = 8
}

/**
 * Convert TurnoutState enum to human-readable string
 */
export function turnoutStateToString(state: TurnoutState): string {
  switch (state) {
    case TurnoutState.CLOSED:
      return 'CLOSED';
    case TurnoutState.THROWN:
      return 'THROWN';
    case TurnoutState.INCONSISTENT:
      return 'INCONSISTENT';
    case TurnoutState.UNKNOWN:
    default:
      return 'UNKNOWN';
  }
}

/**
 * Turnout data structure
 */
export interface TurnoutData {
  name: string;
  userName?: string;
  state?: TurnoutState;
  inverted?: boolean;
  feedback?: string;
}

/**
 * Turnout message
 */
export interface TurnoutMessage extends JmriMessage {
  type: 'turnout';
  data?: TurnoutData;
}

/**
 * Light state values (from JMRI JSON protocol constants)
 * UNKNOWN = 0 (state cannot be determined)
 * ON = 2 (light is on)
 * OFF = 4 (light is off)
 * INCONSISTENT = 8 (contradictory feedback state)
 */
export enum LightState {
  UNKNOWN = 0,
  ON = 2,
  OFF = 4,
  INCONSISTENT = 8
}

/**
 * Convert LightState enum to human-readable string
 */
export function lightStateToString(state: LightState): string {
  switch (state) {
    case LightState.ON:
      return 'ON';
    case LightState.OFF:
      return 'OFF';
    case LightState.INCONSISTENT:
      return 'INCONSISTENT';
    case LightState.UNKNOWN:
    default:
      return 'UNKNOWN';
  }
}

/**
 * Light data structure
 */
export interface LightData {
  name: string;
  userName?: string;
  comment?: string | null;
  properties?: any[];
  state?: LightState;
}

/**
 * Light message
 */
export interface LightMessage extends JmriMessage {
  type: 'light';
  data?: LightData;
}

/** Sensor states (JMRI JSON protocol values) */
export enum SensorState {
  UNKNOWN = 0,
  ACTIVE = 2,
  INACTIVE = 4,
  INCONSISTENT = 8
}

/** Sensor states a client is allowed to set */
export type SettableSensorState = SensorState.ACTIVE | SensorState.INACTIVE;

/** Convert SensorState enum to human-readable string */
export function sensorStateToString(state: SensorState): string {
  switch (state) {
    case SensorState.ACTIVE:
      return 'ACTIVE';
    case SensorState.INACTIVE:
      return 'INACTIVE';
    case SensorState.INCONSISTENT:
      return 'INCONSISTENT';
    case SensorState.UNKNOWN:
    default:
      return 'UNKNOWN';
  }
}

/** Sensor data structure */
export interface SensorData {
  name: string;
  userName?: string | null;
  comment?: string | null;
  properties?: any[];
  inverted?: boolean;
  state?: SensorState;
}

/** Sensor message */
export interface SensorMessage extends JmriMessage {
  type: 'sensor';
  data?: SensorData;
}

/**
 * Ping message (heartbeat)
 */
export interface PingMessage extends JmriMessage {
  type: 'ping';
}

/**
 * Pong message (heartbeat response)
 */
export interface PongMessage extends JmriMessage {
  type: 'pong';
}

/**
 * Hello message (connection establishment)
 */
export interface HelloMessage extends JmriMessage {
  type: 'hello';
  data?: {
    JMRI?: string;
    json?: string;
    version?: string;
    heartbeat?: number;
    railroad?: string;
    node?: string;
    activeProfile?: string;
    // Legacy fields (deprecated but kept for backward compatibility)
    JSON?: string;
    Railroad?: string;
  };
}

/**
 * Goodbye message (graceful disconnect)
 */
export interface GoodbyeMessage extends JmriMessage {
  type: 'goodbye';
}

/**
 * Error message from JMRI
 */
export interface ErrorMessage extends JmriMessage {
  type: 'error';
  data: {
    code: number;
    message: string;
  };
}
