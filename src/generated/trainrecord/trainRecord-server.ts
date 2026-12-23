/* Generated from JMRI schema trainrecord/trainRecord-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "trainRecord"
 */
export interface TrainRecordServer {
  /**
   * The train's name
   */
  name: string;
  /**
   * The id of the lead loco's roster entry, or null if it has none
   */
  rosterEntry: string | null;
  /**
   * True if the train is on the layout
   */
  placed: boolean;
  /**
   * System names of the Blocks the train is in, front first when the front is known
   */
  blocks: string[];
  /**
   * True if the first Block is known to hold the train's front
   */
  frontKnown: boolean;
  /**
   * How sure train tracking is of where the train is; null if it is not on the layout
   */
  confidence: "CONFIRMED" | "ESTIMATED" | "AMBIGUOUS" | "STALLED" | "LOST" | null;
}
