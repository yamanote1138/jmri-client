/* Generated from JMRI schema util/metadata-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "metadata"
 */
export interface MetadataServer {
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
  /**
   * Value of metadata listed in "name"
   */
  value: string;
}
