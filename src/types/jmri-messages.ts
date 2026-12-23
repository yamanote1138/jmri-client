/**
 * JMRI WebSocket Protocol Message Types
 * Based on JMRI JSON protocol specification
 */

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
 * System connection data (from JMRI systemConnections list)
 */
export interface SystemConnectionData {
  name: string;
  prefix: string;
  userName?: string;
}

/**
 * System connections message
 */
export interface SystemConnectionsMessage extends JmriMessage {
  type: 'systemConnections';
  data?: SystemConnectionData | SystemConnectionData[];
}

/**
 * Throttle data structure
 */
export interface ThrottleData {
  address?: number | string;
  throttle?: string;
  speed?: number;
  forward?: boolean;
  release?: null;
  status?: string;
  prefix?: string;
  // Function keys F0-F68
  F0?: boolean;
  F1?: boolean;
  F2?: boolean;
  F3?: boolean;
  F4?: boolean;
  F5?: boolean;
  F6?: boolean;
  F7?: boolean;
  F8?: boolean;
  F9?: boolean;
  F10?: boolean;
  F11?: boolean;
  F12?: boolean;
  F13?: boolean;
  F14?: boolean;
  F15?: boolean;
  F16?: boolean;
  F17?: boolean;
  F18?: boolean;
  F19?: boolean;
  F20?: boolean;
  F21?: boolean;
  F22?: boolean;
  F23?: boolean;
  F24?: boolean;
  F25?: boolean;
  F26?: boolean;
  F27?: boolean;
  F28?: boolean;
  F29?: boolean;
  F30?: boolean;
  F31?: boolean;
  F32?: boolean;
  F33?: boolean;
  F34?: boolean;
  F35?: boolean;
  F36?: boolean;
  F37?: boolean;
  F38?: boolean;
  F39?: boolean;
  F40?: boolean;
  F41?: boolean;
  F42?: boolean;
  F43?: boolean;
  F44?: boolean;
  F45?: boolean;
  F46?: boolean;
  F47?: boolean;
  F48?: boolean;
  F49?: boolean;
  F50?: boolean;
  F51?: boolean;
  F52?: boolean;
  F53?: boolean;
  F54?: boolean;
  F55?: boolean;
  F56?: boolean;
  F57?: boolean;
  F58?: boolean;
  F59?: boolean;
  F60?: boolean;
  F61?: boolean;
  F62?: boolean;
  F63?: boolean;
  F64?: boolean;
  F65?: boolean;
  F66?: boolean;
  F67?: boolean;
  F68?: boolean;
}

/**
 * Throttle message
 */
export interface ThrottleMessage extends JmriMessage {
  type: 'throttle';
  data: ThrottleData;
}

/**
 * Function key definition
 */
export interface FunctionKey {
  name: string;
  label: string | null;
  lockable: boolean;
  icon: string | null;
  selectedIcon: string | null;
}

/**
 * Roster entry data
 */
export interface RosterEntry {
  name: string;
  address: string;
  isLongAddress: boolean;
  road?: string;
  number?: string;
  mfg?: string;
  decoderModel?: string;
  decoderFamily?: string;
  model?: string;
  comment?: string;
  maxSpeedPct?: number;
  image?: string | null;
  icon?: string | null;
  shuntingFunction?: string;
  owner?: string;
  dateModified?: string;
  functionKeys?: FunctionKey[];
  attributes?: any[];
  rosterGroups?: string[];
}

/**
 * Roster entry wrapper (as returned by JMRI server)
 */
export interface RosterEntryWrapper {
  type: 'rosterEntry';
  data: RosterEntry;
  id: number;
}

/**
 * Roster response (array of roster entries)
 */
export type RosterResponse = RosterEntryWrapper[];

/**
 * Roster message (deprecated - kept for backward compatibility)
 */
export interface RosterMessage extends JmriMessage {
  type: 'roster';
  method: 'list';
  data?: RosterResponse;
}

/**
 * Legacy roster data structure (deprecated - kept for backward compatibility)
 * @deprecated Use RosterResponse instead
 */
export interface RosterData {
  [key: string]: RosterEntry;
}

export interface RosterGroup {
  name: string;
  length: number;
}

export interface RosterGroupWrapper {
  type: 'rosterGroup';
  data: RosterGroup;
}

export interface RosterGroupMessage extends JmriMessage {
  type: 'rosterGroup';
  method: 'list';
  data?: RosterGroupWrapper[];
}

export interface RosterMessageWithParams extends JmriMessage {
  type: 'roster';
  method: 'list';
  params?: { group: string };
  data?: RosterResponse;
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

/**
 * Union type of all possible JMRI messages
 */
export type AnyJmriMessage =
  | PowerMessage
  | ThrottleMessage
  | RosterMessage
  | TurnoutMessage
  | LightMessage
  | SystemConnectionsMessage
  | PingMessage
  | PongMessage
  | HelloMessage
  | GoodbyeMessage
  | ErrorMessage;
