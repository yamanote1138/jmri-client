/* Generated from JMRI schema idtag/idTag-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "idTag"
 */
export interface IdTagServer {
  /**
   * System name of the idTag
   */
  name: string;
  /**
   * User name of the idTag
   */
  userName: string | null;
  /**
   * Comment for the idTag
   */
  comment: string | null;
  /**
   * NamedBean properties of the idTag; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * The state of the idTag: 0 if unknown, 2 if not seen yet, 3 if seen
   */
  state: number;
  /**
   * The system name of the last reporter to have seen the tag or null if not seen yet
   */
  reporter: string | null;
  /**
   * The time of the last reported sighting of the tag or null if not seen yet
   */
  time: string | null;
}
