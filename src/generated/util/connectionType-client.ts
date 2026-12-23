/* Generated from JMRI schema util/connectionType-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "connectionType"
 */
export interface ConnectionTypeClient {
  /**
   * Class name of the connection type
   */
  name?: string;
  /**
   * Manufacturer, to list only its connection types, with their names
   */
  mfg?: string;
  /**
   * Session token from sessionLogin; required for a get of one connection type and for the list of one manufacturer
   */
  token?: string;
}
