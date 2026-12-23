/* Generated from JMRI schema util/sessionLogout-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "sessionLogout"
 */
export interface SessionLogoutClient {
  /**
   * The authentication token to invalidate
   */
  token: string;
  /**
   * The user name the token belongs to
   */
  userName?: string;
}
