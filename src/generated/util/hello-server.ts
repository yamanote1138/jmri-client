/* Generated from JMRI schema util/hello-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "hello"
 */
export interface HelloServer {
  /**
   * JMRI version
   */
  JMRI: string;
  /**
   * JSON protocol version in major.minor.patch form; provides more detail than "version", but cannot be used to set preferred version
   */
  json: string;
  /**
   * JSON protocol version in the API form
   */
  version: string;
  /**
   * Frequency, in milliseconds, in which the JSON client must send a message to maintain a connection
   */
  heartbeat: number;
  /**
   * The name of the railroad
   */
  railroad: string;
  /**
   * The current node identity
   */
  node: string;
  /**
   * The name of the current profile or null if no profile is active
   */
  activeProfile: string | null;
}
