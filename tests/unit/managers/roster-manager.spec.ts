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

    it('should cache roster entries', async () => {
      mockClient.requestList.mockResolvedValue(mockRosterData);

      await rosterManager.getRoster();

      expect(rosterManager.getCachedRoster()).toHaveLength(3);
    });

    it('should replace the cache on refresh rather than accumulate', async () => {
      mockClient.requestList.mockResolvedValueOnce(mockRosterData);
      await rosterManager.getRoster();
      mockClient.requestList.mockResolvedValueOnce([mockRosterData[0]]);
      await rosterManager.getRoster();

      expect(rosterManager.getCachedRoster().map(e => e.name)).toEqual(['Big Boy']);
    });
  });

  describe('getRosterEntryByName', () => {
    beforeEach(async () => {
      mockClient.requestList.mockResolvedValue(mockRosterData);
      await rosterManager.getRoster();
    });

    it('should return entry by exact name', async () => {
      const found = await rosterManager.getRosterEntryByName('Big Boy');

      expect(found?.name).toBe('Big Boy');
      expect(found?.address).toBe('3985');
    });

    it('should return undefined for non-existent name', async () => {
      expect(await rosterManager.getRosterEntryByName('NonExistent')).toBeUndefined();
    });

    it('should fetch roster if cache is empty', async () => {
      const freshManager = new RosterManager(mockClient);
      mockClient.requestList.mockClear();
      mockClient.requestList.mockResolvedValue(mockRosterData);

      const found = await freshManager.getRosterEntryByName('Diesel');

      expect(found).toBeDefined();
      expect(mockClient.requestList).toHaveBeenCalledTimes(1);
    });
  });

  describe('getRosterEntryByAddress', () => {
    beforeEach(async () => {
      mockClient.requestList.mockResolvedValue(mockRosterData);
      await rosterManager.getRoster();
    });

    it('should return entry by address string', async () => {
      expect((await rosterManager.getRosterEntryByAddress('754'))?.name).toBe('Diesel');
    });

    it('should return entry by address number', async () => {
      expect((await rosterManager.getRosterEntryByAddress(10))?.name).toBe('Switcher');
    });

    it('should return undefined for non-existent address', async () => {
      expect(await rosterManager.getRosterEntryByAddress(9999)).toBeUndefined();
    });
  });

  describe('searchRoster', () => {
    beforeEach(async () => {
      mockClient.requestList.mockResolvedValue(mockRosterData);
      await rosterManager.getRoster();
    });

    it('should search by partial name match', async () => {
      expect((await rosterManager.searchRoster('Big')).map(e => e.name)).toEqual(['Big Boy']);
    });

    it('should search by address', async () => {
      expect((await rosterManager.searchRoster('754')).map(e => e.name)).toEqual(['Diesel']);
    });

    it('should search by road', async () => {
      expect((await rosterManager.searchRoster('UP')).map(e => e.name)).toEqual(['Big Boy']);
    });

    it('should be case insensitive', async () => {
      expect((await rosterManager.searchRoster('big boy')).map(e => e.name)).toEqual(['Big Boy']);
    });

    it('should return multiple matches', async () => {
      expect((await rosterManager.searchRoster('e')).length).toBeGreaterThan(1);
    });

    it('should return empty array for no matches', async () => {
      expect(await rosterManager.searchRoster('zzz')).toEqual([]);
    });
  });

  describe('getCachedRoster', () => {
    it('should return empty array when cache is empty', () => {
      expect(rosterManager.getCachedRoster()).toEqual([]);
    });

    it('should return cached entries without network request', async () => {
      mockClient.requestList.mockResolvedValue(mockRosterData);
      await rosterManager.getRoster();
      mockClient.requestList.mockClear();

      expect(rosterManager.getCachedRoster()).toHaveLength(3);
      expect(mockClient.requestList).not.toHaveBeenCalled();
    });
  });

  describe('clearCache', () => {
    it('should clear cached roster entries', async () => {
      mockClient.requestList.mockResolvedValue(mockRosterData);
      await rosterManager.getRoster();
      expect(rosterManager.getCachedRoster()).toHaveLength(3);

      rosterManager.clearCache();

      expect(rosterManager.getCachedRoster()).toEqual([]);
    });
  });

  describe('getRosterGroups', () => {
    it('should fetch and return all roster groups', async () => {
      mockClient.requestList.mockResolvedValue([
        { name: 'locos', length: 3 },
        { name: 'trams', length: 2 }
      ]);

      const groups = await rosterManager.getRosterGroups();

      expect(groups.map(g => [g.name, g.length])).toEqual([['locos', 3], ['trams', 2]]);
      expect(mockClient.requestList).toHaveBeenCalledWith('rosterGroup');
    });
  });

  describe('getRosterEntriesByGroup', () => {
    const inGroups = (e: RosterEntry, rosterGroups: string[]): RosterEntry => ({ ...e, rosterGroups });
    const grouped = [
      inGroups(mockRosterData[0], ['locos']),
      inGroups(mockRosterData[1], ['locos', 'favorites']),
      inGroups(mockRosterData[2], ['trams'])
    ];

    it('should send the group filter in data, where the schema says JMRI reads it', async () => {
      mockClient.requestList.mockResolvedValue([grouped[0], grouped[1]]);

      await rosterManager.getRosterEntriesByGroup('locos');

      expect(mockClient.requestList).toHaveBeenCalledWith('roster', { group: 'locos' });
    });

    it('should filter by rosterGroups itself, because JMRI 5.19 returns the whole roster whatever the filter', async () => {
      mockClient.requestList.mockResolvedValue(grouped);

      const entries = await rosterManager.getRosterEntriesByGroup('locos');

      expect(entries.map(e => e.name)).toEqual(['Big Boy', 'Diesel']);
    });

    it('should return every entry for the virtual "All Entries" group', async () => {
      mockClient.requestList.mockResolvedValue(grouped);

      expect(await rosterManager.getRosterEntriesByGroup('All Entries')).toHaveLength(3);
    });

    it('should return empty array when group has no entries', async () => {
      mockClient.requestList.mockResolvedValue(grouped);

      expect(await rosterManager.getRosterEntriesByGroup('empty-group')).toEqual([]);
    });
  });
});
