/* Generated from JMRI schema util/configProfile-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "configProfile"
 */
export interface ConfigProfileServer {
  /**
   * Name of configuration profile
   */
  userName: string;
  /**
   * Configuration profile identity
   */
  name: string;
  /**
   * Uniqueness portion of configuration profile Id
   */
  uniqueId: string;
  /**
   * True if this configuration profile is active; false otherwise
   */
  isActiveProfile: boolean;
  /**
   * True if this configuration profile will start with no delay next time JMRI is started; false otherwise
   */
  isAutoStart: boolean;
  /**
   * True if this configuration profile will be the one started the next time JMRI is started; false otherwise
   */
  isNextProfile: boolean;
}
