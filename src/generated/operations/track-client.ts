/* Generated from JMRI schema operations/track-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "track"
 *
 * Requires at least one of: name + location or userName + location + type.
 */
export interface TrackClient {
  /**
   * Operations id of the track being requested; required except when PUTing a track
   */
  name?: string;
  /**
   * Operations name of the track being requested; required if PUTing a track
   */
  userName?: string;
  /**
   * Freeform comment concerning track
   */
  comment?: string;
  /**
   * Track length for available siding calculations
   */
  length?: number;
  /**
   * Operations Id of parent location
   */
  location?: string;
  /**
   * The system name of the reporter for this track
   */
  reporter?: string | null;
  /**
   * The type of track
   */
  type?: ("Interchange" | "Siding" | "Staging" | "Yard") | null;
}
