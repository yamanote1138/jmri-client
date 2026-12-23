/* Generated from JMRI schema roster/rosterEntry-client.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Schema data object in message from client to JMRI for type "rosterEntry"
 */
export interface RosterEntryClient {
  /**
   * Identity of the rosterEntry
   */
  name: string;
  /**
   * If present, set the DCC address of the rosterEntry
   */
  address?: string;
  /**
   * If present, set the owning railroad of the rosterEntry
   */
  road?: string;
  /**
   * If present, set the owning railroad roster number of the rosterEntry
   */
  number?: string;
  /**
   * If present, set the manufacturer of the device in the rosterEntry
   */
  mfg?: string;
  /**
   * If present, set the model of the device in the rosterEntry
   */
  model?: string;
  /**
   * If present, set the maximum speed of the rosterEntry as a percentage
   */
  maxSpeedPct?: number;
  /**
   * If present, set the function key that triggers shunting capability; null clears it
   */
  shuntingFunction?: string | null;
  /**
   * If present, set the owner of the device in the rosterEntry; null clears it, which resets it to the default owner if one is set
   */
  owner?: string | null;
  /**
   * If present, set the comment for the rosterEntry; null clears it
   */
  comment?: string | null;
  /**
   * If present, set the label and lockable state of each listed function key
   */
  functionKeys?: {
    /**
     * Function key; must not be above the rosterEntry's highest function number
     */
    name: string;
    /**
     * Label for function key; null clears it
     */
    label?: string | null;
    /**
     * "false" if key is momentary, "true" otherwise
     */
    lockable?: boolean;
  }[];
  /**
   * If present, replaces the additional properties of the rosterEntry; any attribute not listed is removed
   */
  attributes?: {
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
