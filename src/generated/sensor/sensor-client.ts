/* Generated from JMRI schema sensor/sensor-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "sensor"
 */
export interface SensorClient {
  /**
   * System name of the sensor
   */
  name: string;
  /**
   * If present, set the user name of the sensor
   */
  userName?: string;
  /**
   * If present, set the comment for the sensor; null clears it
   */
  comment?: string | null;
  /**
   * true if sensor is inverted; false otherwise
   */
  inverted?: boolean;
  /**
   * If present, sets the state of the sensor
   */
  state?: 0 | 2 | 4;
  /**
   * Token from an earlier 409 delete conflict error; send it with a delete to delete the object anyway
   */
  forceDelete?: string;
}
