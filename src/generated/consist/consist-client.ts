/* Generated from JMRI schema consist/consist-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "consist"
 */
export interface ConsistClient {
  /**
   * Throttle address of consist
   */
  address: number;
  /**
   * true if address is long, false if short
   */
  isLongAddress?: boolean;
  /**
   * Id for consist
   */
  name?: string;
  /**
   * Type of consist, 0 for advanced, 1 for command station
   */
  type?: 0 | 1;
  /**
   * Locomotives in the consist
   */
  engines?: {
    /**
     * Throttle address of locomotive
     */
    address: number;
    /**
     * true if address is long, false if short
     */
    isLongAddress: boolean;
    /**
     * true if locomotive forward direction is consist forward direction; false otherwise
     */
    forward: boolean;
    /**
     * position of locomotive in consist
     */
    position: number;
  }[];
}
