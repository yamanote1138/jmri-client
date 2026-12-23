/* Generated from JMRI schema roster/rosterGroup-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "rosterGroup"
 */
export interface RosterGroupServer {
  /**
   * Name of the rosterGroup
   */
  name: string;
  /**
   * Number of entries in the rosterGroup
   */
  length: number;
}
