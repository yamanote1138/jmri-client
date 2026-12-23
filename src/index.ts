/**
 * jmri-client v3.0
 * WebSocket client for JMRI with real-time updates and throttle control
 */

export { JmriClient } from './client.js';
export { WebSocketClient } from './core/websocket-client.js';
export { JmriError } from './types/errors.js';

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
  SettableSensorState,
  RosterEntry,
  RosterGroup,
  TurnoutData,
  LightData,
  SensorData,
  JmriMessage,
  PowerMessage,
  TurnoutMessage,
  LightMessage,
  SensorMessage,
  ThrottleMessage,
  RosterMessage,

  // Event types
  ConnectionState,
  EventPayloads,

  // Throttle types
  ThrottleAcquireOptions,
  ThrottleFunctionKey,
  ThrottleState
} from './types/index.js';

// Export utility functions
export { isThrottleFunctionKey, isValidSpeed } from './types/throttle.js';
export { powerStateToString, turnoutStateToString, lightStateToString, sensorStateToString } from './types/jmri-messages.js';

// Export mock system for testing and demo purposes
export { MockResponseManager, mockResponseManager, mockData } from './mocks/index.js';
export type { MockResponseManagerOptions } from './mocks/index.js';
