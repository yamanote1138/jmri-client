/* Generated from JMRI schema util/sessionLogout-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from server to client for type "sessionLogout"
 */
export interface SessionLogoutServer {
  /**
   * The authentication token which was invalidated
   */
  authenticationToken: string;
}
