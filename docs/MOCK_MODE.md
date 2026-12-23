# Mock Mode

Mock mode allows you to test and demo the JMRI client without requiring a real JMRI server or hardware. All responses are generated from mock data, making it perfect for:

- **Unit testing** - Consistent, predictable responses
- **Demos** - No hardware setup required
- **Development** - Test without running JMRI
- **CI/CD** - Automated testing without external dependencies

## Quick Start

Enable mock mode by passing `mock: { enabled: true }` in the client options:

```javascript
import { JmriClient } from 'jmri-client';

const client = new JmriClient({
  mock: {
    enabled: true,        // Enable mock mode
    responseDelay: 50     // Optional: simulate network latency (ms)
  }
});

await client.connect();

// All methods work as normal, but with mock responses
const roster = await client.getRoster();
console.log(roster); // Returns mock roster data
```

## Configuration Options

### `mock.enabled`
- **Type:** `boolean`
- **Default:** `false`
- **Description:** Enable or disable mock mode

### `mock.responseDelay`
- **Type:** `number` (milliseconds)
- **Default:** `50`
- **Description:** Simulated network latency. Set to `0` for instant responses.

## Mock Data

The mock world is defined in `src/mocks/mock-data.ts`. Every value is typed with the generated JMRI schema types, and the mock replies are copied from a real JMRI 5.19 server: lists arrive in a `{ "type": "list" }` envelope, unknown objects answer a 404 error, and each payload has the fields its JMRI schema requires. `tests/unit/mocks/mock-schema-conformance.spec.ts` drives the client in mock mode and checks every message it sends and every reply it gets against the JMRI schemas, so the mock can't drift from JMRI unnoticed. The mock data includes:

### Hello Response
Connection establishment response with JMRI version info:
```json
{
  "type": "hello",
  "data": {
    "JMRI": "5.19.2",
    "json": "5.6.0",
    "version": "v5",
    "heartbeat": 13500,
    "railroad": "Demo Railroad",
    "node": "jmri-server",
    "activeProfile": "Demo Profile"
  }
}
```

### Power Responses
Track power ON/OFF states

### Roster
Three sample locomotives across two groups:
- **CSX754** - GP38-2 diesel locomotive (`diesels` group)
- **UP3985** - Challenger 4-6-6-4 steam locomotive (`steam` group)
- **BNSF5240** - SD40-2 diesel locomotive (`diesels` group)

Each includes realistic function key mappings (F0-F4).

### Roster Groups
Two sample groups:
- **diesels** - CSX754, BNSF5240 (length: 2)
- **steam** - UP3985 (length: 1)

### Lights
Three sample lights:
- **IL1** - Yard Light (OFF)
- **IL2** - Platform Light (OFF)
- **IL3** - Signal Lamp (ON)

### Sensors
Three sample sensors:
- **IS1** - Block 1 Occupancy (INACTIVE)
- **IS2** - Block 2 Occupancy (ACTIVE)
- **IS3** - Yard Button (INACTIVE, inverted)

Any other sensor name gets a 404 error, like real JMRI.

### Turnouts
Three sample turnouts:
- **LT1** - Main Diverge (CLOSED)
- **LT2** - Yard Lead (CLOSED)
- **LT3** - Siding Entry (THROWN)

### Throttle Responses
Supports all throttle operations:
- Acquire/release
- Speed control (0.0 - 1.0)
- Direction (forward/reverse)
- Function keys (F0-F28)

### Heartbeat
Responds to ping messages with pong

## Example: Complete Demo

See `examples/mock-demo.mjs` for a complete working example.

```javascript
import { JmriClient } from 'jmri-client';

async function demo() {
  // Create client with mock mode
  const client = new JmriClient({
    mock: { enabled: true, responseDelay: 100 },
    autoConnect: true
  });

  // Wait for connection
  await new Promise((resolve) => client.on('connected', resolve));

  // Get roster
  const roster = await client.getRoster();
  console.log(`Found ${roster.length} locomotives`);

  // Turn power on
  await client.powerOn();
  const power = await client.getPower();
  console.log(`Power: ${power === 2 ? 'ON' : 'OFF'}`);

  // Acquire throttle
  const throttleId = await client.acquireThrottle({ address: 754 });

  // Control locomotive
  await client.setThrottleSpeed(throttleId, 0.5);
  await client.setThrottleDirection(throttleId, true);
  await client.setThrottleFunction(throttleId, 'F0', true);

  // Release throttle
  await client.releaseThrottle(throttleId);

  // Disconnect
  await client.disconnect();
}
```

Run the demo:
```bash
npm run demo:mock
```

## Using Mock Data in Tests

The mock data is shared between the mock system and unit tests, ensuring consistency.

```typescript
import { mockData, MockResponseManager } from 'jmri-client';

// Access mock data directly (an array of roster entries, typed from the JMRI schema)
const rosterData = mockData.roster.list;

// Or use the response manager
const mockManager = new MockResponseManager();
const response = await mockManager.getMockResponse({
  type: 'roster',
  method: 'list'
});
// response.type === 'list'; response.data is an array of { type: 'rosterEntry', data }
```

A roster request can carry the filters from JMRI's roster schema in `data` (`group`, `name`, `address`, `road`, `number`, `mfg`, `decoderModel`, `decoderFamily`), for example `{ type: 'roster', data: { group: 'steam' } }`. The group `All Entries` keeps every entry.

## Stateful Behavior

The mock system maintains state for realistic behavior:

- **Power state** - Remembers if power is ON or OFF; tracked independently per connection prefix when one is supplied. A request with no prefix goes to the default connection `D`
- **Unknown objects** - A turnout, light or sensor that doesn't exist answers a 404 error, as JMRI does
- **Light states** - Tracks ON/OFF state per light
- **Sensor states** - Tracks ACTIVE/INACTIVE state per sensor (other posted states are ignored, like JMRI)
- **Turnout states** - Tracks CLOSED/THROWN state per turnout
- **Throttles** - Tracks acquired throttles and their states, including connection prefix
- **Speed/Direction** - Maintains current speed and direction per throttle
- **Functions** - Tracks function key states (F0-F28)

State is maintained within each `MockResponseManager` instance.

## Testing with Mock Mode

To run unit tests that use mock mode:

```bash
npm test
```

All unit tests run in-memory without requiring WebSocket connections or JMRI servers.

## Customizing Mock Data

To customize mock responses:

1. Edit `src/mocks/mock-data.ts`
2. Rebuild: `npm run build`
3. Test your changes: `npm run demo:mock`

The mock data structure follows the JMRI JSON protocol specification.

## Comparison: Mock Mode vs Real Mode

| Feature | Mock Mode | Real Mode |
|---------|-----------|-----------|
| JMRI server required | ❌ No | ✅ Yes |
| Hardware required | ❌ No | ✅ Yes |
| Network latency | Simulated | Real |
| Consistent responses | ✅ Yes | Varies |
| State persistence | In-memory | JMRI server |
| Best for | Testing, demos, CI/CD | Production use |

## API Compatibility

Mock mode implements the full JMRI client API. All methods work identically:

- ✅ `connect()` / `disconnect()`
- ✅ `getPower()` / `powerOn()` / `powerOff()` (with optional prefix)
- ✅ `getRoster()` / `getRosterEntryByName()` / `getRosterEntryByAddress()` / `getRosterEntriesByGroup()`
- ✅ `getRosterGroups()` / `getRosterEntriesByGroup()`
- ✅ `getLight()` / `setLight()` / `turnOnLight()` / `turnOffLight()` / `listLights()`
- ✅ `getSensor()` / `setSensor()` / `setSensorActive()` / `setSensorInactive()` / `listSensors()`
- ✅ `getTurnout()` / `setTurnout()` / `throwTurnout()` / `closeTurnout()` / `listTurnouts()`
- ✅ `acquireThrottle()` / `releaseThrottle()` (with optional prefix)
- ✅ `setThrottleSpeed()`
- ✅ `setThrottleDirection()`
- ✅ `setThrottleFunction()`
- ✅ All event emitters

## Limitations

Mock mode is designed for testing and demonstration. Be aware:

- No real locomotives are controlled
- State is not persisted between client instances
- No actual JMRI server validation
- Simulated latency only (no real network variability)
- Limited error scenarios in mock data

For production use with real hardware, disable mock mode (default).

## How mock mode works

Mock mode replaces the network socket, nothing else. `MockWebSocketAdapter` implements the same
`WebSocketAdapter` interface as the browser and Node sockets and answers from `MockResponseManager`.
Requests and replies travel as JSON text through the normal client code, so id matching, id-less
throttle replies, the bare-array `systemConnections` list, heartbeats (the mock answers pings) and
close handling behave as they do against a real JMRI. A mock client must `connect()` before it can
answer requests.
