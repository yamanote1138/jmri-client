/* Generated from JMRI schema sensor/sensor-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "sensor"
 */
export interface SensorServer {
  /**
   * System name of the sensor
   */
  name: string;
  /**
   * User name of the sensor
   */
  userName: string | null;
  /**
   * Comment for the sensor
   */
  comment: string | null;
  /**
   * NamedBean properties of the sensor
   */
  properties: {
    [k: string]: string | null;
  }[];
  /**
   * true if sensor is inverted; false otherwise
   */
  inverted: boolean;
  /**
   * The state of the sensor
   */
  state: 0 | 2 | 4 | 8;
}
