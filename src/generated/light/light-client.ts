/* Generated from JMRI schema light/light-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "light"
 */
export interface LightClient {
  /**
   * System name of the light
   */
  name: string;
  /**
   * If present, set the user name of the light
   */
  userName?: string;
  /**
   * If present, set the comment for the light; null clears it
   */
  comment?: string | null;
  /**
   * If present, sets the state of the light
   */
  state?: 0 | 2 | 4;
}
