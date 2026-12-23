/* Generated from JMRI schema util/sessionLogin-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "sessionLogin"
 */
export interface SessionLoginClient {
  /**
   * user name to create a session for
   */
  username: string;
  /**
   * Password - may be empty string but not omitted
   */
  password: string;
}
