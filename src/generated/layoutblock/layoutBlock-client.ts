/* Generated from JMRI schema layoutblock/layoutBlock-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "layoutBlock". With the excpetion of name, all properties are optional, and if specified in a post or put message, will update the layoutBlock in the server.
 */
export interface LayoutBlockClient {
  /**
   * System name of the layoutBlock; may be empty or null when putting a new layoutBlock
   */
  name: string | null;
  /**
   * If present, set the user name of the layoutBlock; if not present when putting a new layoutBlock, name must be empty or null to generate an automatically named layoutBlock
   */
  userName?: string;
  /**
   * If present, set the comment for the layout block; null removes it
   */
  comment?: string | null;
  /**
   * Name of memory for block
   */
  memory?: string | null;
  /**
   * Name of occupancy sensor for block
   */
  occupancySensor?: string | null;
  /**
   * Color of track in block on panel
   */
  trackColor?: string;
  /**
   * Color of track in block on panel when occupied
   */
  occupiedColor?: string;
  /**
   * Extra color in block on panel
   */
  extraColor?: string;
  /**
   * "true" is extra colors are to be used; "false" otherwise
   */
  useExtraColor?: boolean;
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the object anyway
   */
  forceDelete?: string;
}
