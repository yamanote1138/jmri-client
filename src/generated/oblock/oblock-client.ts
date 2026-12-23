/* Generated from JMRI schema oblock/oblock-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "oblock"
 */
export interface OblockClient {
  /**
   * System name of the OBlock
   */
  name: string;
  /**
   * If present, set the user name of the OBlock
   */
  userName?: string;
  /**
   * If present, set the comment for the OBlock; null removes it
   */
  comment?: string | null;
  /**
   * If present, 64 sets the out of service flag and 128 the track error flag, keeping the other flags; 2 (occupied), 4 (unoccupied), 16 (allocated) or 32 (running) replaces the whole status; 0 leaves it alone
   */
  status?: 0 | 2 | 4 | 16 | 32 | 64 | 128;
  /**
   * If present, sets the value of the OBlock; null clears it
   */
  value?: string | null;
  /**
   * If present, the system name of the sensor that detects the OBlock; null removes it
   */
  sensor?: string | null;
  /**
   * If present, sets the train name in the warrant using the OBlock; null clears it. Returns an error if the OBlock has no warrant or the warrant is running
   */
  train?: string | null;
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the object anyway
   */
  forceDelete?: string;
}
