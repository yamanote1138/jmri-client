/* Generated from JMRI schema util/error-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data in an error message from JMRI
 */
export interface ErrorServer {
  /**
   * HTTP status code for the error, such as 400, 404, 409 or 500
   */
  code: number;
  /**
   * Description of the error in the client's language, suitable to show to a user
   */
  message: string;
  /**
   * Only sent when a delete fails with a 409 because something is using the object; send this token back as "forceDelete" in a second delete to delete it anyway
   */
  forceDelete?: string;
  /**
   * What is using the object, sent with a 409 delete conflict; a list of names for most types, or full messages for each car or location for operations
   */
  conflict?: (string | {})[];
  [k: string]: unknown;
}
