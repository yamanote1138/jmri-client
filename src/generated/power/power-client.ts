/* Generated from JMRI schema power/power-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from client to JMRI for type "power"
 */
export interface PowerClient {
  /**
   * User name of the power manager to control; omit to use the default
   */
  name?: string;
  /**
   * System prefix of the connection to control (e.g. "L" for LocoNet); takes precedence over name when provided
   */
  prefix?: string;
  /**
   * If present, sets the power state
   */
  state?: 0 | 2 | 4;
}
