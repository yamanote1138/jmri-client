/* Generated from JMRI schema util/version-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data in a "version" message from JMRI: each protocol version JMRI supports, such as "5.5.0", mapped to its URL path part, such as "v5"
 */
export interface VersionServer {
  /**
   * URL path part for this protocol version, such as "v5" in /json/v5/
   *
   * This interface was referenced by `VersionServer`'s JSON-Schema definition
   * via the `patternProperty` "^[0-9]+\.[0-9]+\.[0-9]+$".
   */
  [k: string]: string;
}
