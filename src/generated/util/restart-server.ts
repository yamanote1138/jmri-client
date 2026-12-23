/* Generated from JMRI schema util/restart-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "restart"
 */
export interface RestartServer {
  /**
   * True if a connection was created, changed or removed since JMRI started
   */
  restartRequired: boolean;
}
