/* Generated from JMRI schema util/metadata-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "metadata"
 */
export interface MetadataClient {
  /**
   * Name of metadata element
   */
  name:
    | "JMRIVERSION"
    | "JMRIVERCANON"
    | "JMRIVERMAJOR"
    | "JMRIVERMINOR"
    | "JMRIVERTEST"
    | "JVMVERSION"
    | "JVMVENDOR"
    | "activeProfile"
    | "copyright";
}
