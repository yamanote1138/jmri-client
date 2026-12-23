/* Generated from JMRI schema util/panel-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "panel"
 */
export interface PanelServer {
  /**
   * Name of panel for reference
   */
  name: string;
  /**
   * Name of panel for display
   */
  userName: string;
  /**
   * URL to access the panel from the JMRI application web server
   */
  URL: string;
  /**
   * Type of panel being requested
   */
  type: "Switchboard" | "Panel" | "Control Panel" | "Layout";
}
