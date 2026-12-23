/* Generated from JMRI schema operations/track-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "track"
 */
export interface TrackServer {
  /**
   * Operations id for track
   */
  name: string;
  /**
   * Operations name for track
   */
  userName: string;
  /**
   * The types of rolling stock accepted at track
   */
  carType: string[];
  /**
   * Freeform comment concerning track
   */
  comment: string;
  /**
   * Current track length for available siding calculations
   */
  length: number;
  /**
   * Operations Id of parent location
   */
  location: string;
  /**
   * The system name of the reporter for this track
   */
  reporter: string | null;
  /**
   * The type of track
   */
  type: ("Interchange" | "Siding" | "Staging" | "Yard" | "") | null;
}
