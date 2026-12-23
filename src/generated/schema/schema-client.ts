/* Generated from JMRI schema schema/schema-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data in a "schema" request from a client
 */
export interface SchemaClient {
  /**
   * Type to get schemas for, such as "sensor"; "json" if left out
   */
  name?: string;
  /**
   * true for the schema of messages JMRI sends, false for messages clients send; if server and client are both left out, both are returned
   */
  server?: boolean;
  /**
   * true for the schema of messages clients send, false for messages JMRI sends; if server and client are both true, both are returned
   */
  client?: boolean;
}
