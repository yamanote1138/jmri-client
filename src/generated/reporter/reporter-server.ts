/* Generated from JMRI schema reporter/reporter-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "reporter"
 */
export interface ReporterServer {
  /**
   * System name of the reporter
   */
  name: string;
  /**
   * User name of the reporter
   */
  userName: string | null;
  /**
   * Comment for the reporter
   */
  comment: string | null;
  /**
   * NamedBean properties of the reporter; each item has a single key, the property name, with the value as a string or null
   */
  properties?: {
    [k: string]: string | null;
  }[];
  /**
   * The state of the reporter; what it means depends on the hardware (a LocoNet transponding reporter uses the loco address, for example)
   */
  state: number;
  /**
   * The current reported value as a string
   */
  report: string | null;
  /**
   * The last reported value as a string
   */
  lastReport: string | null;
  /**
   * The current reported value or <no report> or <blank>
   */
  value: string;
}
