/* Generated from JMRI schema time/time-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "time"
 */
export interface TimeClient {
  /**
   * If present, set the fast clock time to the provided ISO 8601 time
   */
  time?: string;
  /**
   * If present, set the rate for the fast clock
   */
  rate?: number;
  /**
   * If present, sets the state of the fast clock
   */
  state?: 0 | 2 | 4;
}
