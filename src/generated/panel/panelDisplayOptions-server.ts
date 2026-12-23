/* Generated from JMRI schema panel/panelDisplayOptions-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "panelDisplayOptions"
 */
export interface PanelDisplayOptionsServer {
  /**
   * Title of the panel whose display options changed
   */
  name: string;
  /**
   * What changed
   */
  value: "displayOptionsChanged";
}
