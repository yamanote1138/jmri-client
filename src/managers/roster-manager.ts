/**
 * Roster management
 */

import { WebSocketClient } from '../core/websocket-client.js';
import type { RosterEntryServer } from '../generated/roster/rosterEntry-server.js';
import type { RosterGroupServer } from '../generated/roster/rosterGroup-server.js';

/** JMRI's name for the virtual roster group holding every entry */
const ALL_ENTRIES_GROUP = 'All Entries';

/**
 * Manages the locomotive roster
 */
export class RosterManager {
  private client: WebSocketClient;
  private rosterCache: Map<string, RosterEntryServer> = new Map();

  constructor(client: WebSocketClient) {
    this.client = client;
  }

  /**
   * Get all roster entries (refreshes the cache)
   */
  async getRoster(): Promise<RosterEntryServer[]> {
    const entries = await this.client.requestList('roster');

    this.rosterCache.clear();
    for (const entry of entries) {
      this.rosterCache.set(entry.name, entry);
    }

    return entries;
  }

  /**
   * Get roster entry by name
   */
  async getRosterEntryByName(name: string): Promise<RosterEntryServer | undefined> {
    if (this.rosterCache.has(name)) {
      return this.rosterCache.get(name);
    }

    await this.getRoster();
    return this.rosterCache.get(name);
  }

  /**
   * Get roster entry by address
   */
  async getRosterEntryByAddress(address: string | number): Promise<RosterEntryServer | undefined> {
    if (this.rosterCache.size === 0) {
      await this.getRoster();
    }

    const addressStr = address.toString();

    for (const entry of this.rosterCache.values()) {
      if (entry.address === addressStr) {
        return entry;
      }
    }

    return undefined;
  }

  /**
   * Search the roster by partial name, address, road or number match
   */
  async searchRoster(query: string): Promise<RosterEntryServer[]> {
    if (this.rosterCache.size === 0) {
      await this.getRoster();
    }

    const lowerQuery = query.toLowerCase();

    return [...this.rosterCache.values()].filter(entry =>
      entry.name.toLowerCase().includes(lowerQuery) ||
      entry.address.includes(query) ||
      entry.road?.toLowerCase().includes(lowerQuery) ||
      entry.number?.includes(query)
    );
  }

  /**
   * Get all roster groups
   */
  async getRosterGroups(): Promise<RosterGroupServer[]> {
    return this.client.requestList('rosterGroup');
  }

  /**
   * Get roster entries belonging to a specific group.
   * The filter is sent to JMRI, but JMRI 5.19 ignores it (its roster list handler drops the
   * request data), so the result is also filtered here by each entry's `rosterGroups`.
   * "All Entries" is JMRI's virtual group for everything and isn't listed on entries.
   */
  async getRosterEntriesByGroup(group: string): Promise<RosterEntryServer[]> {
    const entries = await this.client.requestList('roster', { group });

    if (group === ALL_ENTRIES_GROUP) return entries;
    return entries.filter(entry => entry.rosterGroups.includes(group));
  }

  /**
   * Get cached roster (no network request)
   */
  getCachedRoster(): RosterEntryServer[] {
    return Array.from(this.rosterCache.values());
  }

  /**
   * Clear roster cache
   */
  clearCache(): void {
    this.rosterCache.clear();
  }
}
