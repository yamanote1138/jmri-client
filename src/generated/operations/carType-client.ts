/* Generated from JMRI schema operations/carType-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for operations type "carType"
 */
export interface CarTypeClient {
  /**
   * Name of car type being requested
   */
  name: string;
  /**
   * New name for the car type being requested
   */
  rename?: string;
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the car type anyway
   */
  forceDelete?: string;
}
