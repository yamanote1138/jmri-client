/* Generated from JMRI schema block/block-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "block"
 */
export interface BlockServer {
  /**
   * System name of the block
   */
  name: string;
  /**
   * User name of the block
   */
  userName: string | null;
  /**
   * Comment for the block
   */
  comment: string | null;
  /**
   * NamedBean properties of the block; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * The state of the block: 0 if unknown, 2 if occupied, 4 if unoccupied, 8 if inconsistent
   */
  state: number;
  /**
   * The block's value, usually the train in it: text, or an object if the value is an idTag, reporter or roster entry
   */
  value: string | {} | null;
  /**
   * The train the block is allocated to, for example by Dispatcher, which may not have reached it yet or may have left it: a roster entry, idTag or Reporter as an object, other values as text, or null if the block is not allocated or no value was given
   */
  allocatedValue: string | {} | null;
  /**
   * The system name of the sensor associated with the block
   */
  sensor: string | null;
  /**
   * The authorized speed through the block; authorized values depend on signal system in use
   */
  speed: string;
  /**
   * Curvature of block; allowed values correspond to NONE, GRADUAL, TIGHT, SEVERE in that order
   */
  curvature: 0 | 1 | 2 | 4;
  /**
   * Direction of block; see http://jmri.org/JavaDoc/doc/jmri/Path.html for possible values
   */
  direction: number;
  /**
   * Length of block in millimeters
   */
  length: number;
  /**
   * true if block allows a train to enter it while occupied; false otherwise
   */
  permissive: boolean;
  /**
   * The maximum allowed speed for the block
   */
  speedLimit: number;
  /**
   * List of names of blocks that trains cannot enter this block from
   *
   * Items: Name of a block that trains cannot enter this block from
   */
  denied: string[];
  /**
   * The system name of the reporter associated with the block
   */
  reporter: string | null;
}
