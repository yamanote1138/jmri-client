// Memory manager

import { WebSocketClient } from '../core/websocket-client.js';
import { MemoryValue, MemoryData } from '../types/jmri-messages.js';
import { NamedObjectManager } from './named-object-manager.js';

/**
 * Manages JMRI memories: named values that scripts, LogixNG and clients share.
 * A client can set a memory to start something and read another that reports progress.
 */
export class MemoryManager extends NamedObjectManager<'memory', MemoryValue> {
  constructor(client: WebSocketClient) {
    super(client, 'memory', 'memory:changed', null, 'value');
  }

  /** Get a memory's value by system or user name; cached under the system name JMRI replies with */
  async getMemory(name: string): Promise<MemoryValue> {
    return this.fetchState(name);
  }

  /** Set a memory's value (text), or clear it with null */
  async setMemory(name: string, value: string | null): Promise<void> {
    return this.postState(name, value);
  }

  /** List all memories known to JMRI (does not subscribe to their changes) */
  async listMemories(): Promise<MemoryData[]> {
    return this.listAll();
  }

  /**
   * List all memories and watch every one: JMRI then sends their changes, and they are
   * fetched again after a reconnect. Call it again to pick up memories added later.
   */
  async watchMemories(): Promise<MemoryData[]> {
    return this.watchAll();
  }

  /** Get a cached memory value without a network request */
  getMemoryValue(name: string): MemoryValue | undefined {
    return this.cachedState(name);
  }

  /** Get all cached memory values */
  getCachedMemories(): Map<string, MemoryValue> {
    return this.cachedStates();
  }
}
