/* Generated from JMRI schema util/systemConnection-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "systemConnection". A put creates a connection, a post changes it and a delete removes it.
 */
export interface SystemConnectionClient {
  /**
   * Name of the system connection
   */
  name?: string | null;
  /**
   * New name of the connection, for a post; the name of the connection for a put without name
   */
  userName?: string;
  /**
   * System prefix of the connection
   */
  prefix?: string;
  /**
   * Manufacturer; required for a put
   */
  mfg?: string;
  /**
   * Class name of the connection type; required for a put
   */
  connectionType?: string;
  /**
   * Values to set, by parameter name
   */
  values?: {
    [k: string]: string | number | boolean;
  };
  /**
   * Session token from sessionLogin; required for a put, post or delete; with it, a get of one connection also gives its parameters
   */
  token?: string;
}
