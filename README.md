# jmri-client

[![Build](https://github.com/yamanote1138/jmri-client/actions/workflows/build-and-test.yml/badge.svg?branch=main)](https://github.com/yamanote1138/jmri-client/actions/workflows/build-and-test.yml)
![License](https://img.shields.io/npm/l/jmri-client)
![NPM Version](https://img.shields.io/npm/v/jmri-client)

WebSocket client for [JMRI](http://jmri.sourceforge.net/) with real-time updates and full throttle control.

[![NPM](https://nodei.co/npm/jmri-client.png?compact=true)](https://nodei.co/npm/jmri-client/)

## Features

- ✅ **WebSocket-based** - Real-time bidirectional communication
- ✅ **Event-driven** - Subscribe to power changes, throttle updates, and more
- ✅ **Layout objects** - Turnouts, lights, sensors, routes and memories (get, set, list, watch, and live change events)
- ✅ **Full Throttle Control** - Speed (0.0-1.0), direction, and functions (F0-F84)
- ✅ **Browser & Node.js** - Works in browsers and Node.js with auto-detection
- ✅ **Mock Mode** - Test and demo without JMRI hardware
- ✅ **Auto-reconnection** - Exponential backoff with jitter
- ✅ **Heartbeat monitoring** - Automatic ping/pong keepalive
- ✅ **TypeScript** - Requests and replies typed from JMRI's own JSON schemas
- ✅ **Dual module support** - ESM and CommonJS
- ✅ **Multi-connection** - Target specific hardware connections by prefix when multiple are configured
- ✅ **Extensible** - Subclass `JmriClient` to add support for additional JMRI object types

## Installation

```bash
npm install jmri-client
```

**Requirements:** Node.js 22+ · JMRI 5.19 or later

### Which version for which JMRI

jmri-client's version is its own; it does not track JMRI's. Version 6 is built from JMRI's JSON schemas, which JMRI completed in 5.19.

| jmri-client | JMRI | Notes |
|---|---|---|
| 6.x | 5.19 and later (tested against 5.19.2) | Every request and reply is typed from JMRI's schemas |
| 5.x | 5.0 and later (5.16+ recommended) | Hand-written types |

The client checks JMRI's version when it connects. A JMRI below the minimum, or newer than the version the schemas came from, produces a `compatibility` event (with `strictVersion: true`, a too-old JMRI is an error, `connect()` rejects, and the client disconnects). See [Server Info and Compatibility](docs/API.md#server-info-and-compatibility). The minimum and the schema version are exported as `MINIMUM_JMRI_VERSION` and `TESTED_JMRI_VERSION`.

> Upgrading from 5.x? See the [Migration Guide](docs/MIGRATION.md#v5x-to-v60).

## Quick Start

```typescript
import { JmriClient, PowerState } from 'jmri-client';

// Create client
const client = new JmriClient({
  host: 'jmri.local',
  port: 12080
});

// Listen for events
client.on('connected', () => console.log('Connected!'));
client.on('power:changed', (state) => {
  const stateStr = state === PowerState.ON ? 'ON' :
                   state === PowerState.OFF ? 'OFF' : 'UNKNOWN';
  console.log('Power:', stateStr);
});

// Control power
await client.powerOn();

// Acquire and control a throttle
const throttleId = await client.acquireThrottle({ address: 3 });
await client.setThrottleSpeed(throttleId, 0.5);  // 50% speed
await client.setThrottleDirection(throttleId, true);  // Forward
await client.setThrottleFunction(throttleId, 'F0', true);  // Headlight on

// Clean up
await client.releaseThrottle(throttleId);
await client.disconnect();
```

## Documentation

- **[API Reference](docs/API.md)** - Complete API documentation
- **[Browser Usage](docs/BROWSER.md)** - Using jmri-client in web browsers
- **[Examples](docs/EXAMPLES.md)** - Common usage patterns
- **[Mock Mode](docs/MOCK_MODE.md)** - Testing without hardware
- **[Migration Guide](docs/MIGRATION.md)** - Upgrading between versions
- **[Troubleshooting](docs/TROUBLESHOOTING.md)** - Common issues and solutions

## Key Concepts

### Event-Driven Architecture

Subscribe to real-time updates from JMRI:

```typescript
client.on('connected', () => { });
client.on('disconnected', (reason) => { });
client.on('power:changed', (state) => { });
client.on('throttle:updated', (id, data) => { });
```

### Throttle Control

Full control of DCC locomotives:

```typescript
const throttle = await client.acquireThrottle({ address: 3 });
await client.setThrottleSpeed(throttle, 0.5);
await client.setThrottleDirection(throttle, true);
await client.setThrottleFunction(throttle, 'F0', true);
await client.releaseThrottle(throttle);
```

### Auto-Reconnection

Automatically reconnects with exponential backoff:

```typescript
client.on('reconnecting', (attempt, delay) => {
  console.log(`Reconnecting attempt ${attempt} in ${delay}ms`);
});
```

### Multi-Connection Support

When JMRI has multiple hardware connections configured, use `getSystemConnections()` to discover their prefixes and pass them to power and throttle commands:

```typescript
const connections = await client.getSystemConnections();
// [{ name: 'LocoNet', prefix: 'L' }, { name: 'DCC++', prefix: 'D' }]

await client.powerOn('L');                             // LocoNet only
const throttle = await client.acquireThrottle({ address: 3, prefix: 'L' });
```

When no prefix is supplied the command routes to JMRI's default connection manager, which is the correct behaviour for single-connection layouts.

### Extending JmriClient

`JmriClient` exposes its `wsClient` as `protected`, so you can subclass it to add support for JMRI object types not yet built in (e.g., routes, blocks, reporters):

```typescript
import { JmriClient } from 'jmri-client';
import type { PartialClientOptions } from 'jmri-client';
import type { EventEmitter } from 'eventemitter3';

class MyExtendedClient extends JmriClient {
  constructor(options?: PartialClientOptions) {
    super(options);

    // this.wsClient is available — use it to send/receive JMRI JSON messages.
    // Events are typed, so emit your own through an untyped view of the emitter.
    this.wsClient.on('update', (message: any) => {
      if (message.type === 'block') {
        (this as unknown as EventEmitter).emit('block:changed', message.data.name, message.data.state);
      }
    });
  }

  async listBlocks() {
    const response = await this.wsClient.requestRaw({ type: 'block', method: 'list' });
    return Array.isArray(response?.data) ? response.data.map((r: any) => r.data ?? r) : [];
  }
}
```

`this.wsClient.request()` is typed from JMRI's JSON schemas (the types are exported as `ServerMessageData` and `ClientMessageData`), and `requestList()` covers the list types the client knows. `requestRaw()` is the untyped escape hatch for everything else, as in the example above.

## Testing

**Unit Tests** (no hardware required):
```bash
npm test
```

**Mock Mode Demo** (no hardware required):
```bash
npm run demo:mock
```

**Functional Test** (requires JMRI hardware):
```bash
npm run functional
```

⚠️ **Safety**: Includes automatic power-off on exit, errors, and Ctrl+C.

See **[Mock Mode Guide](docs/MOCK_MODE.md)** and **[Testing Guide](docs/TESTING.md)** for complete instructions.

## Contributing

Issues and pull requests welcome! Please see the [GitHub repository](https://github.com/yamanote1138/jmri-client).

## License

MIT

## Links

- [GitHub Repository](https://github.com/yamanote1138/jmri-client)
- [NPM Package](https://www.npmjs.com/package/jmri-client)
- [JMRI Project](http://jmri.sourceforge.net/)
- [JMRI JSON Protocol](https://www.jmri.org/help/en/html/web/JsonServlet.shtml)
