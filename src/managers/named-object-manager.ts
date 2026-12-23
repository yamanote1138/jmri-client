// Shared state handling for JMRI named objects (sensors, lights, turnouts)

import { EventEmitter } from 'eventemitter3';
import { WebSocketClient } from '../core/websocket-client.js';
import { JmriError } from '../types/errors.js';
import type { ClientMessageData, ServerMessageData } from '../generated/index.js';
import type { Method, TypedReply, TypedRequest } from '../types/protocol.js';

/** Message types handled here: each has a `name`, a numeric `state` and a list request */
export type NamedObjectType = 'turnout' | 'light' | 'sensor';

/**
 * Caches named object states, keeps JMRI subscriptions alive across reconnects, and emits changes.
 * `K` is the JMRI message type; `TState` is the enum that names that type's state numbers.
 */
export abstract class NamedObjectManager<K extends NamedObjectType, TState extends number> extends EventEmitter {
  protected client: WebSocketClient;
  private states: Map<string, TState> = new Map();
  private subscribed: Set<string> = new Set();

  constructor(client: WebSocketClient, private readonly type: K, private readonly changeEvent: string, private readonly unknownState: TState) {
    super();
    this.client = client;

    this.client.on('update', (message: { type: string }) => {
      if (message.type === this.type) {
        this.handleUpdate(message as TypedReply<K>);
      }
    });

    this.client.on('reconnected', () => {
      void this.resubscribe();
    });
  }

  /** One schema-typed request for this manager's type (the generic K can't be checked by the compiler, so it is cast once here) */
  private send(data: ClientMessageData[K], method?: Method): Promise<TypedReply<K>> {
    return this.client.request({ type: this.type, ...(method && { method }), data } as TypedRequest<K>);
  }

  /** Fetch by system or user name; JMRI then pushes changes, cached under the system name it replies with */
  protected async fetchState(name: string): Promise<TState> {
    const response = await this.send({ name } as ClientMessageData[K]);
    const state = (response?.data?.state ?? this.unknownState) as TState;
    const systemName: string = response?.data?.name || name;
    const known = this.states.has(systemName);
    this.subscribed.add(systemName);
    if (known) {
      this.updateState(systemName, state);
    } else {
      this.states.set(systemName, state);
    }
    return state;
  }

  /** Post a new state; the cache and change event use the state JMRI reports back */
  protected async postState(name: string, state: TState): Promise<void> {
    const response = await this.send({ name, state } as ClientMessageData[K], 'post');
    const systemName: string = response?.data?.name || name;
    this.subscribed.add(systemName);
    this.updateState(systemName, (response?.data?.state ?? state) as TState);
  }

  /** List every object of this type (does not subscribe to their changes) */
  protected async listAll(): Promise<ServerMessageData[K][]> {
    const entries = (await this.client.requestList(this.type)) as ServerMessageData[K][];

    for (const entry of entries) {
      if (entry.name && entry.state !== undefined) {
        this.states.set(entry.name, entry.state as TState);
      }
    }

    return entries;
  }

  /**
   * List every object of this type and subscribe to each one's changes.
   * JMRI sends state changes only for objects the client has asked for by name, and a list
   * does not count. Objects added after this call are not watched until it is called again.
   * An object that disappears between the list and its subscription is skipped.
   */
  protected async watchAll(): Promise<ServerMessageData[K][]> {
    const entries = await this.listAll();

    const results = await Promise.allSettled(
      entries.map(entry => (entry.name && !this.subscribed.has(entry.name) ? this.fetchState(entry.name) : undefined))
    );
    for (const result of results) {
      if (result.status === 'rejected' && !(result.reason instanceof JmriError && result.reason.code === 404)) {
        this.emit('error', result.reason);
      }
    }

    // The list shows the state at the time of the list; the cache has the latest
    return entries.map(entry =>
      entry.name && this.states.has(entry.name) ? { ...entry, state: this.states.get(entry.name) } : entry
    ) as ServerMessageData[K][];
  }

  /** Cached state without a network request */
  protected cachedState(name: string): TState | undefined {
    return this.states.get(name);
  }

  /** Copy of all cached states */
  protected cachedStates(): Map<string, TState> {
    return new Map(this.states);
  }

  /** Re-fetch subscribed objects at once so the new connection gets their changes again */
  private async resubscribe(): Promise<void> {
    await Promise.all([...this.subscribed].map(async name => {
      try {
        const response = await this.send({ name } as ClientMessageData[K]);
        this.updateState(name, (response?.data?.state ?? this.unknownState) as TState);
      } catch (error) {
        if (error instanceof JmriError && error.code === 404) {
          this.subscribed.delete(name);
          this.states.delete(name);
        }
        this.emit('error', error);
      }
    }));
  }

  /** Handle unsolicited state updates from JMRI */
  private handleUpdate(message: TypedReply<K>): void {
    const name = message.data?.name;
    const state = message.data?.state;

    if (!name || state === undefined) return;

    this.updateState(name, state as TState);
  }

  /** Cache a state and emit the change event if it differs */
  private updateState(name: string, state: TState): void {
    const oldState = this.states.get(name);
    this.states.set(name, state);

    if (oldState !== state) {
      this.emit(this.changeEvent, name, state);
    }
  }
}
