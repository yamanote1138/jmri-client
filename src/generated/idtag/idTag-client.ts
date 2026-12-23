/* Generated from JMRI schema idtag/idTag-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "idTag"
 */
export interface IdTagClient {
  /**
   * System name of the idTag
   */
  name: string;
  /**
   * If present, set the user name of the idTag
   */
  userName?: string;
  /**
   * If present, set the comment for the idTag; null clears it
   */
  comment?: string | null;
  /**
   * If present, sets the reporter to have last seen the idTag
   */
  reporter?: string | null;
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the object anyway
   */
  forceDelete?: string;
}
