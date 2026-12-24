/**
 * Main JMRI client class
 */

import { EventEmitter } from 'eventemitter3';
import { WebSocketClient } from './core/websocket-client.js';
import { PowerManager, PowerManagerInfo } from './managers/power-manager.js';
import { RosterManager } from './managers/roster-manager.js';
import { ThrottleManager, ReleaseOptions } from './managers/throttle-manager.js';
import { TurnoutManager } from './managers/turnout-manager.js';
import { LightManager } from './managers/light-manager.js';
import { SensorManager } from './managers/sensor-manager.js';
import { RouteManager } from './managers/route-manager.js';
import { MemoryManager } from './managers/memory-manager.js';
import { SystemConnectionsManager } from './managers/system-connections-manager.js';
import { JmriClientOptions, PartialClientOptions, mergeOptions } from './types/client-options.js';
import { PowerState, RouteState, RouteData, MemoryValue, MemoryData, RosterEntry, RosterGroup, TurnoutState, TurnoutData, LightState, LightData, SensorState, SettableSensorState, SensorData, SystemConnection } from './types/jmri-messages.js';
import { ConnectionState, EventArgs } from './types/events.js';
import type { HelloServer } from './generated/util/hello-server.js';
import { checkCompatibility, CompatibilityResult, JmriCompatibilityError } from './core/compatibility.js';
import { ThrottleAcquireOptions, ThrottleFunctionKey, ThrottleState } from './types/throttle.js';

/**
 * JMRI WebSocket Client
 * Provides event-driven interface to JMRI with throttle control
 */
export class JmriClient extends EventEmitter<EventArgs> {
  private options: JmriClientOptions;
  protected wsClient: WebSocketClient;
  private powerManager: PowerManager;
  private rosterManager: RosterManager;
  private throttleManager: ThrottleManager;
  private turnoutManager: TurnoutManager;
  private lightManager: LightManager;
  private routeManager: RouteManager;
  private memoryManager: MemoryManager;
  private sensorManager: SensorManager;
  private systemConnectionsManager: SystemConnectionsManager;
  private serverInfo: HelloServer | undefined;
  private compatibility: CompatibilityResult | undefined;

  /**
   * Create a new JMRI client
   *
   * @param options - Client configuration options
   *
   * @example
   * ```typescript
   * const client = new JmriClient({
   *   host: 'jmri.local',
   *   port: 12080
   * });
   *
   * client.on('connected', () => console.log('Connected!'));
   * client.on('power:changed', (state) => console.log('Power:', state));
   * ```
   */
  constructor(options?: PartialClientOptions) {
    super();

    // Merge options with defaults
    this.options = mergeOptions(options);

    // Create WebSocket client
    this.wsClient = new WebSocketClient(this.options);

    // Create managers
    this.powerManager = new PowerManager(this.wsClient);
    this.rosterManager = new RosterManager(this.wsClient);
    this.throttleManager = new ThrottleManager(this.wsClient);
    this.turnoutManager = new TurnoutManager(this.wsClient);
    this.lightManager = new LightManager(this.wsClient);
    this.routeManager = new RouteManager(this.wsClient);
    this.memoryManager = new MemoryManager(this.wsClient);
    this.sensorManager = new SensorManager(this.wsClient);
    this.systemConnectionsManager = new SystemConnectionsManager(this.wsClient);

    // Forward events from WebSocket client
    this.wsClient.on('connected', () => this.emit('connected'));
    this.wsClient.on('disconnected', (reason: string) => this.emit('disconnected', reason));
    this.wsClient.on('reconnecting', (attempt: number, delay: number) =>
      this.emit('reconnecting', attempt, delay)
    );
    this.wsClient.on('reconnected', () => this.emit('reconnected'));
    this.wsClient.on('debug', (message: string) => this.emit('debug', message));
    this.wsClient.on('reconnectionFailed', (attempts: number) =>
      this.emit('reconnectionFailed', attempts)
    );
    this.wsClient.on('connectionStateChanged', (state: ConnectionState) =>
      this.emit('connectionStateChanged', state)
    );
    this.wsClient.on('error', (error: Error) => this.emit('error', error));
    this.wsClient.on('heartbeat:sent', () => this.emit('heartbeat:sent'));
    this.wsClient.on('heartbeat:timeout', () => this.emit('heartbeat:timeout'));
    this.wsClient.on('hello', (data: HelloServer) => this.handleHello(data));

    // Forward events from managers
    this.powerManager.on('power:changed', (state: PowerState, prefix?: string) =>
      this.emit('power:changed', state, prefix)
    );
    this.turnoutManager.on('turnout:changed', (name: string, state: TurnoutState) =>
      this.emit('turnout:changed', name, state)
    );
    this.lightManager.on('light:changed', (name: string, state: LightState) =>
      this.emit('light:changed', name, state)
    );
    this.sensorManager.on('sensor:changed', (name: string, state: SensorState) =>
      this.emit('sensor:changed', name, state)
    );
    this.routeManager.on('route:changed', (name: string, state: RouteState) =>
      this.emit('route:changed', name, state)
    );
    this.memoryManager.on('memory:changed', (name: string, value: MemoryValue) =>
      this.emit('memory:changed', name, value)
    );
    this.wsClient.on('update', (message: any) => {
      if (message.type === 'message' && message.data) {
        this.emit('notification', message.data);
      }
    });
    for (const manager of [this.powerManager, this.throttleManager, this.lightManager, this.turnoutManager, this.sensorManager, this.routeManager, this.memoryManager]) {
      manager.on('error', (error: Error) => this.emit('error', error));
    }
    this.throttleManager.on('throttle:acquired', (id: string) =>
      this.emit('throttle:acquired', id)
    );
    this.throttleManager.on('throttle:updated', (id: string, data: any) =>
      this.emit('throttle:updated', id, data)
    );
    this.throttleManager.on('throttle:released', (id: string) =>
      this.emit('throttle:released', id)
    );
    this.throttleManager.on('throttle:lost', (id: string) =>
      this.emit('throttle:lost', id)
    );

    // Auto-connect if enabled
    if (this.options.autoConnect) {
      this.connect().catch((error) => {
        // A version rejection was already announced by handleHello
        if (!(error instanceof JmriCompatibilityError)) this.emit('error', error);
      });
    }
  }

  /** Remember the greeting, judge the server's version, and tell listeners (on every connect and reconnect) */
  private handleHello(data: HelloServer): void {
    this.serverInfo = data;
    this.emit('hello', data);

    this.compatibility = checkCompatibility(data);
    this.emit('compatibility', this.compatibility);

    if (this.options.strictVersion && this.compatibility.status === 'below-minimum') {
      this.emit('error', new JmriCompatibilityError(this.compatibility));
      this.wsClient.disconnect().catch((error: Error) => this.emit('error', error));
      return;
    }

    if (this.options.notifications) this.registerForNotifications();
    this.emit('ready');
  }

  /**
   * JMRI only sends its own messages to connections that registered as a message client.
   * Registration lasts for the life of the socket, so this runs on every (re)connect.
   */
  private registerForNotifications(): void {
    this.wsClient.request({ type: 'client', method: 'get' }).catch((error: Error) => {
      this.emit('debug', `Could not register for notifications: ${error.message}`);
    });
  }

  /**
   * What JMRI said about itself in its last `hello`: version, JSON protocol version,
   * railroad name, node and active profile. Undefined until the first connect.
   */
  getServerInfo(): HelloServer | undefined {
    return this.serverInfo;
  }

  /**
   * How the connected JMRI's version compares with what this client supports.
   * Undefined until the first connect.
   */
  getCompatibility(): CompatibilityResult | undefined {
    return this.compatibility;
  }

  /**
   * Connect to JMRI server.
   *
   * With `strictVersion` on, this waits for JMRI's greeting and rejects with a
   * `JmriCompatibilityError` (and disconnects) if JMRI is older than the minimum.
   */
  async connect(): Promise<void> {
    if (!this.options.strictVersion) {
      return this.wsClient.connect();
    }

    // Listen before connecting: the greeting can arrive as soon as the socket opens
    const verdict = new Promise<void>((resolve, reject) => {
      const done = () => {
        this.off('ready', onReady);
        this.off('compatibility', onCompatibility);
        this.off('disconnected', onDisconnected);
      };
      const onReady = () => { done(); resolve(); };
      const onCompatibility = (result: CompatibilityResult) => {
        if (result.status === 'below-minimum') { done(); reject(new JmriCompatibilityError(result)); }
      };
      const onDisconnected = () => { done(); reject(new Error('Connection closed before JMRI sent its version')); };
      this.on('ready', onReady);
      this.on('compatibility', onCompatibility);
      this.on('disconnected', onDisconnected);
    });
    verdict.catch(() => undefined); // a failed connect rejects below; don't leave this one unhandled

    await this.wsClient.connect();
    return verdict;
  }

  /**
   * Disconnect from JMRI server
   * Releases all throttles and closes connection
   */
  async disconnect(): Promise<void> {
    // Release all throttles first
    await this.throttleManager.releaseAllThrottles();

    // Disconnect WebSocket
    return this.wsClient.disconnect();
  }

  /**
   * Get current connection state
   */
  getConnectionState(): ConnectionState {
    return this.wsClient.getState();
  }

  /**
   * Check if connected to JMRI
   */
  isConnected(): boolean {
    return this.wsClient.isConnected();
  }

  // ============================================================================
  // Power Control
  // ============================================================================

  /**
   * Get current track power state
   * @param prefix - Optional JMRI connection prefix to target a specific hardware connection
   */
  async getPower(prefix?: string): Promise<PowerState> {
    return this.powerManager.getPower(prefix);
  }

  /**
   * Set track power state
   * @param state - The desired power state
   * @param prefix - Optional JMRI connection prefix to target a specific hardware connection
   * @returns The state JMRI settled on. If JMRI first reports UNKNOWN while the command station
   *   is working, waits up to 3 s for the real state, and resolves UNKNOWN only if none arrives.
   */
  async setPower(state: PowerState, prefix?: string): Promise<PowerState> {
    return this.powerManager.setPower(state, prefix);
  }

  /**
   * List JMRI's power managers, joined to their system connections (name, prefix, state,
   * default, connectionType). `powerCapable` is `false` for a connection known not to supply
   * track power (a programmer-only LocoNet PR2/PR4); `undefined` means unknown, never "yes".
   */
  async listPowerManagers(): Promise<PowerManagerInfo[]> {
    return this.powerManager.listPowerManagers();
  }

  /**
   * Turn track power on
   * @param prefix - Optional JMRI connection prefix to target a specific hardware connection
   */
  async powerOn(prefix?: string): Promise<PowerState> {
    return this.powerManager.powerOn(prefix);
  }

  /**
   * Turn track power off
   * @param prefix - Optional JMRI connection prefix to target a specific hardware connection
   */
  async powerOff(prefix?: string): Promise<PowerState> {
    return this.powerManager.powerOff(prefix);
  }

  // ============================================================================
  // System Connections
  // ============================================================================

  /**
   * List all available JMRI system connections and their prefixes.
   * Use the returned prefix values with power and throttle commands to
   * target a specific hardware connection when multiple are configured.
   *
   * @example
   * ```typescript
   * const connections = await client.getSystemConnections();
   * // [{ name: 'LocoNet', prefix: 'L' }, { name: 'DCC++', prefix: 'D' }]
   * await client.powerOn('L'); // power on via LocoNet only
   * ```
   */
  async getSystemConnections(): Promise<SystemConnection[]> {
    return this.systemConnectionsManager.getSystemConnections();
  }

  // ============================================================================
  // Roster Management
  // ============================================================================

  /**
   * Get all roster entries
   */
  async getRoster(): Promise<RosterEntry[]> {
    return this.rosterManager.getRoster();
  }

  /**
   * URL of a roster entry's icon on the JMRI web server, or undefined when the entry has no icon
   * (JMRI answers 404 for those).
   * @param entry - A roster entry
   * @param options - `maxHeight` asks JMRI to scale the icon down to that many pixels
   */
  getRosterIconUrl(entry: Pick<RosterEntry, 'icon'>, options: { maxHeight?: number } = {}): string | undefined {
    if (!entry.icon) {
      return undefined;
    }
    const base = `${this.options.protocol === 'wss' ? 'https' : 'http'}://${this.options.host}:${this.options.port}`;
    const query = options.maxHeight !== undefined ? `${entry.icon.includes('?') ? '&' : '?'}maxHeight=${options.maxHeight}` : '';
    return `${base}${entry.icon}${query}`;
  }

  /**
   * Get roster entry by name
   */
  async getRosterEntryByName(name: string): Promise<RosterEntry | undefined> {
    return this.rosterManager.getRosterEntryByName(name);
  }

  /**
   * Get roster entry by address
   */
  async getRosterEntryByAddress(address: string | number): Promise<RosterEntry | undefined> {
    return this.rosterManager.getRosterEntryByAddress(address);
  }

  /**
   * Get all roster groups
   */
  async getRosterGroups(): Promise<RosterGroup[]> {
    return this.rosterManager.getRosterGroups();
  }

  /**
   * Get roster entries belonging to a specific group
   */
  async getRosterEntriesByGroup(group: string): Promise<RosterEntry[]> {
    return this.rosterManager.getRosterEntriesByGroup(group);
  }

  // ============================================================================
  // Turnout Control
  // ============================================================================

  /**
   * Get the current state of a turnout
   */
  async getTurnout(name: string): Promise<TurnoutState> {
    return this.turnoutManager.getTurnout(name);
  }

  /**
   * Set a turnout to the given state
   */
  async setTurnout(name: string, state: TurnoutState): Promise<void> {
    return this.turnoutManager.setTurnout(name, state);
  }

  /**
   * Throw a turnout (diverging route)
   */
  async throwTurnout(name: string): Promise<void> {
    return this.turnoutManager.throwTurnout(name);
  }

  /**
   * Close a turnout (straight through / normal)
   */
  async closeTurnout(name: string): Promise<void> {
    return this.turnoutManager.closeTurnout(name);
  }

  /**
   * List all turnouts known to JMRI
   */
  async listTurnouts(): Promise<TurnoutData[]> {
    return this.turnoutManager.listTurnouts();
  }

  /**
   * List all turnouts and watch them all: JMRI sends each one's changes (`turnout:changed`),
   * including changes made by other programs and by hardware. `listTurnouts` alone does not
   * subscribe. Call again to pick up turnouts added later.
   */
  async watchTurnouts(): Promise<TurnoutData[]> {
    return this.turnoutManager.watchTurnouts();
  }

  /**
   * Get cached turnout state without a network request
   */
  getTurnoutState(name: string): TurnoutState | undefined {
    return this.turnoutManager.getTurnoutState(name);
  }

  /**
   * Get all cached turnout states
   */
  getCachedTurnouts(): Map<string, TurnoutState> {
    return this.turnoutManager.getCachedTurnouts();
  }

  // ============================================================================
  // Light Control
  // ============================================================================

  /**
   * Get the current state of a light
   */
  async getLight(name: string): Promise<LightState> {
    return this.lightManager.getLight(name);
  }

  /**
   * Set a light to the given state
   */
  async setLight(name: string, state: LightState): Promise<void> {
    return this.lightManager.setLight(name, state);
  }

  /**
   * Turn a light on
   */
  async turnOnLight(name: string): Promise<void> {
    return this.lightManager.turnOnLight(name);
  }

  /**
   * Turn a light off
   */
  async turnOffLight(name: string): Promise<void> {
    return this.lightManager.turnOffLight(name);
  }

  /**
   * List all lights known to JMRI
   */
  async listLights(): Promise<LightData[]> {
    return this.lightManager.listLights();
  }

  /**
   * List all lights and watch them all: JMRI sends each one's changes (`light:changed`),
   * including changes made by other programs and by hardware. `listLights` alone does not
   * subscribe. Call again to pick up lights added later.
   */
  async watchLights(): Promise<LightData[]> {
    return this.lightManager.watchLights();
  }

  /**
   * Get cached light state without a network request
   */
  getLightState(name: string): LightState | undefined {
    return this.lightManager.getLightState(name);
  }

  /**
   * Get all cached light states
   */
  getCachedLights(): Map<string, LightState> {
    return this.lightManager.getCachedLights();
  }

  // ============================================================================
  // Sensor Control
  // ============================================================================

  /** Get a sensor's current state; JMRI then pushes its changes */
  async getSensor(name: string): Promise<SensorState> {
    return this.sensorManager.getSensor(name);
  }

  /** Set a sensor to ACTIVE or INACTIVE */
  async setSensor(name: string, state: SettableSensorState): Promise<void> {
    return this.sensorManager.setSensor(name, state);
  }

  /** Set a sensor to ACTIVE */
  async setSensorActive(name: string): Promise<void> {
    return this.sensorManager.setSensorActive(name);
  }

  /** Set a sensor to INACTIVE */
  async setSensorInactive(name: string): Promise<void> {
    return this.sensorManager.setSensorInactive(name);
  }

  /** List all sensors known to JMRI */
  async listSensors(): Promise<SensorData[]> {
    return this.sensorManager.listSensors();
  }

  /**
   * List all sensors and watch them all: JMRI sends each one's changes (`sensor:changed`),
   * including changes made by other programs and by hardware. `listSensors` alone does not
   * subscribe. Call again to pick up sensors added later.
   */
  async watchSensors(): Promise<SensorData[]> {
    return this.sensorManager.watchSensors();
  }

  /** Get cached sensor state without a network request */
  getSensorState(name: string): SensorState | undefined {
    return this.sensorManager.getSensorState(name);
  }

  /** Get all cached sensor states */
  getCachedSensors(): Map<string, SensorState> {
    return this.sensorManager.getCachedSensors();
  }

  // ============================================================================
  // Routes
  // ============================================================================

  /** Get a route's state by system or user name; JMRI then sends you its changes */
  async getRoute(name: string): Promise<RouteState> {
    return this.routeManager.getRoute(name);
  }

  /** Set a route, so that JMRI runs its actions */
  async activateRoute(name: string): Promise<void> {
    return this.routeManager.activateRoute(name);
  }

  /** Toggle a route */
  async toggleRoute(name: string): Promise<void> {
    return this.routeManager.toggleRoute(name);
  }

  /** List all routes (does not subscribe) */
  async listRoutes(): Promise<RouteData[]> {
    return this.routeManager.listRoutes();
  }

  /** List all routes and watch them all (`route:changed`). Call again to pick up routes added later. */
  async watchRoutes(): Promise<RouteData[]> {
    return this.routeManager.watchRoutes();
  }

  /** Get cached route state without a network request */
  getRouteState(name: string): RouteState | undefined {
    return this.routeManager.getRouteState(name);
  }

  /** Get all cached route states */
  getCachedRoutes(): Map<string, RouteState> {
    return this.routeManager.getCachedRoutes();
  }

  // ============================================================================
  // Memories
  // ============================================================================

  /**
   * Get a memory's value by system or user name; JMRI then sends you its changes.
   * Memories are how scripts, LogixNG and clients share values, such as "start" and "progress".
   */
  async getMemory(name: string): Promise<MemoryValue> {
    return this.memoryManager.getMemory(name);
  }

  /** Set a memory's value (text), or clear it with null */
  async setMemory(name: string, value: string | null): Promise<void> {
    return this.memoryManager.setMemory(name, value);
  }

  /** List all memories (does not subscribe) */
  async listMemories(): Promise<MemoryData[]> {
    return this.memoryManager.listMemories();
  }

  /** List all memories and watch them all (`memory:changed`). Call again to pick up memories added later. */
  async watchMemories(): Promise<MemoryData[]> {
    return this.memoryManager.watchMemories();
  }

  /** Get a cached memory value without a network request */
  getMemoryValue(name: string): MemoryValue | undefined {
    return this.memoryManager.getMemoryValue(name);
  }

  /** Get all cached memory values */
  getCachedMemories(): Map<string, MemoryValue> {
    return this.memoryManager.getCachedMemories();
  }

  // ============================================================================
  // Throttle Control
  // ============================================================================

  /**
   * Acquire a throttle for a locomotive
   *
   * @param options - Throttle acquisition options
   * @returns Throttle ID for use in other throttle methods
   *
   * @example
   * ```typescript
   * const throttleId = await client.acquireThrottle({ address: 3 });
   * await client.setThrottleSpeed(throttleId, 0.5); // Half speed
   * ```
   */
  async acquireThrottle(options: ThrottleAcquireOptions): Promise<string> {
    return this.throttleManager.acquireThrottle(options);
  }

  /**
   * Release a throttle
   * @param options - `brakeMs` slows a moving locomotive to a stop over that time before releasing
   */
  async releaseThrottle(throttleId: string, options?: ReleaseOptions): Promise<void> {
    return this.throttleManager.releaseThrottle(throttleId, options);
  }

  /**
   * Set throttle speed (0.0 to 1.0)
   *
   * @param throttleId - Throttle ID from acquireThrottle
   * @param speed - Speed value between 0.0 (stopped) and 1.0 (full speed)
   */
  async setThrottleSpeed(throttleId: string, speed: number): Promise<void> {
    return this.throttleManager.setSpeed(throttleId, speed);
  }

  /**
   * Set throttle direction
   *
   * @param throttleId - Throttle ID from acquireThrottle
   * @param forward - True for forward, false for reverse
   */
  async setThrottleDirection(throttleId: string, forward: boolean): Promise<void> {
    return this.throttleManager.setDirection(throttleId, forward);
  }

  /**
   * Set throttle function (F0-F84; how many a locomotive has depends on its connection)
   *
   * @param throttleId - Throttle ID from acquireThrottle
   * @param functionKey - Function key, 'F0' to 'F84'
   * @param value - True to activate, false to deactivate
   *
   * @example
   * ```typescript
   * await client.setThrottleFunction(throttleId, 'F0', true);  // Headlight on
   * await client.setThrottleFunction(throttleId, 'F2', true);  // Horn
   * ```
   */
  async setThrottleFunction(
    throttleId: string,
    functionKey: ThrottleFunctionKey,
    value: boolean
  ): Promise<void> {
    return this.throttleManager.setFunction(throttleId, functionKey, value);
  }

  /**
   * Set throttle to idle (speed to 0, maintain direction)
   */
  async idleThrottle(throttleId: string): Promise<void> {
    return this.throttleManager.idle(throttleId);
  }

  /**
   * Get throttle state
   */
  getThrottleState(throttleId: string): ThrottleState | undefined {
    return this.throttleManager.getThrottleState(throttleId);
  }

  /**
   * Find the throttle this client holds for a locomotive address
   * @param address - DCC address
   * @param prefix - Connection prefix, when the address is used on several connections
   */
  getThrottleByAddress(address: number, prefix?: string): ThrottleState | undefined {
    return this.throttleManager.getThrottleByAddress(address, prefix);
  }

  /**
   * Get all throttle IDs
   */
  getThrottleIds(): string[] {
    return this.throttleManager.getThrottleIds();
  }

  /**
   * Get all throttle states
   */
  getAllThrottles(): ThrottleState[] {
    return this.throttleManager.getAllThrottles();
  }

  /**
   * Release all throttles
   * @param options - `brakeMs` slows each moving locomotive to a stop before releasing it
   */
  async releaseAllThrottles(options?: ReleaseOptions): Promise<void> {
    return this.throttleManager.releaseAllThrottles(options);
  }
}
