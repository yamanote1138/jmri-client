/**
 * System connections manager — discovers available JMRI hardware connection prefixes
 */

import { WebSocketClient } from '../core/websocket-client.js';
import type { SystemConnectionServer } from '../generated/util/systemConnection-server.js';

export class SystemConnectionsManager {
  private client: WebSocketClient;

  constructor(client: WebSocketClient) {
    this.client = client;
  }

  /**
   * List all available JMRI system connections and their prefixes.
   * Use the returned prefix values with power and throttle commands to
   * target a specific hardware connection when multiple are configured.
   */
  async getSystemConnections(): Promise<SystemConnectionServer[]> {
    return this.client.requestList('systemConnections');
  }
}
