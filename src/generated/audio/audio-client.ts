/* Generated from JMRI schema audio/audio-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "audio"
 */
export interface AudioClient {
  /**
   * System name of the audio
   */
  name: string;
  /**
   * If present, set the user name of the audio
   */
  userName?: string;
  /**
   * If present, set the comment for the audio; null clears it
   */
  comment?: string | null;
  /**
   * If present, play or stop the audio source
   */
  command?: "Play" | "Stop";
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the object anyway
   */
  forceDelete?: string;
}
