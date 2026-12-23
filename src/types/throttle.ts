/**
 * Throttle-specific types
 */

import type { ThrottleClient } from '../generated/throttle/throttle-client.js';

/**
 * Options for acquiring a throttle
 */
export interface ThrottleAcquireOptions {
  /**
   * DCC address of the locomotive
   */
  address: number;

  /**
   * Whether this is a long address (default: true for addresses > 127)
   */
  isLongAddress?: boolean;

  /**
   * JMRI connection prefix to target a specific hardware connection.
   * When omitted, routes to the default connection manager.
   * Use getSystemConnections() to discover available prefixes.
   */
  prefix?: string;
}

/**
 * Throttle function key, F0-F84 as in JMRI's throttle schema.
 * How many a locomotive really has depends on its connection (F28 for most, F68 for LocoNet and DCC-EX, F84 for TMCC).
 */
export type ThrottleFunctionKey = Extract<keyof ThrottleClient, `F${number}`>;

/**
 * Throttle state tracking
 */
export interface ThrottleState {
  /**
   * Throttle ID assigned by JMRI
   */
  id: string;

  /**
   * DCC address
   */
  address: number;

  /**
   * Current speed (0.0 to 1.0)
   */
  speed: number;

  /**
   * Direction (true = forward, false = reverse)
   */
  forward: boolean;

  /**
   * Function states (F0-F84)
   */
  functions: Map<ThrottleFunctionKey, boolean>;

  /**
   * JMRI connection prefix the throttle was acquired on, when known
   */
  prefix?: string;

  /**
   * Whether throttle is currently acquired
   */
  acquired: boolean;
}

/**
 * Validates that a value is a valid throttle function key
 */
export function isThrottleFunctionKey(key: string): key is ThrottleFunctionKey {
  return /^F([0-9]|[1-7][0-9]|8[0-4])$/.test(key);
}

/**
 * Validates that speed is in valid range (0.0 to 1.0)
 */
export function isValidSpeed(speed: number): boolean {
  return typeof speed === 'number' && speed >= 0 && speed <= 1;
}
