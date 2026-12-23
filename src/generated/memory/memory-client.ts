/* Generated from JMRI schema memory/memory-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "memory"
 */
export interface MemoryClient {
  /**
   * System name of the memory
   */
  name: string;
  /**
   * If present, set the user name of the memory
   */
  userName?: string;
  /**
   * If present, set the comment for the memory; null clears it
   */
  comment?: string | null;
  /**
   * If present, sets the value of the memory; null clears it
   */
  value?: string | null;
}
