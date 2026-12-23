/* Generated from JMRI schema loconet/loconetSlotUsage-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "loconetSlotUsage"
 */
export interface LoconetSlotUsageServer {
  /**
   * Name of the detected LocoNet command station type, e.g. "DCS52", or null if not yet detected
   */
  commandStation: string | null;
  /**
   * Number of real loco slots currently in use (not free) on the command station
   */
  used: number;
  /**
   * Total number of real loco slots on the connected command station
   */
  total: number;
  /**
   * Number of real loco slots currently free (total minus used)
   */
  free: number;
}
