/* Generated from JMRI schema util/networkService-server.json by scripts/generate-types.mjs. Do not edit. */

/**
 * Data portion of message from JMRI to client for type "networkService"; may contain additional service-specific properties
 */
export interface NetworkServiceServer {
  /**
   * mDNS type of service
   */
  name: string;
  /**
   * mDNS name of service
   */
  userName: string;
  /**
   * Network port service is running on
   */
  port: number;
  /**
   * mDNS type of service
   */
  type: string;
  /**
   * JMRI complete version including build stamps
   */
  version: string;
  /**
   * JMRI simple version
   */
  jmri: string;
  /**
   * Default JSON service version supported by service if present
   */
  json?: string;
  /**
   * Name of JMRI node
   */
  node: string;
  [k: string]: unknown;
}
