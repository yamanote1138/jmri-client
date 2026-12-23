/**
 * Roster management
 */

import { WebSocketClient } from '../core/websocket-client.js';
import type { RosterEntryServer } from '../generated/roster/rosterEntry-server.js';
import type { RosterGroupServer } from '../generated/roster/rosterGroup-server.js';

/**
 * Reads the locomotive roster. JMRI does the filtering; nothing is cached here.
 */
export class RosterManager {
  constructor(private client: WebSocketClient) {}

  /**
   * Get all roster entries
   */
  async getRoster(): Promise<RosterEntryServer[]> {
    return this.client.requestList('roster');
  }

  /**
   * Get a roster entry by name
   */
  async getRosterEntryByName(name: string): Promise<RosterEntryServer | undefined> {
    const [entry] = await this.client.requestList('roster', { name });
    return entry;
  }

  /**
   * Get a roster entry by DCC address
   */
  async getRosterEntryByAddress(address: string | number): Promise<RosterEntryServer | undefined> {
    const [entry] = await this.client.requestList('roster', { address: String(address) });
    return entry;
  }

  /**
   * Get all roster groups
   */
  async getRosterGroups(): Promise<RosterGroupServer[]> {
    return this.client.requestList('rosterGroup');
  }

  /**
   * Get roster entries belonging to a specific group
   * ("All Entries" is JMRI's virtual group holding everything)
   */
  async getRosterEntriesByGroup(group: string): Promise<RosterEntryServer[]> {
    return this.client.requestList('roster', { group });
  }
}
