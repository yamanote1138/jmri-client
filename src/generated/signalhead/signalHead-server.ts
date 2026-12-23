/* Generated from JMRI schema signalhead/signalHead-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "signalHead"
 */
export interface SignalHeadServer {
  /**
   * System name of the signalHead
   */
  name: string;
  /**
   * User name of the signalHead
   */
  userName: string | null;
  /**
   * Comment for the signalHead
   */
  comment: string | null;
  /**
   * NamedBean properties of the signalHead; each item has a single key, the property name, with the value as a string or null
   */
  properties?: {
    [k: string]: string | null;
  }[];
  /**
   * true if lit, false otherwise
   */
  lit: boolean;
  /**
   * true if held, false otherwise
   */
  held: boolean;
  /**
   * The current appearance, or 256 if held
   */
  state: number;
  /**
   * The current appearance
   */
  appearance: number;
  /**
   * The name of the current appearance
   */
  appearanceName: string;
}
