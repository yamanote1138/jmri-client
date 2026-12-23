/* Generated from JMRI schema util/restart-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "restart". A post restarts JMRI.
 */
export interface RestartClient {
  /**
   * Session token from sessionLogin; required for a post
   */
  token?: string;
}
