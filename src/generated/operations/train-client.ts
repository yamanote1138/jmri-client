/* Generated from JMRI schema operations/train-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "train"
 */
export interface TrainClient {
  /**
   * Operations id for train being requested
   */
  name: string;
  /**
   * Operations id of location to move train to; if null, train is terminated; if absent, no action is taken
   */
  location?: string | null;
}
