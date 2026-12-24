# API Reference

## Client Configuration

```typescript
const client = new JmriClient({
  host: 'localhost',              // JMRI server hostname
  port: 12080,                    // WebSocket port (default JMRI port)
  protocol: 'ws',                 // 'ws' or 'wss' for secure
  autoConnect: true,              // Connect automatically on instantiation

  reconnection: {
    enabled: true,                // Auto-reconnect on disconnect
    maxAttempts: 0,              // 0 = infinite attempts
    initialDelay: 1000,          // Start with 1 second delay
    maxDelay: 30000,             // Cap at 30 seconds
    multiplier: 1.5,             // Exponential backoff multiplier
    jitter: true                 // Add ±25% jitter to delays
  },

  heartbeat: {
    enabled: true,               // Send ping/pong keepalive
    interval: 30000,             // Ping every 30 seconds
    timeout: 5000                // Expect pong within 5 seconds
  },

  strictVersion: false,          // true: disconnect from a JMRI older than the supported minimum
  notifications: true,           // register for JMRI's own messages; false: the `notification` event never fires
  requestTimeout: 10000          // Request timeout in milliseconds
});
```

## Events

Events are typed: `client.on('throttle:updated', (id, data) => …)` knows its argument types, and an unknown event name is a compile error. (`EventPayloads` lists them all.)

```typescript
// Connection events
client.on('connected', () => { });                  // socket is open
client.on('hello', (info: HelloServer) => { });     // JMRI's greeting, on every connect and reconnect
client.on('compatibility', (result: CompatibilityResult) => { });
client.on('ready', () => { });                      // hello passed the version check: safe to read state
client.on('disconnected', (reason: string) => { });
client.on('reconnecting', (attempt: number, delay: number) => { });
client.on('reconnected', () => { });
client.on('error', (error: Error) => { });

// Power events
client.on('power:changed', (state: PowerState, prefix?: string) => { });  // prefix: which connection changed

// Turnout events
client.on('turnout:changed', (name: string, state: TurnoutState) => { });

// Light events
client.on('light:changed', (name: string, state: LightState) => { });

// Sensor events
client.on('sensor:changed', (name: string, state: SensorState) => { });

// Route and memory events
client.on('route:changed', (name: string, state: RouteState) => { });
client.on('memory:changed', (name: string, value: MemoryValue) => { });

// Messages JMRI sends on its own (warnings, errors, notices). JMRI only sends these to connections
// that registered as a message client; the client does that after every greeting (the `notifications` option, on by default).
client.on('notification', (n: { message: string; type: 'error' | 'info' | 'success' | 'warning' }) => { });

// Throttle events
client.on('throttle:acquired', (throttleId: string) => { });
client.on('throttle:updated', (throttleId: string, data: Partial<ThrottleServer>) => { });  // JMRI's confirmation of a change
client.on('throttle:released', (throttleId: string) => { });
client.on('throttle:lost', (throttleId: string) => { });  // JMRI dropped it, or the connection ended

// Heartbeat events
client.on('heartbeat:sent', () => { });
client.on('heartbeat:timeout', () => { });
```

## Power Control

```typescript
// Get current power state
const state: PowerState = await client.getPower();

// Get power state for a specific hardware connection (see System Connections)
const state: PowerState = await client.getPower('L');  // LocoNet prefix

// PowerState enum values (from JMRI JSON protocol):
// PowerState.UNKNOWN = 0  (state cannot be determined)
// PowerState.ON = 2       (power is on)
// PowerState.OFF = 4      (power is off)

// Handle power state
switch (state) {
  case PowerState.ON:
    console.log('Power is ON');
    break;
  case PowerState.OFF:
    console.log('Power is OFF');
    break;
  case PowerState.UNKNOWN:
    console.log('Power state is UNKNOWN');
    break;
}

// Set power (JMRI's default connection, or a specific one).
// Resolves with the state JMRI settled on. Some command stations first answer UNKNOWN and announce
// the real state a moment later; the client waits up to 3 s for it (and resolves UNKNOWN if none comes).
// If JMRI closes the connection instead (it does this for a connection that cannot supply power,
// such as a LocoNet PR2/PR4 programmer), the promise rejects with a JmriClientError, code CONNECTION_LOST.
const confirmed: PowerState = await client.setPower(PowerState.ON);
await client.setPower(PowerState.ON, 'L');  // LocoNet only

// Convenience methods — all accept an optional prefix
await client.powerOn();         // Default connection
await client.powerOn('L');      // LocoNet only
await client.powerOff();        // Default connection
await client.powerOff('D');     // DCC++ only

// Listen for power changes (including UNKNOWN states); the prefix says which connection changed
client.on('power:changed', (state: PowerState, prefix?: string) => {
  if (state === PowerState.UNKNOWN) {
    console.log('Power state became unknown (connection issue?)');
  }
});
```

## Power Managers

JMRI has one power manager for each connection that supports power. List them, joined to their system connections:

```typescript
const managers = await client.listPowerManagers();
// [{ name: 'DCC-EX TCP', prefix: 'D', state: PowerState.OFF, default: true,
//    connectionType: 'jmri.jmrix.dccpp.network.ConnectionConfig' }]
```

JMRI also lists power managers for connections that cannot switch power, and nothing in its reply says so. `powerCapable` is `false` for connections known not to supply power (currently a LocoNet PR2 or PR4 programmer, or an LCC connection). It is `undefined` when unknown, never `true`, so treat only `=== false` as meaningful. `default: true` is the connection JMRI uses when you give no prefix.

## System Connections

Discover the hardware connections JMRI has configured and their short prefix strings. Use these prefixes to target power and throttle commands at a specific connection when multiple are active.

```typescript
// List all available system connections
const connections: SystemConnection[] = await client.getSystemConnections();
// [
//   { name: 'LocoNet', prefix: 'L', userName: 'LocoNet' },
//   { name: 'DCC++', prefix: 'D' }
// ]

// Use a prefix to target a specific connection
const [loconet] = connections.filter(c => c.name === 'LocoNet');
await client.powerOn(loconet.prefix);

// Acquire a throttle on a specific connection
const throttleId = await client.acquireThrottle({
  address: 3,
  prefix: loconet.prefix
});
```

## Roster Management

```typescript
// Get all roster entries
const roster: RosterEntry[] = await client.getRoster();

// Find by name or address (JMRI does the lookup; nothing is cached)
const entry = await client.getRosterEntryByName('Big Boy');
const entry = await client.getRosterEntryByAddress(3);

// URL of the entry's icon on JMRI's web server (undefined if it has none)
const url = client.getRosterIconUrl(entry, { maxHeight: 200 });

// Get all roster groups
const groups: RosterGroup[] = await client.getRosterGroups();
// [{ name: 'locos', length: 3 }, { name: 'trams', length: 2 }]

// Get roster entries for a specific group ('All Entries' is JMRI's group for everything)
const locos = await client.getRosterEntriesByGroup('locos');

// Roster entries are JMRI's own objects: address is a string, functionKeys is an array of
// { name: 'F0', label: 'Headlight', lockable: true, ... }, icon is a path or null.
```

## Turnout Control

```typescript
// Get current turnout state; JMRI then sends you its changes
const state: TurnoutState = await client.getTurnout('LT1');

// TurnoutState enum values (from JMRI JSON protocol):
// TurnoutState.UNKNOWN = 0       (state cannot be determined)
// TurnoutState.CLOSED = 2        (straight through / normal)
// TurnoutState.THROWN = 4        (diverging route)
// TurnoutState.INCONSISTENT = 8  (feedback disagrees, e.g. still moving)

// Set turnout state
await client.setTurnout('LT1', TurnoutState.THROWN);
await client.throwTurnout('LT1');  // Convenience method
await client.closeTurnout('LT1');  // Convenience method

// List all turnouts (does not subscribe; call getTurnout for the ones you want to watch)
const turnouts: TurnoutData[] = await client.listTurnouts();
for (const turnout of turnouts) {
  console.log(`${turnout.userName ?? turnout.name}: ${turnoutStateToString(turnout.state ?? TurnoutState.UNKNOWN)}`);
}

// Cached state (no network request)
const cachedState = client.getTurnoutState('LT1');
const allCached = client.getCachedTurnouts();

// Listen for turnout changes
client.on('turnout:changed', (name: string, state: TurnoutState) => {
  console.log(`Turnout ${name} is now ${turnoutStateToString(state)}`);
});
```

## Light Control

```typescript
// Get current light state; JMRI then sends you its changes
const state: LightState = await client.getLight('IL1');

// LightState enum values (from JMRI JSON protocol):
// LightState.UNKNOWN = 0  (state cannot be determined)
// LightState.ON = 2       (light is on)
// LightState.OFF = 4      (light is off)

// Set light state
await client.setLight('IL1', LightState.ON);
await client.turnOnLight('IL1');   // Convenience method
await client.turnOffLight('IL1');  // Convenience method

// List all lights (does not subscribe; call getLight for the ones you want to watch)
const lights: LightData[] = await client.listLights();
for (const light of lights) {
  console.log(`${light.userName}: ${light.state === LightState.ON ? 'ON' : 'OFF'}`);
}

// Cached state (no network request)
const cachedState = client.getLightState('IL1');
const allCached = client.getCachedLights();

// Listen for light changes
client.on('light:changed', (name: string, state: LightState) => {
  console.log(`Light ${name} changed to ${state === LightState.ON ? 'ON' : 'OFF'}`);
});
```

## Sensor Control

```typescript
// Get current sensor state; JMRI then sends you its changes
const state: SensorState = await client.getSensor('IS1');

// SensorState enum values (from JMRI JSON protocol):
// SensorState.UNKNOWN = 0       (state cannot be determined)
// SensorState.ACTIVE = 2        (sensor is active, e.g. block occupied)
// SensorState.INACTIVE = 4      (sensor is inactive)
// SensorState.INCONSISTENT = 8  (hardware reports conflicting state)

// Set sensor state (only ACTIVE and INACTIVE can be set; anything else throws)
await client.setSensor('IS1', SensorState.ACTIVE);
await client.setSensorActive('IS1');    // Convenience method
await client.setSensorInactive('IS1');  // Convenience method

// List all sensors (does not subscribe). To follow every sensor, use watchSensors() instead:
const watched = await client.watchSensors();   // list + subscribe; then 'sensor:changed' fires for each change

// Or just list them (does not subscribe; call getSensor for the ones you want to watch)
const sensors: SensorData[] = await client.listSensors();
for (const sensor of sensors) {
  console.log(`${sensor.userName ?? sensor.name}: ${sensorStateToString(sensor.state ?? SensorState.UNKNOWN)}`);
}

// Get cached state (no network request)
const cachedState = client.getSensorState('IS1');
const allCached = client.getCachedSensors();

// Listen for sensor changes
client.on('sensor:changed', (name: string, state: SensorState) => {
  console.log(`Sensor ${name} is now ${sensorStateToString(state)}`);
});
```

Setting is mostly useful for internal sensors (`IS...`); JMRI may refuse to set a hardware sensor. `SensorData.inverted` tells you whether JMRI has the sensor inverted; the reported state already accounts for it.

## Memories

A memory is a named value that JMRI scripts, LogixNG, Dispatcher and clients all share. It is the usual way for a client to talk to logic that runs inside JMRI: set a memory to start something, read another that reports progress.

```typescript
const memories = await client.watchMemories();        // list + subscribe to every memory
client.on('memory:changed', (name, value) => { });    // value: string | null (or an object for idTag, reporter, roster entry)

await client.setMemory('show-command', 'start');      // by system name or user name
await client.setMemory('show-command', null);         // clear
const state = await client.getMemory('show-state');   // also subscribes to it
```

Notes: values are text. JMRI's JSON cannot create or delete memories (405); create them in JMRI. JMRI keeps the fast clock in memories `IMCURRENTTIME` and `IMRATEFACTOR`.

## Routes

```typescript
await client.activateRoute('Main Loop');   // JMRI runs the route's actions
await client.toggleRoute('Main Loop');
const state: RouteState = await client.getRoute('Main Loop');
const routes = await client.watchRoutes();  // list + subscribe; 'route:changed'
```

JMRI's JSON cannot create or delete routes (405). Not tested against a live JMRI: the bench has no routes.

## How Turnouts, Lights, Sensors, Routes and Memories Behave

These work the same way (a memory's value is its text, in place of a state):

- **Watching changes:** `getTurnout`, `getLight`, `getSensor` and the `set...` methods tell JMRI to send you that object's changes. `list...` doesn't: JMRI re-sends a list only when objects are added or removed, never for state changes. To follow everything, call `watchTurnouts()`, `watchLights()` or `watchSensors()`. Each lists the objects and subscribes to all of them, and returns the list with current states. Call it again to pick up objects added later.
- **Reconnects:** after a reconnect, everything you've fetched or set is fetched again, so changes keep coming. Anything that changed while you were disconnected fires its change event. If JMRI says an object no longer exists, it's dropped and the client emits `error`.
- **Names:** you can pass a system name (`LT1`) or a user name (`Main Diverge`), but the cache and change events always use the system name JMRI replies with. So check `getTurnoutState('LT1')`, not `getTurnoutState('Main Diverge')`. JMRI itself recommends system names.
- **After a set:** the cache and change event use the state JMRI reports back, which may not be the one you asked for. For example, a turnout with feedback may report `INCONSISTENT` while it's still moving.
- **Errors:** if JMRI refuses a request (a name that doesn't exist, a hardware sensor it won't set), the promise rejects with JMRI's message, and the error's `code` holds JMRI's status code.

## Throttle Control

```typescript
// Acquire throttle
const throttleId = await client.acquireThrottle({ address: 3 });

// Acquire throttle on a specific hardware connection
const throttleId = await client.acquireThrottle({ address: 3, prefix: 'L' });

// Await each acquireThrottle() call before the next -- see docs/TROUBLESHOOTING.md

// Control speed (0.0 to 1.0)
await client.setThrottleSpeed(throttleId, 0.0);   // Stopped
await client.setThrottleSpeed(throttleId, 0.5);   // Half speed
await client.setThrottleSpeed(throttleId, 1.0);   // Full speed

// Control direction
await client.setThrottleDirection(throttleId, true);   // Forward
await client.setThrottleDirection(throttleId, false);  // Reverse

// Control functions (F0-F84; how many a locomotive has depends on its connection: F28 for most DCC, F68 for LocoNet and DCC-EX)
await client.setThrottleFunction(throttleId, 'F0', true);   // Headlight on
await client.setThrottleFunction(throttleId, 'F1', true);   // Bell on
await client.setThrottleFunction(throttleId, 'F2', true);   // Horn/whistle

// Idle (speed to 0, direction kept). JMRI's JSON throttle has no separate emergency stop.
await client.idleThrottle(throttleId);

// Throttle state comes from JMRI: it starts from JMRI's reply to the acquire, and changes
// only when JMRI confirms them. A command's effect shows in throttle:updated, not before.
// (JMRI normalises speed to the decoder's steps: 0.05 comes back as 0.047619052.)
const state = client.getThrottleState(throttleId);
console.log(state.speed, state.forward, state.functions);

// Find the throttle you hold for an address
const held = client.getThrottleByAddress(3);          // or (3, 'L') to pick a connection

// Acquiring an address you already hold returns the same throttle id

// Release throttle
await client.releaseThrottle(throttleId);

// Release after slowing a moving locomotive to a stop over 2 seconds
await client.releaseThrottle(throttleId, { brakeMs: 2000 });

// Release all throttles (one at a time), optionally braking each
await client.releaseAllThrottles({ brakeMs: 2000 });
```

JMRI releases a client's throttles when its connection ends. After a disconnect the client forgets them and emits `throttle:lost` for each, so you acquire again after reconnecting. Throttle commands while disconnected throw `JmriClientError` (code `NOT_CONNECTED`); nothing is queued.

## Connection Management

```typescript
// Connect manually (if autoConnect: false)
await client.connect();

// Disconnect gracefully
await client.disconnect();

// Check connection state
if (client.isConnected()) {
  // Do something
}

// Get detailed state
const state = client.getConnectionState();
// ConnectionState.CONNECTED, DISCONNECTED, CONNECTING, or RECONNECTING
```

## Server Info and Compatibility

```typescript
client.on('ready', () => {
  const info = client.getServerInfo();         // JMRI's hello: JMRI, json, railroad, node, activeProfile
  const compat = client.getCompatibility();    // { status, serverVersion, minimum, testedAgainst, message }
  console.log(info?.railroad, compat?.status);
});
```

`status` is `supported`, `newer-than-tested` (works, but newer than the schemas this release was built from), `below-minimum`, or `unknown` (JMRI's version string couldn't be read). By default an unsupported server only produces a `compatibility` event; set `strictVersion: true` to emit an error and disconnect instead. With `strictVersion`, `connect()` waits for JMRI's greeting and rejects with `JmriCompatibilityError`, so a caller cannot miss it. Custom builds such as `5.15.7plus+...` are judged by their leading version.

`MINIMUM_JMRI_VERSION`, `TESTED_JMRI_VERSION`, `SCHEMA_SOURCE` and `checkCompatibility()` are exported for your own checks.

## Errors

- `JmriError`: JMRI refused a request. Has `code` (JMRI's status, e.g. 404), and for a delete conflict `conflict` and `forceDelete`.
- `JmriClientError`: the client refused before sending. `code` is `NOT_CONNECTED`, `THROTTLE_NOT_FOUND`, `INVALID_SPEED` or `INVALID_FUNCTION_KEY`.
- `JmriCompatibilityError`: emitted with `strictVersion` when JMRI is too old.

## Typed Requests

Requests and replies are typed from JMRI's JSON schemas. The facade covers what most programs need. To use another object type from the schemas, subclass `JmriClient` (see the README) and call `this.wsClient.request()`, `requestList()` or, for types the schemas don't cover, `requestRaw()`. `request()` checks the message and its reply against the schema for its `type`.

The schema types are exported:

```typescript
import type { ServerMessageData, ClientMessageData, TypedReply } from 'jmri-client';

type Turnout = ServerMessageData['turnout'];   // what JMRI sends
type SetTurnout = ClientMessageData['turnout']; // what you may send
```

## Utility Functions

```typescript
import { powerStateToString, turnoutStateToString, lightStateToString, sensorStateToString, isThrottleFunctionKey, isValidSpeed } from 'jmri-client';

// Convert PowerState enum to readable string
const stateStr = powerStateToString(PowerState.ON);  // 'ON'
const stateStr2 = powerStateToString(PowerState.UNKNOWN);  // 'UNKNOWN'

// Convert LightState enum to readable string
const lightStr = lightStateToString(LightState.ON);  // 'ON'

// Convert SensorState enum to readable string
const sensorStr = sensorStateToString(SensorState.ACTIVE);  // 'ACTIVE'

// Validate throttle function key
isThrottleFunctionKey('F0');  // true
isThrottleFunctionKey('F99');  // false

// Validate speed value (0.0 to 1.0)
isValidSpeed(0.5);  // true
isValidSpeed(1.5);  // false
```

## TypeScript Types

All types are exported from the main package:

```typescript
import {
  JmriClient,
  JmriClientOptions,
  PowerState,
  LightState,
  LightData,
  SensorState,
  SettableSensorState,
  SensorData,
  RosterEntry,
  RosterGroup,
  SystemConnection,
  FunctionKey,
  TurnoutState,
  TurnoutData,
  ThrottleState,
  ThrottleFunctionKey,
  ConnectionState,
  JmriError,
  JmriClientError
} from 'jmri-client';
```
