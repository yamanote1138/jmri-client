# Examples

## Basic Power Control

```typescript
import { JmriClient, PowerState } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local' });

client.on('connected', async () => {
  const power = await client.getPower();

  // Handle all three power states
  const powerStr = power === PowerState.ON ? 'ON' :
                   power === PowerState.OFF ? 'OFF' : 'UNKNOWN';
  console.log('Current power:', powerStr);

  await client.powerOn();
  console.log('Power turned ON');
});
```

## Running a Locomotive

```typescript
import { JmriClient } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local' });

client.on('connected', async () => {
  // Ensure power is on
  await client.powerOn();

  // Acquire throttle for address 3
  const throttle = await client.acquireThrottle({ address: 3 });

  // Start moving forward slowly
  await client.setThrottleDirection(throttle, true);
  await client.setThrottleFunction(throttle, 'F0', true);  // Headlight
  await client.setThrottleSpeed(throttle, 0.25);

  // Wait 5 seconds
  await new Promise(resolve => setTimeout(resolve, 5000));

  // Speed up
  await client.setThrottleSpeed(throttle, 0.5);

  // Wait 5 more seconds
  await new Promise(resolve => setTimeout(resolve, 5000));

  // Stop
  await client.setThrottleSpeed(throttle, 0);
  await client.setThrottleFunction(throttle, 'F0', false);

  // Release throttle
  await client.releaseThrottle(throttle);
  await client.disconnect();
});
```

## Monitoring Real-Time Updates

```typescript
import { JmriClient, PowerState } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local' });

// Log all connection events
client.on('connected', () => console.log('✓ Connected'));
client.on('disconnected', (reason) => console.log('✗ Disconnected:', reason));
client.on('reconnecting', (attempt, delay) => {
  console.log(`Reconnecting (attempt ${attempt}) in ${delay}ms...`);
});
client.on('reconnected', () => console.log('✓ Reconnected!'));

// Monitor power changes (including UNKNOWN state)
client.on('power:changed', (state) => {
  const stateStr = state === PowerState.ON ? 'ON' :
                   state === PowerState.OFF ? 'OFF' : 'UNKNOWN';
  console.log('Power changed:', stateStr);
});

// Monitor throttle updates
client.on('throttle:updated', (id, data) => {
  console.log(`Throttle ${id} updated:`, data);
});
```

## Multiple Throttles

```typescript
import { JmriClient } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local' });

client.on('connected', async () => {
  await client.powerOn();

  // Control multiple locomotives
  // Acquire sequentially, not with Promise.all -- see docs/TROUBLESHOOTING.md
  const loco1 = await client.acquireThrottle({ address: 3 });
  const loco2 = await client.acquireThrottle({ address: 754 });

  // Run them at different speeds
  await client.setThrottleSpeed(loco1, 0.3);
  await client.setThrottleSpeed(loco2, 0.5);

  // Both forward
  await client.setThrottleDirection(loco1, true);
  await client.setThrottleDirection(loco2, true);

  // Release when done
  await client.releaseAllThrottles();
});
```

## Light Control

```typescript
import { JmriClient, LightState } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local' });

client.on('connected', async () => {
  // List all lights
  const lights = await client.listLights();
  console.log(`Found ${lights.length} lights`);

  for (const light of lights) {
    console.log(`  ${light.userName ?? light.name}: ${light.state === LightState.ON ? 'ON' : 'OFF'}`);
  }

  // Turn a light on
  await client.turnOnLight('IL1');
  console.log('Light IL1 turned ON');

  // Turn it off again
  await client.turnOffLight('IL1');
  console.log('Light IL1 turned OFF');
});

// Monitor light changes in real-time
client.on('light:changed', (name, state) => {
  console.log(`Light ${name} is now ${state === LightState.ON ? 'ON' : 'OFF'}`);
});
```

## Sensor Monitoring

```typescript
import { JmriClient, SensorState, sensorStateToString } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local', port: 12080 });

client.on('connected', async () => {
  // List all sensors (this does not subscribe to their changes)
  const sensors = await client.listSensors();
  console.log(`Found ${sensors.length} sensors`);

  // Call getSensor on each one you want to hear changes from
  for (const sensor of sensors) {
    const state = await client.getSensor(sensor.name);
    console.log(`${sensor.userName ?? sensor.name} is ${sensorStateToString(state)}`);
  }

  // Flip an internal sensor (e.g. to trigger a Logix/LogixNG)
  await client.setSensorActive('IS100');
});

// Fires for every sensor you've called getSensor on
client.on('sensor:changed', (name, state) => {
  if (state === SensorState.ACTIVE) {
    console.log(`${name} went active`);
  }
});
```

## Controlling a Show or Automation Inside JMRI

JMRI's JSON interface has no commands for LogixNG or Dispatcher. The usual pattern is to put two memories between your client and the logic that runs inside JMRI:

- a **command** memory that the client writes and the logic watches
- a **state** memory that the logic writes and the client watches

Create both in JMRI first (JSON cannot create memories). In LogixNG, trigger on a change of the command memory, run the sequence, and write progress to the state memory.

```typescript
import { JmriClient } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local', port: 12080 });
await client.connect();

// Subscribe to both memories and show the state as it changes
await client.watchMemories();
client.on('memory:changed', (name, value) => {
  if (name === 'IMSHOWSTATE') console.log('Show state:', value);   // e.g. 'idle', 'running', 'done'
});

// Start the show
await client.setMemory('IMSHOWCOMMAND', 'start');

// Clear the command so the next 'start' is a change again
await client.setMemory('IMSHOWCOMMAND', null);
```

Things to know:

- Memory changes are sent to you by system name (`IMSHOWSTATE`), even if you set them by user name.
- Logic that triggers on a change will not fire twice if you write the same value twice. Have it clear the command memory when it starts, or clear it from the client.
- The client only sees throttles it acquired itself. It cannot observe a throttle that Dispatcher or LogixNG opened, so report that progress through the state memory.
- Sensors work the same way for one-shot events: JMRI sends each change, so a short pulse (a beam break) arrives as an `ACTIVE` change followed by an `INACTIVE` change. Keep your own "last seen" time if you need to show it afterwards.
- JMRI keeps its fast clock in the memories `IMCURRENTTIME` and `IMRATEFACTOR`.
- JMRI also sends warnings and messages to clients (the client registers for them automatically; see the `notifications` option). Listen with `client.on('notification', (n) => console.log(n.type, n.message))`.

## Roster Search

```typescript
import { JmriClient } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local' });

client.on('connected', async () => {
  // Get all roster entries
  const roster = await client.getRoster();
  console.log(`Found ${roster.length} locomotives`);

  // Locomotives in a roster group
  const locos = await client.getRosterEntriesByGroup('locos');
  console.log('In the locos group:', locos.map(e => e.name));

  // Find by address
  const loco = await client.getRosterEntryByAddress(3);
  if (loco) {
    console.log(`Found: ${loco.name} at address ${loco.address}`);
  }

  await client.disconnect();
});
```

## Error Handling

```typescript
import { JmriClient } from 'jmri-client';

const client = new JmriClient({
  host: 'jmri.local',
  reconnection: {
    enabled: true,
    maxAttempts: 5
  }
});

client.on('error', (error) => {
  console.error('Client error:', error.message);
});

client.on('reconnectionFailed', (attempts) => {
  console.error(`Failed to reconnect after ${attempts} attempts`);
  process.exit(1);
});

client.on('connected', async () => {
  try {
    const throttle = await client.acquireThrottle({ address: 3 });
    await client.setThrottleSpeed(throttle, 0.5);
  } catch (error) {
    console.error('Operation failed:', error);
  }
});
```

## Custom Configuration

```typescript
import { JmriClient } from 'jmri-client';

const client = new JmriClient({
  host: 'jmri.local',
  port: 12080,
  protocol: 'ws',
  autoConnect: false,  // Manual connection control

  reconnection: {
    enabled: true,
    maxAttempts: 10,
    initialDelay: 500,
    maxDelay: 10000,
    multiplier: 2,
    jitter: true
  },

  heartbeat: {
    enabled: true,
    interval: 15000,  // Ping every 15 seconds
    timeout: 3000     // Wait 3 seconds for pong
  },

  requestTimeout: 5000
});

// Connect when ready
await client.connect();

// Do work...

// Disconnect cleanly
await client.disconnect();
```

## Using with async/await

```typescript
import { JmriClient, PowerState } from 'jmri-client';

async function runLayout() {
  const client = new JmriClient({
    host: 'jmri.local',
    autoConnect: false
  });

  try {
    // Connect
    await client.connect();
    console.log('Connected');

    // Power on
    await client.powerOn();
    console.log('Power on');

    // Run locomotive
    const throttle = await client.acquireThrottle({ address: 3 });
    await client.setThrottleSpeed(throttle, 0.5);
    await new Promise(resolve => setTimeout(resolve, 10000));
    await client.setThrottleSpeed(throttle, 0);
    await client.releaseThrottle(throttle);

    // Power off
    await client.powerOff();
    console.log('Power off');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.disconnect();
    console.log('Disconnected');
  }
}

runLayout();
```

## Multi-Connection / Hardware Prefix

When JMRI is configured with more than one hardware connection (e.g. both LocoNet and DCC++), use `getSystemConnections()` to discover the available prefixes, then pass them to power and throttle commands to target a specific connection.

```typescript
import { JmriClient } from 'jmri-client';

const client = new JmriClient({ host: 'jmri.local' });

client.on('connected', async () => {
  // Discover what hardware connections JMRI has configured
  const connections = await client.getSystemConnections();
  console.log('Available connections:');
  for (const conn of connections) {
    console.log(`  ${conn.name} (prefix: "${conn.prefix}")`);
  }
  // Available connections:
  //   LocoNet (prefix: "L")
  //   DCC++ (prefix: "D")

  // Power on via LocoNet only
  await client.powerOn('L');

  // Acquire a throttle on LocoNet
  const throttle = await client.acquireThrottle({ address: 3, prefix: 'L' });
  await client.setThrottleDirection(throttle, true);
  await client.setThrottleSpeed(throttle, 0.3);

  await new Promise(resolve => setTimeout(resolve, 5000));

  await client.setThrottleSpeed(throttle, 0);
  await client.releaseThrottle(throttle);

  // Power off via LocoNet only
  await client.powerOff('L');

  await client.disconnect();
});
```

Single-connection layouts work exactly as before — just omit the prefix and JMRI routes to the default connection.

## CommonJS Usage

```javascript
const { JmriClient, PowerState } = require('jmri-client');

const client = new JmriClient({ host: 'jmri.local' });

client.on('connected', async () => {
  const power = await client.getPower();
  const powerStr = power === PowerState.ON ? 'ON' :
                   power === PowerState.OFF ? 'OFF' : 'UNKNOWN';
  console.log('Power:', powerStr);
});
```
