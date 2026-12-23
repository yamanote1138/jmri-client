/* Generated from JMRI schema operations/location-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "location"
 */
export interface LocationServer {
  /**
   * Operations id for location
   */
  name: string;
  /**
   * Operations name for location
   */
  userName: string;
  /**
   * The types of rolling stock accepted at location
   */
  carType: string[];
  /**
   * Current location length for available siding calculations
   */
  length?: number;
  /**
   * Freeform comment concerning location
   */
  comment: string;
  /**
   * The system name of the reporter for this location
   */
  reporter: string | null;
  /**
   * The tracks at this location
   */
  track?: TrackServer[];
}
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
