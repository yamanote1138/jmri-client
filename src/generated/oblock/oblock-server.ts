/* Generated from JMRI schema oblock/oblock-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "oblock"
 */
export interface OblockServer {
  /**
   * System name of the OBlock
   */
  name: string;
  /**
   * User name of the OBlock
   */
  userName: string | null;
  /**
   * Comment for the OBlock
   */
  comment: string | null;
  /**
   * NamedBean properties of the OBlock; each item has a single key, the property name, with the value as a string or null
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * The status of the OBlock, a sum of flags: 2 occupied, 4 unoccupied, 16 allocated to a warrant, 32 a running train has reached it, 64 out of service, 128 track error, 256 dark (no detector); 0 if unknown. A dark block with no other flags is sent as 0
   */
  status: number;
  /**
   * The system name of the sensor associated with the OBlock
   */
  sensor: string | null;
  /**
   * Allocated warrant for the OBlock
   */
  warrant: string | null;
  /**
   * Train in Warrant for the OBlock
   */
  train: string | null;
}
