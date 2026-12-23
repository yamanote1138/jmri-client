import { RosterManager } from '../../../src/managers/roster-manager';
import type { RosterEntry } from '../../../src/types/jmri-messages';

describe('RosterManager', () => {
  let rosterManager: RosterManager;
  let mockClient: any;

  const entry = (fields: Partial<RosterEntry> & Pick<RosterEntry, 'name' | 'address'>): RosterEntry => ({
    isLongAddress: true,
    road: '',
    number: '',
    mfg: '',
    model: '',
    decoderModel: '',
    decoderFamily: '',
    maxSpeedPct: 100,
    shuntingFunction: null,
    owner: '',
    dateModified: null,
    comment: '',
    icon: null,
    image: null,
    functionKeys: [],
    rosterGroups: [],
    attributes: [],
    ...fields
  });

  const mockRosterData: RosterEntry[] = [
    entry({ name: 'Big Boy', address: '3985', road: 'UP', model: '4-8-8-4' }),
    entry({ name: 'Diesel', address: '754', road: 'CSX' }),
    entry({ name: 'Switcher', address: '10', isLongAddress: false })
  ];

  beforeEach(() => {
    mockClient = { requestList: jest.fn() };
    rosterManager = new RosterManager(mockClient);
  });

  describe('getRoster', () => {
    it('should fetch and return all roster entries', async () => {
      mockClient.requestList.mockResolvedValue(mockRosterData);

      const roster = await rosterManager.getRoster();

      expect(roster).toHaveLength(3);
      expect(roster[0].name).toBe('Big Boy');
      expect(mockClient.requestList).toHaveBeenCalledWith('roster');
    });

    it('should ask JMRI every time rather than serve a cache', async () => {
      mockClient.requestList.mockResolvedValueOnce(mockRosterData);
      mockClient.requestList.mockResolvedValueOnce([mockRosterData[0]]);

      expect(await rosterManager.getRoster()).toHaveLength(3);
      expect(await rosterManager.getRoster()).toHaveLength(1);
    });
  });

  describe('getRosterEntryByName', () => {
    it('asks JMRI for the name and returns the match', async () => {
      mockClient.requestList.mockResolvedValue([mockRosterData[1]]);

      expect((await rosterManager.getRosterEntryByName('Diesel'))?.name).toBe('Diesel');
      expect(mockClient.requestList).toHaveBeenCalledWith('roster', { name: 'Diesel' });
    });

    it('returns undefined when nothing matches', async () => {
      mockClient.requestList.mockResolvedValue([]);

      expect(await rosterManager.getRosterEntryByName('NonExistent')).toBeUndefined();
    });
  });

  describe('getRosterEntryByAddress', () => {
    it('sends the address as a string, from a number or a string', async () => {
      mockClient.requestList.mockResolvedValue([mockRosterData[2]]);

      expect((await rosterManager.getRosterEntryByAddress(10))?.name).toBe('Switcher');
      expect(mockClient.requestList).toHaveBeenCalledWith('roster', { address: '10' });

      await rosterManager.getRosterEntryByAddress('754');
      expect(mockClient.requestList).toHaveBeenLastCalledWith('roster', { address: '754' });
    });

    it('returns undefined when nothing matches', async () => {
      mockClient.requestList.mockResolvedValue([]);

      expect(await rosterManager.getRosterEntryByAddress(9999)).toBeUndefined();
    });
  });

  describe('groups', () => {
    it('lists roster groups', async () => {
      mockClient.requestList.mockResolvedValue([{ name: 'locos', length: 3 }]);

      expect(await rosterManager.getRosterGroups()).toEqual([{ name: 'locos', length: 3 }]);
      expect(mockClient.requestList).toHaveBeenCalledWith('rosterGroup');
    });

    it('filters entries by group through JMRI', async () => {
      mockClient.requestList.mockResolvedValue([mockRosterData[0]]);

      await rosterManager.getRosterEntriesByGroup('steam');
      expect(mockClient.requestList).toHaveBeenCalledWith('roster', { group: 'steam' });
    });
  });
});
