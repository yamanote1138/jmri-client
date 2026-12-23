/* Generated from JMRI schema util/node-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "node"
 */
export interface NodeServer {
  /**
   * The current JMRI node identity
   */
  node: string;
  /**
   * Prior node identities this node had
   *
   * Items: The former node identity
   */
  formerNodes: string[];
}
