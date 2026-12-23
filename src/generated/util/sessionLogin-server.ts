/* Generated from JMRI schema util/sessionLogin-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from server to client for type "sessionLogin"
 */
export interface SessionLoginServer {
  /**
   * The authentication token which was created
   */
  authenticationToken: string;
}
