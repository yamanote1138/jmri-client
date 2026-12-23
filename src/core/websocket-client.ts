/**
 * Core WebSocket client for JMRI communication
 */

import { EventEmitter } from 'eventemitter3';
import { createWebSocketAdapter, WebSocketAdapter } from './websocket-adapter.js';
import { JmriClientOptions } from '../types/client-options.js';
import { JmriMessage } from '../types/jmri-messages.js';
import { ConnectionState } from '../types/events.js';
import { MessageIdGenerator } from '../utils/message-id.js';
import { JmriError, JmriClientError } from '../types/errors.js';
import type { RequestType, TypedRequest, TypedReply, ListType, ListElement, ListFilter } from '../types/protocol.js';
import { ConnectionStateManager } from './connection-state-manager.js';
import { HeartbeatManager } from './heartbeat-manager.js';
import { ReconnectionManager } from './reconnection-manager.js';
import { MockResponseManager, MockWebSocketAdapter } from '../mocks/index.js';

/**
 * Pending request tracking
 */
interface PendingRequest {
  resolve: (value: any) => void;
  reject: (error: Error) => void;
  timeout: NodeJS.Timeout;
  messageType?: string;
  matchKey?: string;
  isList?: boolean;
}

/**
 * Core WebSocket client
 */
export class WebSocketClient extends EventEmitter {
  private options: JmriClientOptions;
  private ws?: WebSocketAdapter;
  private url: string;

  // Sub-managers
  private messageIdGen: MessageIdGenerator;
  private stateManager: ConnectionStateManager;
  private heartbeatManager: HeartbeatManager;
  private reconnectionManager: ReconnectionManager;
  private mockServer?: MockResponseManager;

  // Request/response tracking
  private pendingRequests: Map<number, PendingRequest> = new Map();

  // Connection state
  /** The connect() in progress, so a second call waits for it instead of returning early */
  private connectAttempt: Promise<void> | undefined;
  private isManualDisconnect: boolean = false;

  constructor(options: JmriClientOptions) {
    super();
    this.options = options;
    this.url = `${options.protocol}://${options.host}:${options.port}/json/`;

    // Initialize sub-managers
    this.messageIdGen = new MessageIdGenerator();
    this.stateManager = new ConnectionStateManager();
    this.heartbeatManager = new HeartbeatManager(options.heartbeat);
    this.reconnectionManager = new ReconnectionManager(options.reconnection);

    // Mock mode swaps the network socket for a mock JMRI; everything above the socket is unchanged
    if (options.mock.enabled) {
      this.mockServer = new MockResponseManager({
        responseDelay: options.mock.responseDelay
      });
    }

    // Wire up state manager events
    this.stateManager.on('stateChanged', (newState: ConnectionState, prevState: ConnectionState) => {
      this.emit('connectionStateChanged', newState, prevState);
    });

    // Wire up heartbeat events
    this.heartbeatManager.on('timeout', () => {
      this.emit('heartbeat:timeout');
      this.handleHeartbeatTimeout();
    });

    this.heartbeatManager.on('pingSent', () => {
      this.emit('heartbeat:sent');
    });

    // Wire up reconnection events
    this.reconnectionManager.on('attemptScheduled', (attempt: number, delay: number) => {
      this.emit('reconnecting', attempt, delay);
    });

    this.reconnectionManager.on('success', () => {
      this.emit('reconnected');
    });

    this.reconnectionManager.on('maxAttemptsReached', (attempts: number) => {
      this.stateManager.forceState(ConnectionState.DISCONNECTED);
      this.emit('reconnectionFailed', attempts);
    });

    this.reconnectionManager.on('debug', (message: string) => {
      this.emit('debug', message);
    });
  }

  /**
   * Connect to JMRI WebSocket server (or the mock JMRI)
   */
  async connect(): Promise<void> {
    if (this.stateManager.isConnected()) {
      return;
    }
    // A connect that is already under way: wait for that one
    if (this.stateManager.isConnecting() && this.connectAttempt) {
      return this.connectAttempt;
    }

    this.isManualDisconnect = false;
    this.stateManager.transition(ConnectionState.CONNECTING);

    const attempt = new Promise<void>(async (resolve, reject) => {
      let opened = false;
      try {
        const adapter = this.mockServer
          ? new MockWebSocketAdapter(this.mockServer)
          : await createWebSocketAdapter(this.url);

        // disconnect() was called while the socket was being created
        if (!this.stateManager.isConnecting()) {
          adapter.close();
          reject(new Error('Client disconnected'));
          return;
        }
        this.ws = adapter;

        this.ws.on('open', () => {
          if (!this.stateManager.isConnecting()) {
            return;
          }
          opened = true;
          this.handleOpen();
          resolve();
        });

        this.ws.on('message', (data: string) => {
          this.handleMessage(data);
        });

        this.ws.on('close', (code: number, reason: string) => {
          // Closed before it ever opened (e.g. disconnect() during connect): settle the attempt
          if (!opened) {
            reject(new Error(`WebSocket closed before it opened (code: ${code})`));
          }
          // If close happens during connection attempt, treat as connection failure
          if (this.stateManager.isConnecting()) {
            // Transition to disconnected state so reconnection can proceed
            this.stateManager.transition(ConnectionState.DISCONNECTED);
            const error = new Error(`WebSocket connection failed (code: ${code}${reason ? ', reason: ' + reason : ''})`);
            this.emit('error', error);
            reject(error);
            // Still need to handle close to trigger reconnection
            this.handleClose(code, reason);
          } else {
            this.handleClose(code, reason);
          }
        });

        this.ws.on('error', (error: Error) => {
          this.emit('error', error);
          if (this.stateManager.isConnecting()) {
            this.stateManager.transition(ConnectionState.DISCONNECTED);
            reject(error);
          }
        });
      } catch (error) {
        if (!this.stateManager.isDisconnected()) {
          this.stateManager.transition(ConnectionState.DISCONNECTED);
        }
        reject(error);
      }
    });

    this.connectAttempt = attempt;
    const clear = () => { if (this.connectAttempt === attempt) this.connectAttempt = undefined; };
    attempt.then(clear, clear);
    return attempt;
  }

  /**
   * Disconnect from JMRI WebSocket server
   */
  async disconnect(): Promise<void> {
    // Already disconnected, nothing to do
    if (this.stateManager.isDisconnected()) {
      return;
    }

    this.isManualDisconnect = true;
    this.reconnectionManager.stop();
    this.heartbeatManager.stop();

    // Send goodbye message
    if (this.stateManager.isConnected()) {
      try {
        await this.sendGoodbye();
      } catch (error) {
        // Ignore errors during goodbye
      }
    }

    // Close WebSocket
    if (this.ws) {
      this.ws.close();
      this.ws = undefined;
    }

    // Reject all pending requests
    this.rejectAllPendingRequests(new Error('Client disconnected'));

    if (!this.stateManager.isDisconnected()) {
      this.stateManager.transition(ConnectionState.DISCONNECTED);
    }
  }

  /**
   * Send message to JMRI
   */
  send(message: JmriMessage): void {
    // Nothing is queued while disconnected: JMRI drops a client's throttles when its connection ends,
    // so replaying old commands after a reconnect would be wrong
    if (!this.stateManager.isConnected()) {
      throw new JmriClientError('NOT_CONNECTED', 'Not connected to JMRI');
    }

    if (!this.ws) {
      throw new Error('WebSocket not initialized');
    }

    const json = JSON.stringify(message);
    this.ws.send(json);
    this.emit('message:sent', message);
  }

  /**
   * List every object of a type. JMRI may answer with an array of `{type, data}` messages
   * or a bare array; either way the element payloads are returned unwrapped.
   * Filters (e.g. roster `group`) go in `data`, as the schemas specify. A filtered request is sent
   * as `get`, not `list`: JMRI's roster `list` handler drops the request data (so it ignores every
   * filter), while `get` honors them, and answers with the same array.
   */
  async requestList<L extends ListType>(
    listType: L,
    ...args: [ListFilter<L>] extends [never] ? [timeout?: number] : [filter?: ListFilter<L>, timeout?: number]
  ): Promise<ListElement<L>[]> {
    const [filter, timeout] = (args.length > 1 || typeof args[0] === 'object' ? args : [undefined, args[0]]) as [object | undefined, number | undefined];
    const message: JmriMessage = filter ? { type: listType, data: filter } : { type: listType, method: 'list' };
    const response = await this.requestRaw<any>(message, timeout);
    const raw = response?.data;
    const entries: any[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
    return entries.map(e => e?.data ?? e);
  }

  /**
   * Send a request and wait for JMRI's reply. Request and reply are typed from the
   * JMRI schemas for the message `type`. For types without a schema, or to bypass
   * checking deliberately, use `requestRaw`.
   */
  async request<K extends RequestType>(message: TypedRequest<K>, timeout?: number): Promise<TypedReply<K>> {
    return this.requestRaw<TypedReply<K>>(message as JmriMessage, timeout);
  }

  /**
   * Send an untyped request and wait for the reply.
   * Escape hatch for message types the schemas don't cover; prefer `request`.
   */
  async requestRaw<T = any>(message: JmriMessage, timeout?: number): Promise<T> {
    // Assign message ID
    const id = this.messageIdGen.next();
    message.id = id;

    return new Promise((resolve, reject) => {
      // Set up timeout
      const timeoutMs = timeout || this.options.requestTimeout;
      const timeoutHandle = setTimeout(() => {
        this.pendingRequests.delete(id);
        reject(new Error(`Request timeout after ${timeoutMs}ms`));
      }, timeoutMs);

      // Track pending request with metadata for matching responses without IDs
      const pendingRequest: PendingRequest = {
        resolve,
        reject,
        timeout: timeoutHandle,
        messageType: message.type,
        isList: message.method === 'list'
      };

      // Named requests only accept id-less replies for the same name
      const requestName = (message.data as any)?.name ?? (message.data as any)?.throttle;
      if (typeof requestName === 'string') {
        pendingRequest.matchKey = requestName;
      }

      this.pendingRequests.set(id, pendingRequest);

      // Send message
      try {
        this.send(message);
      } catch (error) {
        this.pendingRequests.delete(id);
        clearTimeout(timeoutHandle);
        reject(error);
      }
    });
  }

  /**
   * Get current connection state
   */
  getState(): ConnectionState {
    return this.stateManager.getState();
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.stateManager.isConnected();
  }

  /**
   * Handle WebSocket open event
   */
  private handleOpen(): void {
    this.stateManager.transition(ConnectionState.CONNECTED);
    this.emit('connected');

    // Start heartbeat
    if (this.options.heartbeat.enabled) {
      this.heartbeatManager.start(() => this.sendPing());
    }
  }

  /**
   * Handle WebSocket message event
   */
  private handleMessage(data: string): void {
    try {
      const parsed = JSON.parse(data);
      // JMRI answers some lists (e.g. systemConnections) with a bare array carrying the id on each element
      const message: JmriMessage = Array.isArray(parsed)
        ? { type: 'list', data: parsed, id: parsed[0]?.id ?? this.oldestPendingListId() } as any
        : parsed;
      this.processMessage(message);
    } catch (error) {
      this.emit('error', new Error(`Failed to parse message: ${error}`));
    }
  }

  /**
   * Process a parsed message
   */
  private processMessage(message: JmriMessage): void {
    this.emit('message:received', message);

    // Handle pong
    if (message.type === 'pong') {
      this.heartbeatManager.receivedPong();
      return;
    }

    // Handle hello
    if (message.type === 'hello') {
      this.emit('hello', message.data);
      return;
    }

    // Handle response to request
    if (message.id !== undefined) {
      const pending = this.pendingRequests.get(message.id);
      if (pending) {
        clearTimeout(pending.timeout);
        this.pendingRequests.delete(message.id);
        if (message.type === 'error') {
          pending.reject(this.toJmriError(message));
        } else {
          pending.resolve(message);
        }
        return;
      }
    }

    // Handle responses without ID (like throttle responses from JMRI)
    // Match by message type and data
    if (message.id === undefined) {
      const data = message.data as any;
      const messageName = data?.throttle || data?.name;
      for (const [id, pending] of this.pendingRequests.entries()) {
        if (pending.messageType !== message.type) continue;
        // JMRI echoes ids for named objects, so only throttle replies may match by name here
        if (pending.matchKey !== undefined && (message.type !== 'throttle' || messageName !== pending.matchKey)) continue;
        if (pending.isList && messageName !== undefined) continue;
        clearTimeout(pending.timeout);
        this.pendingRequests.delete(id);
        pending.resolve(message);
        return;
      }
    }

    // Handle unsolicited updates (auto-subscriptions)
    this.emit('update', message);
  }

  /** An empty bare array has no element to carry the request id, so it answers the oldest waiting list request */
  private oldestPendingListId(): number | undefined {
    for (const [id, pending] of this.pendingRequests) {
      if (pending.isList) return id;
    }
    return undefined;
  }

  /** Turn a JMRI error message into a JmriError */
  private toJmriError(message: any): JmriError {
    return new JmriError(message?.data ?? {});
  }

  /**
   * Handle WebSocket close event
   */
  private handleClose(code: number, reason: string): void {
    this.heartbeatManager.stop();

    const wasConnected = this.stateManager.isConnected();
    const isReconnecting = this.reconnectionManager.reconnecting();

    if (this.stateManager.isConnected() || this.stateManager.isConnecting()) {
      this.stateManager.transition(ConnectionState.DISCONNECTED);
    }

    this.emit('disconnected', reason || `Connection closed (code: ${code})`);

    // Reject all pending requests
    this.rejectAllPendingRequests(new JmriClientError('CONNECTION_LOST', 'Connection closed while a request was waiting for JMRI'));

    // Attempt reconnection if not manual disconnect
    // Continue reconnecting if we were connected OR reconnection manager is already active
    if (!this.isManualDisconnect && (wasConnected || isReconnecting) && this.options.reconnection.enabled) {
      this.stateManager.forceState(ConnectionState.RECONNECTING);
      this.reconnectionManager.start(() => this.connect());
    }
  }

  /**
   * Handle heartbeat timeout
   */
  private handleHeartbeatTimeout(): void {
    // Connection appears dead, force reconnect
    if (this.ws) {
      this.ws.close();
    }
  }

  /**
   * Send ping message
   */
  private sendPing(): void {
    this.send({ type: 'ping' });
  }

  /**
   * Send goodbye message
   */
  private async sendGoodbye(): Promise<void> {
    const message: JmriMessage = { type: 'goodbye' };
    this.send(message);
    // Give it a moment to send
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  /**
   * Reject all pending requests
   */
  private rejectAllPendingRequests(error: Error): void {
    for (const pending of this.pendingRequests.values()) {
      clearTimeout(pending.timeout);
      pending.reject(error);
    }
    this.pendingRequests.clear();
  }

}
