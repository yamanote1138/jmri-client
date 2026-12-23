/* Generated from JMRI schema audio/audio-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "audio"
 */
export interface AudioServer {
  /**
   * System name of the audio
   */
  name: string;
  /**
   * User name of the audio
   */
  userName: string | null;
  /**
   * Comment for the audio
   */
  comment: string | null;
  /**
   * NamedBean properties of the audio; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * The state of the audio source: 0 if it hasn't played or stopped yet, 16 if stopped, 17 if playing
   */
  state: 0 | 16 | 17;
  /**
   * Only sent while playing: how many times the source loops; -1 means forever
   */
  playNumLoops?: number;
}
