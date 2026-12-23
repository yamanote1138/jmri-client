/* Generated from JMRI schema signalmast/signalMast-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "signalMast"
 */
export interface SignalMastServer {
  /**
   * System name of the signalMast
   */
  name: string;
  /**
   * User name of the signalMast
   */
  userName: string | null;
  /**
   * Comment for the signalMast
   */
  comment: string | null;
  /**
   * NamedBean properties of the signalMast; each item has a single key, the property name, with the value as a string or null
   */
  properties?: {
    [k: string]: string | null;
  }[];
  /**
   * The current signalMast aspect
   */
  aspect: string;
  /**
   * true if lit, false otherwise
   */
  lit: boolean;
  /**
   * true if held, false otherwise
   */
  held: boolean;
  /**
   * The current aspect, or "Dark" if not lit, or "Held" if held (when the mast has those appearances)
   */
  state: string;
}
