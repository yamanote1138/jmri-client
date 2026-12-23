/* Generated from JMRI schema time/time-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "time"
 */
export interface TimeServer {
  /**
   * Reported time in ISO 8601 format
   */
  time: string;
  /**
   * Fast clock rate
   */
  rate: number;
  /**
   * The state of the fast clock
   */
  state: 2 | 4;
}
