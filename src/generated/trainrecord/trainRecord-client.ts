/* Generated from JMRI schema trainrecord/trainRecord-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from client to JMRI for type "trainRecord"
 */
export interface TrainRecordClient {
  /**
   * The train's name
   */
  name: string;
  /**
   * Correction: the train is in this Block alone (system or user name)
   */
  block?: string;
  /**
   * Correction: no train is in this Block (system or user name)
   */
  emptyBlock?: string;
  /**
   * The session token from sessionLogin, needed for a correction when the permission system is on
   */
  token?: string;
}
