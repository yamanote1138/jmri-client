/* Generated from JMRI schema block/block-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "block"
 */
export interface BlockClient {
  /**
   * System name of the block
   */
  name: string;
  /**
   * If present, set the user name of the block
   */
  userName?: string;
  /**
   * If present, set the comment for the block; null removes it
   */
  comment?: string | null;
  /**
   * If present, sets the value of the block, usually the train in it; null clears it
   */
  value?: string | null;
  /**
   * If present, 2 sets the block occupied and 4 unoccupied; 0 leaves it alone
   */
  state?: 0 | 2 | 4;
  /**
   * If present, the system name of the sensor that detects the block; null removes it
   */
  sensor?: string | null;
  /**
   * If present, the system name of the reporter for the block; null removes it
   */
  reporter?: string | null;
  /**
   * The authorized speed through the block; authorized values depend on signal system in use
   */
  speed?: string;
  /**
   * Curvature of block; allowed values correspond to NONE, GRADUAL, TIGHT, SEVERE in that order
   */
  curvature?: 0 | 1 | 2 | 4;
  /**
   * Direction of block; see http://jmri.org/JavaDoc/doc/jmri/Path.html for possible values
   */
  direction?: number;
  /**
   * Length of block in millimeters
   */
  length?: number;
  /**
   * true if block allows a train to enter it while occupied; false otherwise
   */
  permissive?: boolean;
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the object anyway
   */
  forceDelete?: string;
}
