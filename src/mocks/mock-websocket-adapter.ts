/**
 * A WebSocket adapter that talks to the mock JMRI instead of a network socket.
 *
 * It sits where the browser/Node socket sits, so mock mode runs through the same
 * client code as a real connection: JSON on the wire, id matching, id-less throttle
 * replies, the bare-array `systemConnections` list, heartbeats and close handling.
 */

import { EventEmitter } from 'eventemitter3';
import { ReadyState, type WebSocketAdapter } from '../core/websocket-adapter.js';
import type { MockResponseManager } from './mock-response-manager.js';

/** Time the fake connection takes to open, in ms */
const CONNECT_DELAY_MS = 10;

export class MockWebSocketAdapter extends EventEmitter implements WebSocketAdapter {
  private state: number = ReadyState.CONNECTING;
  private timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(private readonly server: MockResponseManager) {
    super();
    this.later(() => this.open(), CONNECT_DELAY_MS);
  }

  get readyState(): number {
    return this.state;
  }

  send(data: string): void {
    if (this.state !== ReadyState.OPEN) {
      throw new Error('Mock WebSocket is not open');
    }
    let request: any;
    try {
      request = JSON.parse(data);
    } catch {
      return;
    }
    // JMRI answers goodbye by closing the socket, not with a message
    if (request.type === 'goodbye') {
      return;
    }
    void this.reply(request);
  }

  close(code = 1000, reason = ''): void {
    if (this.state === ReadyState.CLOSED) {
      return;
    }
    this.state = ReadyState.CLOSED;
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    // A real socket reports its close asynchronously
    setImmediate(() => this.emit('close', code, reason));
  }

  private async open(): Promise<void> {
    const hello = await this.server.getMockResponse({ type: 'hello' });
    if (this.state !== ReadyState.CONNECTING) return;
    this.state = ReadyState.OPEN;
    this.emit('open');
    if (hello) this.emit('message', JSON.stringify(hello));
  }

  private async reply(request: any): Promise<void> {
    const response = await this.server.getMockResponse(request);
    if (!response || this.state !== ReadyState.OPEN) return;

    // JMRI echoes the request id, except on throttle replies
    if (request.id !== undefined && response.type !== 'throttle') {
      response.id = request.id;
    }

    // JMRI answers systemConnections with a bare array, the id on each element
    if (request.type === 'systemConnections' && response.type === 'list' && Array.isArray(response.data)) {
      const bare = response.data.map((element: any) => ({ ...element, id: request.id }));
      this.emit('message', JSON.stringify(bare));
      return;
    }

    this.emit('message', JSON.stringify(response));
  }

  private later(fn: () => void, ms: number): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      fn();
    }, ms);
    this.timers.add(timer);
  }
}
