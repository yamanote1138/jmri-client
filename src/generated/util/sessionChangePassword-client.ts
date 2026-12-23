/* Generated from JMRI schema util/sessionChangePassword-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "sessionChangePassword". A post changes the password of the user of the session. The password goes over the connection in clear text.
 */
export interface SessionChangePasswordClient {
  /**
   * Session token from sessionLogin
   */
  token: string;
  /**
   * Current password of the user of the session - may be empty string but not omitted
   */
  oldPassword: string;
  /**
   * New password - may be empty string only if the permission system allows empty passwords, must not start or end with a space
   */
  newPassword: string;
}
