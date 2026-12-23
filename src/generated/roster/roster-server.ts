/* Generated from JMRI schema roster/roster-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "roster". Sent when the roster changes; a rosterEntry is added, removed, or (when its identity changes) both. The roster itself is returned in response to a request as a list of "rosterEntry" messages.
 */
export interface RosterServer {
  /**
   * A complete "rosterEntry" message for an entry added to the roster
   */
  add?: {
    type: "rosterEntry";
    /**
     * Conforms to the server schema for type "rosterEntry"
     */
    data: {};
  };
  /**
   * A complete "rosterEntry" message for an entry removed from the roster
   */
  remove?: {
    type: "rosterEntry";
    /**
     * Conforms to the server schema for type "rosterEntry"
     */
    data: {};
  };
}
