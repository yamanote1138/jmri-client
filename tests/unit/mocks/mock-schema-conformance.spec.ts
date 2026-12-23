// Drives the real client in mock mode and checks, against JMRI's own schemas, every message the
// client sends and every reply the mock gives. If a mock drifts from JMRI, or the client sends
// something JMRI would not accept, this fails.

import { JmriClient } from '../../../src/client';
import { MockResponseManager } from '../../../src/mocks/mock-response-manager';
import { PowerState, TurnoutState, LightState, SensorState } from '../../../src/types/jmri-messages';
import { hasSchema, schemaErrors } from '../../helpers/jmri-schemas';

interface Exchange { request: any; reply: any }

describe('mock mode conforms to the JMRI schemas', () => {
  let client: JmriClient;
  const sent: any[] = [];
  const exchanges: Exchange[] = [];

  beforeAll(async () => {
    const original = MockResponseManager.prototype.getMockResponse;
    jest.spyOn(MockResponseManager.prototype, 'getMockResponse').mockImplementation(async function (this: MockResponseManager, message) {
      const reply = await original.call(this, JSON.parse(JSON.stringify(message)));
      exchanges.push({ request: JSON.parse(JSON.stringify(message)), reply: JSON.parse(JSON.stringify(reply)) });
      return reply;
    });

    client = new JmriClient({ autoConnect: false, heartbeat: { enabled: false }, mock: { enabled: true, responseDelay: 0 } });
    (client as any).wsClient.on('message:sent', (m: any) => sent.push(JSON.parse(JSON.stringify(m))));
    await client.connect();

    // Everything the public API can do
    await client.getSystemConnections();
    await client.getPower();
    await client.getPower('D');
    await client.setPower(PowerState.ON, 'D');
    await client.powerOff();
    await client.getRoster();
    await client.getRosterGroups();
    const groups = await client.getRosterGroups();
    await client.getRosterEntriesByGroup(groups[1].name);
    await client.listTurnouts();
    await client.getTurnout('LT1');
    await client.setTurnout('LT1', TurnoutState.THROWN);
    await client.listLights();
    await client.getLight('IL1');
    await client.setLight('IL1', LightState.ON);
    await client.listSensors();
    await client.getSensor('IS1');
    await client.setSensor('IS1', SensorState.ACTIVE);
    await client.listRoutes();
    await client.getRoute('IORTE1');
    await client.activateRoute('IORTE1');
    await client.toggleRoute('IORTE1');
    await client.listMemories();
    await client.getMemory('IMSHOWSTATE');
    await client.setMemory('IMSHOWCOMMAND', 'start');
    await client.setMemory('IMSHOWCOMMAND', null);
    const id = await client.acquireThrottle({ address: 3, isLongAddress: false, prefix: 'D' });
    await client.setThrottleSpeed(id, 0.5);
    await client.setThrottleDirection(id, false);
    await client.setThrottleFunction(id, 'F0', true);
    await client.setThrottleFunction(id, 'F29', true);
    await client.releaseThrottle(id);
  });

  afterAll(() => jest.restoreAllMocks());

  /** Each element of a list reply is a complete {type, data} message of its own */
  const payloads = (reply: any): Array<{ type: string; data: any }> => {
    const list = Array.isArray(reply.data) ? reply.data : [reply];
    return list.map((e: any) => ({ type: e.type, data: e.data }));
  };

  it('exercised every kind of message', () => {
    const types = new Set(exchanges.map(e => e.request.type));
    for (const t of ['power', 'systemConnections', 'roster', 'rosterGroup', 'turnout', 'light', 'sensor', 'route', 'memory', 'throttle']) {
      expect(types).toContain(t);
    }
  });

  it('sends only messages that JMRI accepts', () => {
    const problems: string[] = [];
    for (const m of sent) {
      if (m.data !== undefined && hasSchema('client', m.type)) {
        problems.push(...schemaErrors('client', m.type, m.data).map(e => `${m.type} ${m.method ?? 'get'}: ${e}`));
      }
    }
    expect(problems).toEqual([]);
  });

  it('answers with messages that match the server schemas', () => {
    const problems: string[] = [];
    for (const { request, reply } of exchanges) {
      if (!reply || reply.type === 'error') continue;
      for (const p of payloads(reply)) {
        if (!p.data || Object.keys(p.data).length === 0) continue;
        if (!hasSchema('server', p.type)) { problems.push(`no server schema for reply type "${p.type}" (request ${request.type})`); continue; }
        problems.push(...schemaErrors('server', p.type, p.data).map(e => `${request.type} -> ${p.type}: ${e}`));
      }
    }
    expect(problems).toEqual([]);
  });

  it('puts the filter where JMRI reads it and gets only that group back', async () => {
    const [group] = (await client.getRosterGroups()).filter(g => g.name !== 'All Entries');
    const roster = await client.getRosterEntriesByGroup(group.name);
    expect(roster.length).toBe(group.length);
    expect(roster.every(e => e.rosterGroups.includes(group.name))).toBe(true);
  });
});
