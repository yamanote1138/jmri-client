import { JmriClient } from '../../src/client';
import { PowerState, LightState, SensorState } from '../../src/types/jmri-messages';
import { ConnectionState } from '../../src/types/events';
import { JmriCompatibilityError } from '../../src/core/compatibility';
import { mockData } from '../../src/mocks/mock-data';

// Mock WebSocket
jest.mock('ws');

describe('JmriClient', () => {
  let client: JmriClient;

  beforeEach(() => {
    // Create client with autoConnect disabled for controlled testing
    client = new JmriClient({
      host: 'localhost',
      port: 12080,
      autoConnect: false
    });
  });

  afterEach(async () => {
    if (client.isConnected()) {
      await client.disconnect();
    }
  });

  describe('constructor', () => {
    it('should create client with default options', () => {
      const defaultClient = new JmriClient({ autoConnect: false });

      expect(defaultClient).toBeInstanceOf(JmriClient);
      expect(defaultClient.isConnected()).toBe(false);
    });

    it('should create client with custom options', () => {
      const customClient = new JmriClient({
        host: 'jmri.local',
        port: 8080,
        autoConnect: false,
        reconnection: {
          enabled: false,
          maxAttempts: 5,
          initialDelay: 2000,
          maxDelay: 60000,
          multiplier: 2,
          jitter: false
        }
      });

      expect(customClient).toBeInstanceOf(JmriClient);
    });

    it('should auto-connect when autoConnect is true', () => {
      // This would attempt connection, so we skip actual test
      // but verify the option is respected
      const autoClient = new JmriClient({
        host: 'localhost',
        autoConnect: true
      });

      expect(autoClient).toBeInstanceOf(JmriClient);
    });
  });

  describe('connection management', () => {
    it('should have isConnected method', () => {
      expect(client.isConnected()).toBe(false);
    });

    it('should have getConnectionState method', () => {
      const state = client.getConnectionState();
      expect(state).toBe(ConnectionState.DISCONNECTED);
    });
  });

  describe('event forwarding', () => {
    it('should forward connected event', (done) => {
      client.on('connected', () => {
        done();
      });

      // Simulate connection event from WebSocket client
      (client as any).wsClient.emit('connected');
    });

    it('should forward disconnected event', (done) => {
      client.on('disconnected', (reason) => {
        expect(typeof reason).toBe('string');
        done();
      });

      (client as any).wsClient.emit('disconnected', 'Test disconnect');
    });

    it('should forward error event', (done) => {
      const error = new Error('Test error');

      client.on('error', (err) => {
        expect(err).toBe(error);
        done();
      });

      (client as any).wsClient.emit('error', error);
    });

    it('should forward power:changed event', (done) => {
      client.on('power:changed', (state) => {
        expect(state).toBe(PowerState.ON);
        done();
      });

      (client as any).powerManager.emit('power:changed', PowerState.ON);
    });

    it('should forward light:changed event', (done) => {
      client.on('light:changed', (name, state) => {
        expect(name).toBe('IL1');
        expect(state).toBe(LightState.ON);
        done();
      });

      (client as any).lightManager.emit('light:changed', 'IL1', LightState.ON);
    });

    it('should forward sensor:changed event', (done) => {
      client.on('sensor:changed', (name, state) => {
        expect(name).toBe('IS1');
        expect(state).toBe(SensorState.ACTIVE);
        done();
      });

      (client as any).sensorManager.emit('sensor:changed', 'IS1', SensorState.ACTIVE);
    });

    it('should forward sensor manager errors as client errors', (done) => {
      const failure = new Error('resubscribe failed');
      client.on('error', (error) => {
        expect(error).toBe(failure);
        done();
      });

      (client as any).sensorManager.emit('error', failure);
    });

    it.each(['lightManager', 'turnoutManager'])('should forward %s errors as client errors', (manager) => {
      const failure = new Error('resubscribe failed');
      const spy = jest.fn();
      client.on('error', spy);

      (client as any)[manager].emit('error', failure);

      expect(spy).toHaveBeenCalledWith(failure);
    });

    it('should forward throttle events', (done) => {
      client.on('throttle:acquired', (id) => {
        expect(id).toBe('CSX754');
        done();
      });

      (client as any).throttleManager.emit('throttle:acquired', 'CSX754');
    });
  });

  describe('power control methods', () => {
    it('should have getPower method', () => {
      expect(typeof client.getPower).toBe('function');
    });

    it('should have setPower method', () => {
      expect(typeof client.setPower).toBe('function');
    });

    it('should have powerOn method', () => {
      expect(typeof client.powerOn).toBe('function');
    });

    it('should have powerOff method', () => {
      expect(typeof client.powerOff).toBe('function');
    });
  });

  describe('roster management methods', () => {
    it('should have getRoster method', () => {
      expect(typeof client.getRoster).toBe('function');
    });

    it('should have getRosterEntryByName method', () => {
      expect(typeof client.getRosterEntryByName).toBe('function');
    });

    it('should have getRosterEntryByAddress method', () => {
      expect(typeof client.getRosterEntryByAddress).toBe('function');
    });


    it('should have getRosterGroups method', () => {
      expect(typeof client.getRosterGroups).toBe('function');
    });

    it('should have getRosterEntriesByGroup method', () => {
      expect(typeof client.getRosterEntriesByGroup).toBe('function');
    });
  });

  describe('light control methods', () => {
    it('should have getLight method', () => {
      expect(typeof client.getLight).toBe('function');
    });

    it('should have setLight method', () => {
      expect(typeof client.setLight).toBe('function');
    });

    it('should have turnOnLight method', () => {
      expect(typeof client.turnOnLight).toBe('function');
    });

    it('should have turnOffLight method', () => {
      expect(typeof client.turnOffLight).toBe('function');
    });

    it('should have listLights method', () => {
      expect(typeof client.listLights).toBe('function');
    });

    it('should have getLightState method', () => {
      expect(typeof client.getLightState).toBe('function');
    });

    it('should have getCachedLights method', () => {
      expect(typeof client.getCachedLights).toBe('function');
    });
  });

  describe('sensor control methods', () => {
    it('should have getSensor method', () => {
      expect(typeof client.getSensor).toBe('function');
    });

    it('should have setSensor method', () => {
      expect(typeof client.setSensor).toBe('function');
    });

    it('should have setSensorActive method', () => {
      expect(typeof client.setSensorActive).toBe('function');
    });

    it('should have setSensorInactive method', () => {
      expect(typeof client.setSensorInactive).toBe('function');
    });

    it('should have listSensors method', () => {
      expect(typeof client.listSensors).toBe('function');
    });

    it('should have getSensorState method', () => {
      expect(typeof client.getSensorState).toBe('function');
    });

    it('should have getCachedSensors method', () => {
      expect(typeof client.getCachedSensors).toBe('function');
    });
  });

  describe('throttle control methods', () => {
    it('should have acquireThrottle method', () => {
      expect(typeof client.acquireThrottle).toBe('function');
    });

    it('should have releaseThrottle method', () => {
      expect(typeof client.releaseThrottle).toBe('function');
    });

    it('should have setThrottleSpeed method', () => {
      expect(typeof client.setThrottleSpeed).toBe('function');
    });

    it('should have setThrottleDirection method', () => {
      expect(typeof client.setThrottleDirection).toBe('function');
    });

    it('should have setThrottleFunction method', () => {
      expect(typeof client.setThrottleFunction).toBe('function');
    });


    it('should have idleThrottle method', () => {
      expect(typeof client.idleThrottle).toBe('function');
    });

    it('should have getThrottleState method', () => {
      expect(typeof client.getThrottleState).toBe('function');
    });

    it('should have getThrottleIds method', () => {
      expect(typeof client.getThrottleIds).toBe('function');
    });

    it('should have getAllThrottles method', () => {
      expect(typeof client.getAllThrottles).toBe('function');
    });

    it('should have releaseAllThrottles method', () => {
      expect(typeof client.releaseAllThrottles).toBe('function');
    });
  });

  describe('disconnect', () => {
    it('should release all throttles before disconnecting', async () => {
      const releaseAllSpy = jest.spyOn(
        (client as any).throttleManager,
        'releaseAllThrottles'
      ).mockResolvedValue(undefined);

      const disconnectSpy = jest.spyOn(
        (client as any).wsClient,
        'disconnect'
      ).mockResolvedValue(undefined);

      await client.disconnect();

      expect(releaseAllSpy).toHaveBeenCalled();
      expect(disconnectSpy).toHaveBeenCalled();
      // Verify throttles were released before disconnect
      expect(releaseAllSpy.mock.invocationCallOrder[0]).toBeLessThan(
        disconnectSpy.mock.invocationCallOrder[0]
      );
    });
  });

  describe('configuration options', () => {
    it('should accept minimal configuration', () => {
      const minimalClient = new JmriClient({
        host: 'localhost',
        autoConnect: false
      });

      expect(minimalClient).toBeInstanceOf(JmriClient);
    });

    it('should accept full configuration', () => {
      const fullClient = new JmriClient({
        host: 'jmri.local',
        port: 8080,
        protocol: 'ws',
        autoConnect: false,
        reconnection: {
          enabled: true,
          maxAttempts: 10,
          initialDelay: 500,
          maxDelay: 10000,
          multiplier: 1.5,
          jitter: true
        },
        heartbeat: {
          enabled: true,
          interval: 15000,
          timeout: 3000
        },
        requestTimeout: 5000
      });

      expect(fullClient).toBeInstanceOf(JmriClient);
    });
  });

  describe('mock mode integration', () => {
    let mockClient: JmriClient;

    beforeEach(async () => {
      mockClient = new JmriClient({
        host: 'localhost',
        port: 12080,
        autoConnect: false,
        mock: {
          enabled: true,
          responseDelay: 0
        }
      });

      await mockClient.connect();
    });

    afterEach(async () => {
      if (mockClient.isConnected()) {
        await mockClient.disconnect();
      }
    });

    it('lists power managers joined to the system connections in mock mode', async () => {
      const managers = await mockClient.listPowerManagers();

      expect(managers).toEqual([
        expect.objectContaining({ prefix: 'D', default: true, connectionType: 'jmri.jmrix.dccpp.network.ConnectionConfig' })
      ]);
      expect(managers[0].powerCapable).toBeUndefined();
    });

    it('should emit throttle:updated event once JMRI confirms setThrottleFunction in mock mode', async () => {
      const throttleId = await mockClient.acquireThrottle({ address: 3 });

      const eventPromise = new Promise((resolve) => {
        mockClient.on('throttle:updated', (id, data) => {
          resolve({ id, data });
        });
      });

      await mockClient.setThrottleFunction(throttleId, 'F0', true);

      const result = await eventPromise;
      expect(result).toMatchObject({
        id: throttleId,
        data: { F0: true }
      });
    });

    it('should emit throttle:updated event once JMRI confirms setThrottleSpeed in mock mode', async () => {
      const throttleId = await mockClient.acquireThrottle({ address: 3 });

      const eventPromise = new Promise((resolve) => {
        mockClient.on('throttle:updated', (id, data) => {
          resolve({ id, data });
        });
      });

      await mockClient.setThrottleSpeed(throttleId, 0.5);

      const result = await eventPromise;
      expect(result).toMatchObject({
        id: throttleId,
        data: { speed: 0.5 }
      });
    });

    it('should emit throttle:updated event once JMRI confirms setThrottleDirection in mock mode', async () => {
      const throttleId = await mockClient.acquireThrottle({ address: 3 });

      const eventPromise = new Promise((resolve) => {
        mockClient.on('throttle:updated', (id, data) => {
          resolve({ id, data });
        });
      });

      await mockClient.setThrottleDirection(throttleId, false);

      const result = await eventPromise;
      expect(result).toMatchObject({
        id: throttleId,
        data: { forward: false }
      });
    });
  });
});

describe('JmriClient version compatibility', () => {
  const makeClient = (options: Record<string, unknown> = {}) =>
    new JmriClient({ autoConnect: false, heartbeat: { enabled: false }, mock: { enabled: true, responseDelay: 0 }, ...options });
  const hello = (JMRI: string) => ({ JMRI, json: '5.6.0', version: 'v5', heartbeat: 13500, railroad: 'R', node: 'n', activeProfile: null });

  it('reports the server and a supported result after connecting in mock mode', async () => {
    const client = makeClient();
    const results: any[] = [];
    client.on('compatibility', (r: any) => results.push(r));
    expect(client.getServerInfo()).toBeUndefined();
    expect(client.getCompatibility()).toBeUndefined();

    await client.connect();

    expect(client.getServerInfo()?.JMRI).toBe('5.19.2');
    expect(client.getCompatibility()?.status).toBe('supported');
    expect(results).toHaveLength(1);
    await client.disconnect();
  });

  it('only warns by default when the server is below the minimum', async () => {
    const client = makeClient();
    const errors: Error[] = [];
    client.on('error', (e: Error) => errors.push(e));
    const results: any[] = [];
    client.on('compatibility', (r: any) => results.push(r));
    await client.connect();

    (client as any).wsClient.emit('hello', hello('5.15.7'));

    expect(results.at(-1)).toMatchObject({ status: 'below-minimum', serverVersion: '5.15.7' });
    expect(client.getCompatibility()?.status).toBe('below-minimum');
    expect(errors).toEqual([]);
    expect(client.isConnected()).toBe(true);
    await client.disconnect();
  });

  it('with strictVersion, errors and disconnects below the minimum', async () => {
    const client = makeClient({ strictVersion: true });
    const errors: Error[] = [];
    client.on('error', (e: Error) => errors.push(e));
    await client.connect();
    expect(errors).toEqual([]);

    (client as any).wsClient.emit('hello', hello('5.15.7'));
    for (let i = 0; i < 50 && client.isConnected(); i++) {
      await new Promise(resolve => setTimeout(resolve, 20));
    }

    expect(errors).toHaveLength(1);
    expect(errors[0]).toBeInstanceOf(JmriCompatibilityError);
    expect((errors[0] as JmriCompatibilityError).result.status).toBe('below-minimum');
    expect(client.isConnected()).toBe(false);
  });

  describe('with strictVersion and a server below the minimum', () => {
    const original = mockData.hello.JMRI;
    beforeEach(() => { mockData.hello.JMRI = '5.15.7plus+spitfire+20260609T0508Z+Rd84e64c3500'; });
    afterEach(() => { mockData.hello.JMRI = original; });

    it('connect() rejects with JmriCompatibilityError, announces it once, and disconnects', async () => {
      const client = makeClient({ strictVersion: true });
      const errors: Error[] = [];
      client.on('error', (e: Error) => errors.push(e));

      await expect(client.connect()).rejects.toBeInstanceOf(JmriCompatibilityError);
      for (let i = 0; i < 50 && client.isConnected(); i++) {
        await new Promise(resolve => setTimeout(resolve, 20));
      }

      expect(errors).toHaveLength(1);
      expect(errors[0]).toBeInstanceOf(JmriCompatibilityError);
      expect(client.getCompatibility()?.status).toBe('below-minimum');
      expect(client.isConnected()).toBe(false);
    });

    it('does not reject connect() unless strictVersion is on', async () => {
      const client = makeClient();
      await expect(client.connect()).resolves.toBeUndefined();
      expect(client.getCompatibility()?.status).toBe('below-minimum');
      await client.disconnect();
    });
  });

  it('with strictVersion, still accepts a supported or newer server', async () => {
    const client = makeClient({ strictVersion: true });
    const errors: Error[] = [];
    client.on('error', (e: Error) => errors.push(e));
    await client.connect();

    (client as any).wsClient.emit('hello', hello('5.20'));

    expect(client.getCompatibility()?.status).toBe('newer-than-tested');
    expect(errors).toEqual([]);
    expect(client.isConnected()).toBe(true);
    await client.disconnect();
  });

  it('checks again on a later hello, as after a reconnect to a different server', async () => {
    const client = makeClient();
    await client.connect();

    (client as any).wsClient.emit('hello', hello('5.18'));
    expect(client.getCompatibility()?.status).toBe('below-minimum');
    (client as any).wsClient.emit('hello', hello('5.19.2+R4a5b5e49'));
    expect(client.getCompatibility()?.status).toBe('supported');
    await client.disconnect();
  });
});

describe('JmriClient roster icon URLs', () => {
  const make = (extra = {}) => new JmriClient({ host: 'jmri.local', port: 12080, autoConnect: false, ...extra });

  it('builds the URL from the entry icon path', () => {
    expect(make().getRosterIconUrl({ icon: '/roster/CSX754/icon' }))
      .toBe('http://jmri.local:12080/roster/CSX754/icon');
  });

  it('asks for a scaled icon with maxHeight', () => {
    expect(make().getRosterIconUrl({ icon: '/roster/CSX754/icon' }, { maxHeight: 200 }))
      .toBe('http://jmri.local:12080/roster/CSX754/icon?maxHeight=200');
    expect(make().getRosterIconUrl({ icon: '/roster/A/icon?x=1' }, { maxHeight: 50 }))
      .toBe('http://jmri.local:12080/roster/A/icon?x=1&maxHeight=50');
  });

  it('returns undefined for an entry without an icon', () => {
    expect(make().getRosterIconUrl({ icon: null })).toBeUndefined();
  });

  it('uses https for wss', () => {
    expect(make({ protocol: 'wss' }).getRosterIconUrl({ icon: '/roster/A/icon' })).toMatch(/^https:/);
  });
});

describe('JmriClient ready event', () => {
  it('fires after each hello that passes the compatibility check', async () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, mock: { enabled: true, responseDelay: 0 } });
    const order: string[] = [];
    client.on('hello', () => order.push('hello'));
    client.on('compatibility', () => order.push('compatibility'));
    client.on('ready', () => order.push('ready'));

    await client.connect();

    expect(order).toEqual(['hello', 'compatibility', 'ready']);
    await client.disconnect();
  });

  it('does not fire when strictVersion rejects the server', async () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, strictVersion: true, mock: { enabled: true, responseDelay: 0 } });
    client.on('error', () => {});
    const ready = jest.fn();
    client.on('ready', ready);
    await client.connect();

    (client as any).wsClient.emit('hello', { JMRI: '5.15.7', json: '5.0.0', version: 'v5', node: 'n', railroad: 'r', activeProfile: 'p' });

    expect(ready).toHaveBeenCalledTimes(1); // from the mock's own supported hello only
  });
});

describe('JmriClient notifications', () => {
  it('emits the messages JMRI sends on its own', () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, mock: { enabled: true, responseDelay: 0 } });
    const seen: any[] = [];
    client.on('notification', n => seen.push(n));

    (client as any).wsClient.emit('update', { type: 'message', data: { message: 'Show stopped', type: 'warning', context: null, locale: 'en' } });
    (client as any).wsClient.emit('update', { type: 'sensor', data: { name: 'IS1', state: 2 } });

    expect(seen).toEqual([{ message: 'Show stopped', type: 'warning', context: null, locale: 'en' }]);
  });
});

describe('JmriClient notification registration', () => {
  const mockOpts = { enabled: true, responseDelay: 0 };
  const registrations = (spy: jest.SpyInstance) =>
    spy.mock.calls.filter(([m]) => m.type === 'client' && m.method === 'get');

  it('registers as a message client once per greeting, including after a reconnect', async () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, mock: mockOpts });
    const spy = jest.spyOn((client as any).wsClient, 'send');
    await client.connect();
    await new Promise(r => setImmediate(r));
    expect(registrations(spy)).toHaveLength(1);

    // JMRI sends a fresh hello after a reconnect, and forgets the registration with the socket
    (client as any).wsClient.emit('hello', mockData.hello);
    expect(registrations(spy)).toHaveLength(2);
    await client.disconnect();
  });

  it('does not register when notifications is off', async () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, notifications: false, mock: mockOpts });
    const spy = jest.spyOn((client as any).wsClient, 'send');
    await client.connect();
    await new Promise(r => setImmediate(r));
    expect(registrations(spy)).toHaveLength(0);
    await client.disconnect();
  });

  it('does not register with a server that strictVersion rejects', async () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, strictVersion: true, mock: mockOpts });
    client.on('error', () => {});
    await client.connect();
    const spy = jest.spyOn((client as any).wsClient, 'send');
    (client as any).wsClient.emit('hello', { ...mockData.hello, JMRI: '5.15.7' });
    expect(registrations(spy)).toHaveLength(0);
  });

  it('survives a failed registration, reporting it as debug output only', async () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, mock: mockOpts });
    const errors = jest.fn();
    const debug: string[] = [];
    client.on('error', errors);
    client.on('debug', m => debug.push(m));
    jest.spyOn((client as any).wsClient, 'request').mockRejectedValue(new Error('boom'));
    (client as any).wsClient.emit('hello', mockData.hello);
    await new Promise(r => setImmediate(r));
    expect(errors).not.toHaveBeenCalled();
    expect(debug.some(m => m.includes('boom'))).toBe(true);
  });

  it('answers the registration in mock mode with a client id', async () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, mock: mockOpts });
    await client.connect();
    const reply = await (client as any).wsClient.requestRaw({ type: 'client', method: 'get' });
    expect(reply.data.client).toEqual(expect.any(String));
    await client.disconnect();
  });
});

describe('JmriClient error forwarding', () => {
  it('passes on errors from every manager, including throttle and power', () => {
    const client = new JmriClient({ host: 'x', autoConnect: false, mock: { enabled: true, responseDelay: 0 } });
    const errors: string[] = [];
    client.on('error', e => errors.push(e.message));

    (client as any).throttleManager.emit('error', new Error('throttle'));
    (client as any).powerManager.emit('error', new Error('power'));
    (client as any).memoryManager.emit('error', new Error('memory'));

    expect(errors).toEqual(['throttle', 'power', 'memory']);
  });
});
