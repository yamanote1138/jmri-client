/* Generated from JMRI schema util/systemConnection-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "systemConnection"
 */
export interface SystemConnectionServer {
  /**
   * Name of the system connection
   */
  name: string | null;
  /**
   * Prefix used for the system connection
   */
  prefix: string | null;
  /**
   * Manufacturer of the system connection
   */
  mfg: string | null;
  /**
   * Description of the system connection
   */
  description: string | null;
  /**
   * Class name of the connection type; only for a configured connection
   */
  connectionType?: string;
  /**
   * Parameters with their current values; only in the response for one configured connection
   */
  parameters?: Parameter[];
  /**
   * True after a change; JMRI applies the change when it starts again
   */
  restartRequired?: boolean;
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
