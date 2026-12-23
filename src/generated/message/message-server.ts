/* Generated from JMRI schema message/message-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "message"
 */
export interface MessageServer {
  /**
   * Unsolicited message
   */
  message: string;
  /**
   * Context for message
   */
  context: {} | null;
  /**
   * Type of message
   */
  type: "error" | "info" | "success" | "warning";
  /**
   * Locale for message display
   */
  locale: string;
}
