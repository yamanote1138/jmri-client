/* Generated from JMRI schema turnout/turnout-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "turnout"
 */
export interface TurnoutClient {
  /**
   * System name of the turnout
   */
  name: string;
  /**
   * If present, set the user name of the turnout
   */
  userName?: string;
  /**
   * If present, set the comment for the turnout; null clears it
   */
  comment?: string | null;
  /**
   * true if turnout is inverted; false otherwise
   */
  inverted?: boolean;
  /**
   * If present, sets the state of the turnout
   */
  state?: 0 | 2 | 4;
  /**
   * If present, sets the feedback mode for the turnout
   */
  feedbackMode?: number;
  /**
   * The feedback sensor names for the turnout in order
   *
   * @maxItems 2
   *
   * Items: The name of the sensor to set or null to unset a sensor
   */
  sensor?: [] | [string | null] | [string | null, string | null];
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the object anyway
   */
  forceDelete?: string;
}
