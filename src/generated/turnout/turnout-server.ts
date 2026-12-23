/* Generated from JMRI schema turnout/turnout-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "turnout"
 */
export interface TurnoutServer {
  /**
   * System name of the turnout
   */
  name: string;
  /**
   * User name of the turnout
   */
  userName: string | null;
  /**
   * Comment for the turnout
   */
  comment: string | null;
  /**
   * NamedBean properties of the turnout; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * true if turnout is inverted; false otherwise
   */
  inverted: boolean;
  /**
   * The state of the turnout
   */
  state: 0 | 2 | 4 | 8;
  /**
   * The feedback mode for the turnout; valid modes are listed in feedbackModes
   */
  feedbackMode: number;
  /**
   * The valid modes for feedbackMode
   */
  feedbackModes: number[];
  /**
   * The sensors providing feedback for this turnout in order
   *
   * Items: The sensor object or null if there is no sensor
   */
  sensor: ({} | null)[];
}
