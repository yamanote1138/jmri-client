/* Generated from JMRI schema light/light-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "light"
 */
export interface LightServer {
  /**
   * System name of the light
   */
  name: string;
  /**
   * User name of the light
   */
  userName: string | null;
  /**
   * Comment for the light
   */
  comment: string | null;
  /**
   * NamedBean properties of the light; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * The state of the light
   */
  state: 0 | 2 | 4 | 8;
}
