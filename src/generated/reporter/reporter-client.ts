/* Generated from JMRI schema reporter/reporter-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "reporter"
 */
export interface ReporterClient {
  /**
   * System name of the reporter
   */
  name: string;
  /**
   * If present, set the user name of the reporter
   */
  userName?: string;
  /**
   * If present, set the comment for the reporter; null clears it
   */
  comment?: string | null;
  /**
   * If present, set the current report; null clears it
   */
  report?: string | null;
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the object anyway
   */
  forceDelete?: string;
}
