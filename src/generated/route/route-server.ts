/* Generated from JMRI schema route/route-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "route"
 */
export interface RouteServer {
  /**
   * System name of the route
   */
  name: string;
  /**
   * User name of the route
   */
  userName: string | null;
  /**
   * Comment for the route
   */
  comment: string | null;
  /**
   * NamedBean properties of the route; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * The state of the route
   */
  state: 0 | 2 | 4 | 8;
}
