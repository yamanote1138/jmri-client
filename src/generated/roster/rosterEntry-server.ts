/* Generated from JMRI schema roster/rosterEntry-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "rosterEntry"
 */
export interface RosterEntryServer {
  /**
   * Identity of the rosterEntry
   */
  name: string;
  /**
   * DCC address of the rosterEntry
   */
  address: string;
  /**
   * true if the DCC address of the rosterEntry is a long address
   */
  isLongAddress: boolean;
  /**
   * Owning railroad of the rosterEntry
   */
  road: string;
  /**
   * Owning railroad roster number of the rosterEntry
   */
  number: string;
  /**
   * Manufacturer of device in the rosterEntry
   */
  mfg: string;
  /**
   * Model of device in the rosterEntry
   */
  model: string;
  /**
   * Model of the decoder controlling the rosterEntry
   */
  decoderModel: string;
  /**
   * Family of the decoder controlling the rosterEntry
   */
  decoderFamily: string;
  /**
   * Maximum speed of the rosterEntry as a percentage
   */
  maxSpeedPct: number;
  /**
   * Function key that triggers shunting capability
   */
  shuntingFunction: string | null;
  /**
   * Owner of device in rosterEntry
   */
  owner: string;
  /**
   * The date this rosterEntry was last modified in ISO 8601 format
   */
  dateModified: string | null;
  /**
   * Comment for the rosterEntry
   */
  comment: string;
  /**
   * URL of icon for the rosterEntry
   */
  icon: string | null;
  /**
   * URL of image for the rosterEntry
   */
  image: string | null;
  /**
   * Function keys for the rosterEntry
   */
  functionKeys: {
    /**
     * Function key
     */
    name: string;
    /**
     * Label for function key
     */
    label: string | null;
    /**
     * "false" if key is momentary, "true" otherwise
     */
    lockable: boolean;
    /**
     * URL of icon for function key when not selected or pressed
     */
    icon: string | null;
    /**
     * URL of icon for function key when selected or pressed
     */
    selectedIcon: string | null;
  }[];
  /**
   * rosterGroups this rosterEntry is in
   *
   * Items: Name of the rosterGroup
   */
  rosterGroups: string[];
  /**
   * Additional properties of the rosterEntry
   */
  attributes: {
    /**
     * Key by which attribute is accessed
     */
    name: string;
    /**
     * String value of attribute or null
     */
    value: string | null;
  }[];
}
