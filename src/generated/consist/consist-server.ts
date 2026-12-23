/* Generated from JMRI schema consist/consist-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "consist"
 */
export interface ConsistServer {
  /**
   * Throttle address of consist
   */
  address: number;
  /**
   * true if address is long, false if short
   */
  isLongAddress: boolean;
  /**
   * Type of consist, 0 for advanced, 1 for command station
   */
  type: 0 | 1;
  /**
   * Id for consist
   */
  name: string;
  /**
   * Maximum number of locomotives constist can contain
   */
  sizeLimit: number;
  /**
   * Locomotives in the consist
   */
  engines: {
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
