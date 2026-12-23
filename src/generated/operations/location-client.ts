/* Generated from JMRI schema operations/location-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "location"
 */
export type LocationClient = {
  [k: string]: unknown;
} & {
  /**
   * Operations id of the location being requested; required except when PUTing a location
   */
  name?: string;
  /**
   * Operations name of the location being requested; required if PUTing a location
   */
  userName?: string;
  /**
   * Freeform comment concerning location
   */
  comment?: string;
  /**
   * The system name of the reporter for this location
   */
  reporter?: string | null;
};
