/* Generated from JMRI schema util/hello-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "hello"
 */
export interface HelloClient {
  /**
   * The client locale matching a Java Locale string representation
   */
  locale?: string;
  /**
   * A token the client can use to subscribe to a message stream
   */
  client?: string;
  /**
   * The JSON protocol version the client will use
   */
  version?: string;
}
