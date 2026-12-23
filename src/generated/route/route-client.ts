/* Generated from JMRI schema route/route-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "route"
 */
export interface RouteClient {
  /**
   * System name of the route
   */
  name: string;
  /**
   * If present, set the user name of the route
   */
  userName?: string;
  /**
   * If present, set the comment for the route; null clears it
   */
  comment?: string | null;
  /**
   * If present, 2 (active) or 8 (toggle) sets the route; 0 and 4 do nothing
   */
  state?: 0 | 2 | 4 | 8;
}
