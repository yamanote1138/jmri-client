/* Generated from JMRI schema message/client-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "client"
 */
export interface ClientServer {
  /**
   * A token the client can use to subscribe to a message stream
   */
  client: string;
}
