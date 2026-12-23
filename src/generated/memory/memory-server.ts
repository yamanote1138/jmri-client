/* Generated from JMRI schema memory/memory-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "memory"
 */
export interface MemoryServer {
  /**
   * System name of the memory
   */
  name: string;
  /**
   * User name of the memory
   */
  userName: string | null;
  /**
   * Comment for the memory
   */
  comment: string | null;
  /**
   * NamedBean properties of the memory; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * The memory's value: text, or an object if the value is an idTag, reporter or roster entry
   */
  value: string | {} | null;
}
