/* Generated from JMRI schema layoutblock/layoutBlock-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "layoutBlock"
 */
export interface LayoutBlockServer {
  /**
   * System name of the layoutBlock
   */
  name: string;
  /**
   * User name of the layoutBlock
   */
  userName: string;
  /**
   * Comment for the layoutBlock
   */
  comment: string | null;
  /**
   * NamedBean properties of the layoutBlock; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * The state of the layoutBlock
   */
  state: number;
  /**
   * Name of underlying block
   */
  block: string | null;
  /**
   * Name of memory for block
   */
  memory: string | null;
  /**
   * Name of occupancy sensor for block
   */
  occupancySensor: string | null;
  /**
   * State of occupancy sensor for block
   */
  occupiedSense: number;
  /**
   * Color of block on panel
   */
  blockColor: string;
  /**
   * Color of track in block on panel
   */
  trackColor: string;
  /**
   * Color of track in block on panel when occupied
   */
  occupiedColor: string;
  /**
   * Extra color in block on panel
   */
  extraColor: string;
  /**
   * "true" is extra colors are to be used; "false" otherwise
   */
  useExtraColor: boolean;
}
