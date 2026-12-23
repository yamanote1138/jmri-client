/* Generated from JMRI schema signalmast/signalMast-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "signalMast"
 */
export interface SignalMastClient {
  /**
   * System name of the signalMast
   */
  name: string;
  /**
   * If present, set the user name of the signalMast
   */
  userName?: string;
  /**
   * If present, set the comment for the signalMast; null clears it
   */
  comment?: string | null;
  /**
   * If present, set the aspect of the signalMast, or "Held" to hold it
   */
  state?: string;
  /**
   * If present, set whether the signalMast is lit
   */
  lit?: boolean;
  /**
   * If present, set whether the signalMast is held
   */
  held?: boolean;
}
