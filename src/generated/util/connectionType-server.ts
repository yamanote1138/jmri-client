/* Generated from JMRI schema util/connectionType-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "connectionType"
 */
export interface ConnectionTypeServer {
  /**
   * Class name of the connection type
   */
  name: string;
  /**
   * Name of the connection type, as the preferences window shows it; only in the list for one manufacturer and in the response for one connection type
   */
  userName?: string | null;
  /**
   * Manufacturer of the connection type
   */
  mfg: string;
  /**
   * Parameters with their default values; only in the response for one connection type
   */
  parameters?: Parameter[];
}
/**
 * A value that a client can set on a connection
 */
export interface Parameter {
  /**
   * Name of the parameter, the key in "values" of a systemConnection client message
   */
  name: string;
  /**
   * Name of the parameter for a user, in the language of the JMRI server
   */
  label: string;
  /**
   * Kind of value
   */
  type: "text" | "password" | "choice" | "integer";
  /**
   * Allowed values; empty if any value is allowed
   */
  choices: string[];
  /**
   * Current or default value; always null for a password
   */
  value: string | null;
  /**
   * True if the preferences window shows the parameter as an additional setting
   */
  advanced: boolean;
}
