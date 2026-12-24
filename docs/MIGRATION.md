# Migration Guide

## v5.x to v6.0

Version 6 is built on JMRI's JSON schemas. It needs **JMRI 5.19 or later** (see the compatibility table in the README), and several things changed shape. Everything below is a breaking change.

### Requirements

- JMRI 5.19+. The client reads JMRI's version from its greeting and emits `compatibility`; with `strictVersion: true` it disconnects from older versions, and `connect()` rejects with a `JmriCompatibilityError`.

### Roster

- `getRoster()`, `getRosterEntryByName()`, `getRosterEntryByAddress()` and `getRosterEntriesByGroup()` return the entries themselves (`RosterEntry`). v5 returned `{ type, data, id }` wrappers: replace `entry.data.name` with `entry.name`.
- Roster entries are JMRI's objects: `address` is a string, `functionKeys` an array of `{ name, label, lockable, ... }`, `icon` a path or `null`.
- `getRosterEntriesByGroup()` now actually filters. (JMRI's roster `list` ignores its filters; the client asks with `get`, which JMRI honours.)
- Removed: `searchRoster()`, `getCachedRoster()`, `clearCache()`. The roster is no longer cached, and lookups by name or address are done by JMRI.
- New: `getRosterIconUrl(entry, { maxHeight })`.

### System connections

- `SystemConnectionData` is now `SystemConnection`; `name` and `prefix` can be `null`.

### Throttles

- State follows JMRI. The throttle is created from JMRI's reply to the acquire (speed, direction, functions), and `setThrottleSpeed`, `setThrottleDirection` and `setThrottleFunction` no longer change state or emit `throttle:updated` themselves: the event arrives when JMRI confirms. The payload is JMRI's message (`Partial<ThrottleServer>`, so it also carries `name` and `throttle`), and speeds are JMRI's normalised values.
- Function keys are `F0` to `F84`.
- Acquiring an address you already hold returns the existing throttle. New: `getThrottleByAddress(address, prefix?)`.
- After a disconnect the client drops its throttles and emits `throttle:lost` for each. JMRI has released them, so acquire again after reconnecting.
- `releaseThrottle(id, { brakeMs })` and `releaseAllThrottles({ brakeMs })` can slow the locomotive to a stop first.
- Removed `emergencyStop()`: it was the same as `idleThrottle()` (speed 0), and JMRI's JSON throttle has no separate emergency stop.
- Unknown-throttle, bad-speed and bad-function-key errors are `JmriClientError` (with a `code`) instead of plain `Error`.

### Power

- `setPower()`, `powerOn()` and `powerOff()` resolve with the state JMRI reports (a command station may say `UNKNOWN` until it confirms) instead of `void`.
- `power:changed` is `(state, prefix?)`. State is kept for each connection.

### Connection

- Nothing is queued while disconnected. Sending when not connected throws `JmriClientError` (`NOT_CONNECTED`); requests reject. The `messageQueueSize` option is gone.
- New events: `hello`, `compatibility`, `ready`. Do your initial reads in `ready` (it fires after every connect and reconnect), not `connected`.
- New: `getServerInfo()`, `getCompatibility()`, the `strictVersion` option.

### New in v6

- `watchSensors()`, `watchTurnouts()`, `watchLights()`: list and subscribe to every object. `list...` never subscribed, so a client that only listed saw no changes made by anything else.
- Routes (`getRoute`, `activateRoute`, `toggleRoute`, `listRoutes`, `watchRoutes`, `route:changed`) and memories (`getMemory`, `setMemory`, `listMemories`, `watchMemories`, `memory:changed`).
- `notification` event for messages JMRI sends on its own. JMRI only delivers them to connections that registered as a message client, so the client registers after every greeting; the `notifications` option (default `true`) turns that off. (6.0.0 never registered, so the event could not fire there; fixed in 6.0.1.)
- Typed events: `client.on(...)` checks the event name and its arguments.

### Errors and types

- A request JMRI refuses rejects with `JmriError` (`code`, and for delete conflicts `conflict` and `forceDelete`).
- Removed the hand-written `ThrottleMessage`, `RosterMessage`, `TurnoutMessage`, `LightMessage`, `SensorMessage`, `PowerMessage`, `AnyJmriMessage`, `HelloMessage` and the other wire interfaces. Use `ServerMessageData`, `ClientMessageData` and the `RosterEntry`, `TurnoutData`, `LightData`, `SensorData`, `SystemConnection` aliases.
- `WebSocketClient` is no longer exported. Subclasses of `JmriClient` use `this.wsClient`: `request()` is typed from the schemas (and no longer accepts untyped messages), `requestList()` unwraps lists, and `requestRaw()` is the untyped escape hatch.
- `LightState.INCONSISTENT` (8) was added to match JMRI.

### Mock mode

- Mock mode now replaces only the network socket, so it runs through the same code as a real connection. A mock client must `connect()` before it answers requests, `disconnected` fires on disconnect, and throttle commands are confirmed like JMRI does.
- `mockData` changed: its `list` arrays hold the payloads themselves, replies use JMRI's wire formats (`{ type: 'list' }`), and an unknown turnout or light is a 404 `JmriError`.

---

## v4.x to v5.0

### Breaking Changes

#### Node.js version requirement

**v4.x:** Node.js 18+
**v5.0:** Node.js 22+

Node 18 reached end-of-life in April 2025 and Node 20 in April 2026. v5.0 requires Node 22 (Active LTS, EOL April 2027) or later.

```bash
node --version  # Should be >= 22.0.0
```

#### No API changes

There are no API-level breaking changes between v4.x and v5.0. All existing code targeting v4.x will work without modification.

### What's new in v5.0

- Node.js 22+ required (drops EOL Node 18 and 20)
- Built with TypeScript 6
- esbuild-based build pipeline — faster, smaller outputs, no more dual `tsc` compilation

---

## v2.x to v3.x

## Overview

Version 3.0 is a complete rewrite switching from HTTP/axios to WebSocket-based communication. This enables real-time updates and full throttle control.

## Breaking Changes

### 1. Constructor API

**v2.x:**
```javascript
const client = new JmriClient('http', 'jmri.local', 12080);
```

**v3.x:**
```typescript
const client = new JmriClient({
  host: 'jmri.local',
  port: 12080
});
```

**Changes:**
- Constructor now takes an options object
- No `protocol` parameter (always uses WebSocket)
- Added `autoConnect` option (default: true)
- Added reconnection and heartbeat configuration

### 2. Return Values

**v2.x:**
```javascript
const response = await client.getPower();
console.log(response.data);  // axios response object
```

**v3.x:**
```typescript
const powerState = await client.getPower();
console.log(powerState);  // Direct value (PowerState enum)
```

**Changes:**
- Methods return data directly instead of axios response objects
- No more `.data` property on responses
- Power state is now a `PowerState` enum (UNKNOWN=0, ON=2, OFF=4)

### 3. Power Control

**v2.x:**
```javascript
await client.setPower(true);   // boolean
await client.setPower(false);
```

**v3.x:**
```typescript
await client.setPower(PowerState.ON);   // enum
await client.setPower(PowerState.OFF);

// Or use convenience methods:
await client.powerOn();
await client.powerOff();
```

### 4. Event-Driven Architecture (NEW)

v3.x introduces an event-driven pattern for real-time updates:

```typescript
client.on('connected', () => console.log('Connected!'));
client.on('disconnected', (reason) => console.log('Disconnected:', reason));
client.on('power:changed', (state) => console.log('Power:', state));
client.on('throttle:updated', (id, data) => console.log('Throttle:', id));
```

### 5. Throttle Control (NEW)

v2.x had commented-out throttle methods. v3.x has full throttle support:

```typescript
// Acquire throttle
const throttleId = await client.acquireThrottle({ address: 3 });

// Control speed (0.0 to 1.0)
await client.setThrottleSpeed(throttleId, 0.5);

// Control direction
await client.setThrottleDirection(throttleId, true);  // forward

// Control functions (F0 to F84, as many as the locomotive's connection supports)
await client.setThrottleFunction(throttleId, 'F0', true);

// Release when done
await client.releaseThrottle(throttleId);
```

### 6. Node.js Version

**v2.x:** Node.js 14+
**v3.x:** Node.js 18+

### 7. Dependencies Removed

- `axios` - Replaced with native WebSocket
- `xml2json` - No longer needed (JSON protocol only)

## New Features

### Auto-Reconnection

```typescript
const client = new JmriClient({
  host: 'jmri.local',
  reconnection: {
    enabled: true,
    maxAttempts: 0,        // infinite
    initialDelay: 1000,
    maxDelay: 30000,
    multiplier: 1.5,
    jitter: true
  }
});

client.on('reconnecting', (attempt, delay) => {
  console.log(`Reconnecting attempt ${attempt} in ${delay}ms`);
});
```

### Heartbeat Monitoring

```typescript
const client = new JmriClient({
  host: 'jmri.local',
  heartbeat: {
    enabled: true,
    interval: 30000,
    timeout: 5000
  }
});
```

### Message Queuing

Messages sent while disconnected are queued and automatically flushed when reconnected.

## Migration Steps

### Step 1: Update Node.js

Ensure you're running Node.js 18 or higher:

```bash
node --version  # Should be >= 18.0.0
```

### Step 2: Update Package

```bash
npm install jmri-client@3.0.0
```

### Step 3: Update Import

If using TypeScript, import types:

```typescript
import { JmriClient, PowerState } from 'jmri-client';
```

### Step 4: Update Constructor

Replace positional arguments with options object:

```typescript
// Before
const client = new JmriClient('http', 'jmri.local', 12080);

// After
const client = new JmriClient({
  host: 'jmri.local',
  port: 12080
});
```

### Step 5: Update Power Control

Replace boolean with enum:

```typescript
// Before
await client.setPower(true);

// After
await client.powerOn();
// or
await client.setPower(PowerState.ON);
```

### Step 6: Handle Response Values

Remove `.data` access:

```typescript
// Before
const response = await client.getPower();
const state = response.data.state;

// After
const state = await client.getPower();
```

### Step 7: Add Event Listeners (Optional)

Take advantage of real-time updates:

```typescript
client.on('connected', () => {
  console.log('Connected to JMRI');
});

client.on('power:changed', (state) => {
  const stateStr = state === PowerState.ON ? 'ON' :
                   state === PowerState.OFF ? 'OFF' : 'UNKNOWN';
  console.log('Power changed:', stateStr);
});
```

## Complete Example

**Before (v2.x):**
```javascript
const { JmriClient } = require('jmri-client');

const client = new JmriClient('http', 'jmri.local', 12080);

async function main() {
  const powerResponse = await client.getPower();
  console.log(powerResponse.data);

  await client.setPower(true);
  console.log('Power turned on');
}

main();
```

**After (v3.x):**
```typescript
import { JmriClient, PowerState } from 'jmri-client';

const client = new JmriClient({
  host: 'jmri.local',
  port: 12080
});

client.on('connected', async () => {
  const powerState = await client.getPower();
  console.log('Current power:', powerState);

  await client.powerOn();
  console.log('Power turned on');
});

client.on('error', (error) => {
  console.error('Error:', error);
});
```

## Getting Help

- [Full API Reference](./API.md)
- [Examples](./EXAMPLES.md)
- [GitHub Issues](https://github.com/yamanote1138/jmri-client/issues)
