/**
 * jmri-client
 * WebSocket client for JMRI with real-time updates and throttle control
 */

export { JmriClient } from './client.js';
export { JmriError, JmriClientError } from './types/errors.js';
export type { JmriClientErrorCode } from './types/errors.js';
export { JmriCompatibilityError, checkCompatibility, parseJmriVersion, MINIMUM_JMRI_VERSION, TESTED_JMRI_VERSION } from './core/compatibility.js';
export type { CompatibilityResult, CompatibilityStatus, ParsedVersion } from './core/compatibility.js';
export { SCHEMA_SOURCE } from './generated/source.js';
export type { ServerMessageData, ClientMessageData, MessageType } from './generated/index.js';
export type { TypedRequest, TypedReply, RequestType, ListType, ListElement, Method } from './types/protocol.js';

// Export types
export {
  // Core types
  JmriClientOptions,
  PartialClientOptions,
  ReconnectionOptions,
  HeartbeatOptions,
  MockOptions,

  // JMRI message types
  PowerState,
  TurnoutState,
  LightState,
  SensorState,
  RouteState,
  MemoryValue,
  RouteData,
  MemoryData,
  SettableSensorState,
  RosterEntry,
  RosterGroup,
  SystemConnection,
  FunctionKey,
  TurnoutData,
  LightData,
  SensorData,
  JmriMessage,

  // Event types
  ConnectionState,
  EventPayloads,

  // Throttle types
  ThrottleAcquireOptions,
  ThrottleFunctionKey,
  ThrottleState
} from './types/index.js';

export type { ReleaseOptions } from './managers/throttle-manager.js';
export type { PowerManagerInfo } from './managers/power-manager.js';

// Export utility functions
export { isThrottleFunctionKey, isValidSpeed } from './types/throttle.js';
export { powerStateToString, turnoutStateToString, lightStateToString, sensorStateToString, routeStateToString } from './types/jmri-messages.js';

// Export mock system for testing and demo purposes
export { MockResponseManager, mockResponseManager, mockData } from './mocks/index.js';
export type { MockResponseManagerOptions } from './mocks/index.js';
