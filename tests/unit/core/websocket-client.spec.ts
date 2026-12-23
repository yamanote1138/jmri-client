import { WebSocketClient } from '../../../src/core/websocket-client';
import { mergeOptions } from '../../../src/types/client-options';
import { JmriError } from '../../../src/types/errors';

describe('WebSocketClient response matching', () => {
  let client: WebSocketClient;

  beforeEach(() => {
    client = new WebSocketClient(mergeOptions({ autoConnect: false, heartbeat: { enabled: false } }));
    jest.spyOn(client as any, 'send').mockImplementation(() => {});
  });

  it('refuses to send while disconnected, instead of queueing for later', () => {
    const real = new WebSocketClient(mergeOptions({ autoConnect: false, heartbeat: { enabled: false } }));
    expect(() => real.send({ type: 'throttle', data: { throttle: 'X', speed: 0.5 } }))
      .toThrow(expect.objectContaining({ name: 'JmriClientError', code: 'NOT_CONNECTED' }));
  });

  it('resolves a request answered with a bare array (as JMRI does for systemConnections)', async () => {
    const message: any = { type: 'systemConnections', method: 'list' };
    const pending = client.request(message, 1000);

    const reply = [
      { type: 'systemConnection', data: { name: 'LocoNet', prefix: 'L' }, id: message.id },
      { type: 'systemConnection', data: { name: 'Internal', prefix: 'I' }, id: message.id }
    ];
    (client as any).handleMessage(JSON.stringify(reply));

    const response: any = await pending;
    expect(response.data).toEqual(reply);
  });

  it('answers a waiting list request with an empty bare array, which carries no id', async () => {
    const pending = client.request({ type: 'systemConnections', method: 'list' } as any, 1000);

    (client as any).handleMessage('[]');

    expect(((await pending) as any).data).toEqual([]);
  });

  it('emits a bare array with no matching request as an update', () => {
    const updates: any[] = [];
    client.on('update', (m: any) => updates.push(m));

    (client as any).handleMessage(JSON.stringify([{ type: 'systemConnection', data: { name: 'X' }, id: 999 }]));

    expect(updates).toHaveLength(1);
  });

  it('does not let a push for another named object settle a pending request', async () => {
    const updates: any[] = [];
    client.on('update', (m: any) => updates.push(m));
    const message: any = { type: 'sensor', data: { name: 'IS1' } };
    const pending = client.request(message, 1000);

    (client as any).handleMessage(JSON.stringify({ type: 'sensor', data: { name: 'IS2', state: 2 } }));
    (client as any).handleMessage(JSON.stringify({ type: 'sensor', data: { name: 'IS1', state: 4 }, id: message.id }));

    const response: any = await pending;
    expect(response.data.name).toBe('IS1');
    expect(updates.map(u => u.data.name)).toEqual(['IS2']);
  });

  it('does not let a named push settle a pending list request', async () => {
    const updates: any[] = [];
    client.on('update', (m: any) => updates.push(m));
    const message: any = { type: 'sensor', method: 'list' };
    const pending = client.request(message, 1000);

    (client as any).handleMessage(JSON.stringify({ type: 'sensor', data: { name: 'IS2', state: 2 } }));
    const reply = [{ type: 'sensor', data: { name: 'IS1', state: 4 }, id: message.id }];
    (client as any).handleMessage(JSON.stringify(reply));

    const response: any = await pending;
    expect(response.data).toEqual(reply);
    expect(updates).toHaveLength(1);
  });

  it('does not let a push for the same named object settle a pending request', async () => {
    const updates: any[] = [];
    client.on('update', (m: any) => updates.push(m));
    const message: any = { type: 'sensor', method: 'post', data: { name: 'IS1', state: 2 } };
    const pending = client.request(message, 1000);

    (client as any).handleMessage(JSON.stringify({ type: 'sensor', data: { name: 'IS1', state: 4 } }));
    (client as any).handleMessage(JSON.stringify({ type: 'sensor', data: { name: 'IS1', state: 2 }, id: message.id }));

    const response: any = await pending;
    expect(response.data.state).toBe(2);
    expect(updates.map(u => u.data.state)).toEqual([4]);
  });

  it('still matches an id-less throttle reply by throttle name', async () => {
    const message: any = { type: 'throttle', data: { name: 'c1-3', address: 3 } };
    const pending = client.request(message, 1000);

    (client as any).handleMessage(JSON.stringify({ type: 'throttle', data: { throttle: 'c1-3', address: 3 } }));

    const response: any = await pending;
    expect(response.data.address).toBe(3);
  });

  it('rejects a request when JMRI replies with an error', async () => {
    const message: any = { type: 'sensor', data: { name: 'IS999' } };
    const pending = client.request(message, 1000);

    (client as any).handleMessage(JSON.stringify({
      type: 'error',
      data: { code: 404, message: 'Unable to access sensor IS999.' },
      id: message.id
    }));

    await expect(pending).rejects.toThrow('Unable to access sensor IS999.');
    await pending.catch((e: any) => expect(e.code).toBe(404));
  });

  it('rejects with a JmriError that carries the 409 delete conflict and forceDelete token', async () => {
    const message: any = { type: 'turnout', method: 'delete', data: { name: 'LT1' } };
    const pending = client.request(message, 1000);

    (client as any).handleMessage(JSON.stringify({
      type: 'error',
      data: { code: 409, message: 'In use.', forceDelete: 'tok123', conflict: ['Route R1'] },
      id: message.id
    }));

    const error: any = await pending.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(JmriError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('JmriError');
    expect(error.code).toBe(409);
    expect(error.forceDelete).toBe('tok123');
    expect(error.conflict).toEqual(['Route R1']);
  });

  it('matches an id-less throttle reply to a request that names the throttle as data.throttle', async () => {
    const message: any = { type: 'throttle', data: { throttle: 'c1-3', release: null } };
    const pending = client.request(message, 1000);

    (client as any).handleMessage(JSON.stringify({ type: 'throttle', data: { throttle: 'c1-3', release: null } }));

    const response: any = await pending;
    expect(response.data.throttle).toBe('c1-3');
  });

  it('still matches an id-less reply by type when the request names nothing', async () => {
    const message: any = { type: 'power', data: { state: 0, prefix: 'L' } };
    const pending = client.request(message, 1000);

    (client as any).handleMessage(JSON.stringify({ type: 'power', data: { name: 'LocoNet', state: 2 } }));

    const response: any = await pending;
    expect(response.data.state).toBe(2);
  });
});

describe('WebSocketClient in mock mode', () => {
  let client: WebSocketClient;

  beforeEach(() => {
    client = new WebSocketClient(mergeOptions({
      autoConnect: false,
      heartbeat: { enabled: false },
      mock: { enabled: true, responseDelay: 0 }
    }));
  });

  afterEach(async () => {
    await client.disconnect();
  });

  it('answers requests through the normal wire path, over a connected mock socket', async () => {
    await client.connect();
    expect(client.isConnected()).toBe(true);
    const response: any = await client.request({ type: 'turnout', data: { name: 'LT1' } } as any);
    expect(response.id).toEqual(expect.any(Number));
  });

  it('lets a second connect() wait for the attempt already under way', async () => {
    const first = client.connect();
    const second = client.connect();
    await Promise.all([first, second]);
    expect(client.isConnected()).toBe(true);
  });

  it('settles a connect() that disconnect() interrupts, without a stray open afterwards', async () => {
    const attempt = client.connect().catch((e: Error) => e);
    await client.disconnect();
    const result = await attempt;
    await new Promise(r => setTimeout(r, 20));
    expect(result).toBeInstanceOf(Error);
    expect(client.isConnected()).toBe(false);
  });

  it('answers a systemConnections request with a bare array, like JMRI', async () => {
    await client.connect();
    const connections = await client.requestList('systemConnections');
    expect(connections.length).toBeGreaterThan(0);
  });

  it('answers pings, so the heartbeat works in mock mode', async () => {
    await client.connect();
    const types: string[] = [];
    client.on('message:received', (m: any) => types.push(m.type));
    client.send({ type: 'ping' });
    await new Promise(r => setTimeout(r, 20));
    expect(types).toContain('pong');
  });

  it('reports the socket closing, as a real connection does', async () => {
    await client.connect();
    const closed = new Promise<string>(resolve => client.once('disconnected', resolve));
    await client.disconnect();
    expect(await closed).toMatch(/closed/i);
  });

  it('does not emit a reply as an unsolicited update, like real JMRI', async () => {
    await client.connect();
    const updates: any[] = [];
    client.on('update', (m: any) => updates.push(m));

    const response: any = await client.request({ type: 'turnout', data: { name: 'LT1' } } as any);

    expect(response.data.name).toBe('LT1');
    expect(updates).toEqual([]);
  });

  it('still reports the reply as a received message', async () => {
    await client.connect();
    const received: any[] = [];
    client.on('message:received', (m: any) => received.push(m));

    await client.request({ type: 'turnout', data: { name: 'LT1' } } as any);

    expect(received.map(m => m.type)).toEqual(['turnout']);
  });
});


describe('WebSocketClient.requestList', () => {
  let client: WebSocketClient;
  let sent: any[];

  beforeEach(() => {
    client = new WebSocketClient(mergeOptions({ autoConnect: false, heartbeat: { enabled: false } }));
    sent = [];
    jest.spyOn(client as any, 'send').mockImplementation((m: any) => { sent.push(m); });
  });

  it('unwraps a list of {type, data} elements into their payloads', async () => {
    const pending = client.requestList('sensor');
    const id = sent[0].id;

    (client as any).handleMessage(JSON.stringify({
      type: 'list',
      data: [
        { type: 'sensor', data: { name: 'IS1', state: 2 } },
        { type: 'sensor', data: { name: 'IS2', state: 4 } }
      ],
      id
    }));

    const sensors = await pending;
    expect(sent[0]).toMatchObject({ type: 'sensor', method: 'list' });
    expect(sent[0].data).toBeUndefined();
    expect(sensors.map(s => s.name)).toEqual(['IS1', 'IS2']);
  });

  it('unwraps a bare-array reply (systemConnections) into payloads', async () => {
    const pending = client.requestList('systemConnections');
    const id = sent[0].id;

    (client as any).handleMessage(JSON.stringify([
      { type: 'systemConnection', data: { name: 'LocoNet', prefix: 'L' }, id },
      { type: 'systemConnection', data: { name: 'Internal', prefix: 'I' }, id }
    ]));

    const connections = await pending;
    expect(connections.map(c => c.prefix)).toEqual(['L', 'I']);
  });

  it('sends a filtered list as a get with the filter in data, because JMRI ignores filters on list', async () => {
    const pending = client.requestList('roster', { group: 'Steam' });
    const id = sent[0].id;

    (client as any).handleMessage(JSON.stringify({ type: 'roster', data: [], id }));

    expect(await pending).toEqual([]);
    expect(sent[0]).toMatchObject({ type: 'roster', data: { group: 'Steam' } });
    expect(sent[0].method).toBeUndefined();
    expect(sent[0].params).toBeUndefined();
  });

  it('returns an empty list when JMRI sends no data', async () => {
    const pending = client.requestList('light', 1000);
    (client as any).handleMessage(JSON.stringify({ type: 'list', id: sent[0].id }));
    expect(await pending).toEqual([]);
  });
});

describe('WebSocketClient.request typing', () => {
  // Never called: these only have to compile (ts-jest type-checks this file).
  it('types requests and replies from the JMRI schemas', () => {
    const client = new WebSocketClient(mergeOptions({ autoConnect: false, heartbeat: { enabled: false } }));
    const neverRun = async () => {
      const reply = await client.request({ type: 'turnout', method: 'post', data: { name: 'LT1', state: 4 } });
      const state: 0 | 2 | 4 | 8 = reply.data.state;
      void state;

      // @ts-expect-error clients may not set a turnout to 8 (INCONSISTENT); the client schema only allows 0, 2, 4
      await client.request({ type: 'turnout', data: { name: 'LT1', state: 8 } });
      // @ts-expect-error a turnout request needs a name
      await client.request({ type: 'turnout', data: { state: 2 } });
    };
    expect(typeof neverRun).toBe('function');
  });
});

describe('WebSocketClient when reconnecting gives up', () => {
  it('settles to disconnected and says so', () => {
    const client = new WebSocketClient(mergeOptions({ autoConnect: false, heartbeat: { enabled: false } }));
    const failed = jest.fn();
    client.on('reconnectionFailed', failed);
    (client as any).stateManager.forceState('reconnecting');

    (client as any).reconnectionManager.emit('maxAttemptsReached', 3);

    expect(failed).toHaveBeenCalledWith(3);
    expect(client.getState()).toBe('disconnected');
  });
});
