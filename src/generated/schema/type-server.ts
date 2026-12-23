/* Generated from JMRI schema schema/type-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "type"
 */
export interface TypeServer {
  /**
   * Name of the type
   */
  name: string;
  /**
   * "true" if type is allowed type from client; "false" otherwise
   */
  client: boolean;
  /**
   * "true" if type is allowed type from server; "false" otherwise
   */
  server: boolean;
}
