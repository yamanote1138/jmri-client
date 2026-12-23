/* Generated from JMRI schema power/power-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "power"
 */
export interface PowerServer {
  /**
   * User name of the power manager; empty if there is no power manager
   */
  name: string;
  /**
   * System prefix of the connection associated with this power manager
   */
  prefix?: string;
  /**
   * True if system connection has default power manager
   */
  default: boolean;
  /**
   * The state of the power
   */
  state: 0 | 2 | 4;
}
