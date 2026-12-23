import { SystemConnectionsManager } from '../../../src/managers/system-connections-manager';

describe('SystemConnectionsManager', () => {
  it('lists connections via the systemConnections list request', async () => {
    const connections = [
      { name: 'LocoNet', prefix: 'L', mfg: 'Digitrax', description: null },
      { name: 'Internal', prefix: 'I', mfg: null, description: null }
    ];
    const mockClient: any = { requestList: jest.fn().mockResolvedValue(connections) };

    const manager = new SystemConnectionsManager(mockClient);

    expect(await manager.getSystemConnections()).toEqual(connections);
    expect(mockClient.requestList).toHaveBeenCalledWith('systemConnections');
  });
});
