/**
 * Mock data for JMRI responses, used for testing and demo mode.
 *
 * Every value is typed with the generated JMRI schema types, so a missing or misspelled field
 * fails the build, and tests/unit/mocks/mock-schema-conformance.spec.ts checks the replies built
 * from it against the JMRI JSON schemas themselves.
 */

import type { HelloServer } from '../generated/util/hello-server.js';
import type { SystemConnectionServer } from '../generated/util/systemConnection-server.js';
import type { RosterEntryServer } from '../generated/roster/rosterEntry-server.js';
import type { TurnoutServer } from '../generated/turnout/turnout-server.js';
import type { LightServer } from '../generated/light/light-server.js';
import type { SensorServer } from '../generated/sensor/sensor-server.js';
import type { RouteServer } from '../generated/route/route-server.js';
import type { MemoryServer } from '../generated/memory/memory-server.js';

type FunctionKeyDef = RosterEntryServer['functionKeys'][number];

/** A function key: a label makes it a named key; the unlabelled ones are momentary unless lockable */
const fn = (n: number, label: string | null, lockable: boolean): FunctionKeyDef =>
  ({ name: `F${n}`, label, lockable, icon: null, selectedIcon: null });

const rosterEntry = (fields: Pick<RosterEntryServer, 'name' | 'address' | 'road' | 'number' | 'mfg' | 'decoderModel' | 'decoderFamily' | 'model' | 'comment' | 'functionKeys'> & { group: string }): RosterEntryServer => {
  const { group, ...entry } = fields;
  return {
    ...entry,
    isLongAddress: true,
    maxSpeedPct: 100,
    image: null,
    icon: `/roster/${entry.name}/icon`,
    shuntingFunction: '',
    owner: '',
    dateModified: '2026-02-10T00:00:00.000+00:00',
    attributes: [{ name: `RosterGroup:${group}`, value: 'yes' }],
    rosterGroups: [group]
  };
};

/** Internal-style named bean fields shared by turnouts, lights and sensors */
const bean = { comment: null, properties: [] };

const hello: HelloServer = {
  JMRI: '5.19.2',
  json: '5.6.0',
  version: 'v5',
  heartbeat: 13500,
  railroad: 'Demo Railroad',
  node: 'jmri-server',
  activeProfile: 'Demo Profile'
};

const connections: SystemConnectionServer[] = [
  { name: 'DCC-EX', prefix: 'D', mfg: 'DCC-EX', description: 'Mock DCC-EX connection', connectionType: 'jmri.jmrix.dccpp.network.ConnectionConfig' },
  { name: 'Internal', prefix: 'I', mfg: null, description: null }
];

const roster: RosterEntryServer[] = [
  rosterEntry({
    name: 'CSX754', address: '754', road: 'CSX', number: '754', mfg: 'Athearn', decoderModel: 'DH163D',
    decoderFamily: 'Digitrax DH163', model: 'GP38-2', comment: 'Blue and yellow scheme', group: 'diesels',
    functionKeys: [fn(0, 'Headlight', true), fn(1, 'Bell', true), fn(2, 'Horn', false), fn(3, null, false), fn(4, 'Dynamic Brake', true), fn(5, null, false)]
  }),
  rosterEntry({
    name: 'UP3985', address: '3985', road: 'Union Pacific', number: '3985', mfg: 'Rivarossi', decoderModel: 'Sound decoder',
    decoderFamily: 'ESU LokSound', model: 'Challenger 4-6-6-4', comment: 'Steam locomotive', group: 'steam',
    functionKeys: [fn(0, 'Headlight', true), fn(1, 'Bell', true), fn(2, 'Whistle', false), fn(3, 'Steam', true), fn(4, null, false)]
  }),
  rosterEntry({
    name: 'BNSF5240', address: '5240', road: 'BNSF', number: '5240', mfg: 'Kato', decoderModel: 'DCC Sound',
    decoderFamily: 'Kato', model: 'SD40-2', comment: 'Heritage II paint', group: 'diesels',
    functionKeys: [fn(0, 'Headlight', true), fn(1, 'Bell', true), fn(2, 'Horn', false), fn(3, 'Dynamic Brake', true), fn(4, null, false), fn(5, 'Mars Light', true)]
  })
];

/** DIRECT, ONESENSOR and TWOSENSOR feedback, as the numbers JMRI's turnout schema carries */
const turnoutFeedback = { feedbackMode: 1, feedbackModes: [1, 16, 32], inverted: false, sensor: [null, null] as [null, null] };

const turnouts: TurnoutServer[] = [
  { name: 'LT1', userName: 'Main Diverge', ...bean, ...turnoutFeedback, state: 2 },
  { name: 'LT2', userName: 'Yard Lead', ...bean, ...turnoutFeedback, state: 2 },
  { name: 'LT3', userName: 'Siding Entry', ...bean, ...turnoutFeedback, state: 4 }
];

const lights: LightServer[] = [
  { name: 'IL1', userName: 'Yard Light', ...bean, state: 4 },
  { name: 'IL2', userName: 'Platform Light', ...bean, state: 4 },
  { name: 'IL3', userName: 'Signal Lamp', ...bean, state: 2 }
];

const sensors: SensorServer[] = [
  { name: 'IS1', userName: 'Block 1 Occupancy', ...bean, inverted: false, state: 4 },
  { name: 'IS2', userName: 'Block 2 Occupancy', ...bean, inverted: false, state: 2 },
  { name: 'IS3', userName: 'Yard Button', ...bean, inverted: true, state: 4 }
];

const routes: RouteServer[] = [
  { name: 'IORTE1', userName: 'Main Loop', ...bean, state: 4 },
  { name: 'IORTE2', userName: 'Yard Lead', ...bean, state: 4 }
];

const memories: MemoryServer[] = [
  { name: 'IMSHOWSTATE', userName: 'show-state', ...bean, value: 'idle' },
  { name: 'IMSHOWCOMMAND', userName: 'show-command', ...bean, value: null }
];

export const mockData = {
  hello,
  systemConnection: { list: connections },
  roster: { list: roster },
  turnout: { list: turnouts },
  light: { list: lights },
  sensor: { list: sensors },
  route: { list: routes },
  memory: { list: memories }
} as const;
