/* Generated from JMRI schema audioicon/audioicon-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "audioicon"
 */
export interface AudioiconServer {
  /**
   * The identity of the audio icon
   */
  identity: number;
  /**
   * What the client should do with the sound
   */
  command: "None" | "Play" | "Stop";
  /**
   * The number of times to play the sound, or -1 to play it continuously. Not present if command is None.
   */
  playNumLoops?: number;
}
