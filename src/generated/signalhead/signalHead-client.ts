/* Generated from JMRI schema signalhead/signalHead-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "signalHead"
 */
export interface SignalHeadClient {
  /**
   * System name of the signalHead
   */
  name: string;
  /**
   * If present, set the user name of the signalHead
   */
  userName?: string;
  /**
   * If present, set the comment for the signalHead; null clears it
   */
  comment?: string | null;
  /**
   * If present, set the appearance of the signalHead, or 256 to hold it
   */
  state?: number;
  /**
   * If present, set whether the signalHead is lit
   */
  lit?: boolean;
  /**
   * If present, set whether the signalHead is held
   */
  held?: boolean;
}
