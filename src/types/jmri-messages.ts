/**
 * JMRI WebSocket Protocol Message Types
 * Payload types come from JMRI's JSON schemas (see src/generated); the enums and
 * helpers here give the schema's state numbers readable names.
 */

import type { RosterEntryServer } from '../generated/roster/rosterEntry-server.js';
import type { RosterGroupServer } from '../generated/roster/rosterGroup-server.js';
import type { TurnoutServer } from '../generated/turnout/turnout-server.js';
import type { LightServer } from '../generated/light/light-server.js';
import type { SensorServer } from '../generated/sensor/sensor-server.js';
import type { RouteServer } from '../generated/route/route-server.js';
import type { MemoryServer } from '../generated/memory/memory-server.js';
import type { SystemConnectionServer } from '../generated/util/systemConnection-server.js';

/** A route as JMRI reports it */
export type RouteData = RouteServer;

/** A memory as JMRI reports it */
export type MemoryData = MemoryServer;

/** What a memory holds: text, or an object when the value is an idTag, reporter or roster entry; null when empty */
export type MemoryValue = MemoryServer['value'];

/** A turnout as JMRI reports it */
export type TurnoutData = TurnoutServer;

/** A light as JMRI reports it */
export type LightData = LightServer;

/** A sensor as JMRI reports it */
export type SensorData = SensorServer;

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

/**
 * Route states (JMRI JSON protocol values).
 * To set a route, a client sends ACTIVE (2) or 8, which means "toggle" in a request;
 * in JMRI's replies 8 is INCONSISTENT, as for other objects.
 */
export enum RouteState {
  UNKNOWN = 0,
  ACTIVE = 2,
  INACTIVE = 4,
  INCONSISTENT = 8
}

/** Convert RouteState enum to human-readable string */
export function routeStateToString(state: RouteState): string {
  switch (state) {
    case RouteState.ACTIVE:
      return 'ACTIVE';
    case RouteState.INACTIVE:
      return 'INACTIVE';
    case RouteState.INCONSISTENT:
      return 'INCONSISTENT';
    case RouteState.UNKNOWN:
    default:
      return 'UNKNOWN';
  }
}
