import { JmriError } from '../../../src/types/errors';
import { MemoryManager } from '../../../src/managers/memory-manager';
import { EventEmitter } from 'events';

jest.mock('../../../src/core/websocket-client');

describe('MemoryManager', () => {
  let manager: MemoryManager;
  let mockClient: any;

  beforeEach(() => {
    mockClient = new EventEmitter() as any;
    mockClient.request = jest.fn();
    mockClient.requestList = jest.fn();
    manager = new MemoryManager(mockClient as any);
  });

  const reply = (name: string, value: unknown) => ({ type: 'memory', data: { name, userName: null, comment: null, properties: [], value } });

  it('gets a memory value, cached under the system name', async () => {
    mockClient.request.mockResolvedValue(reply('IMSHOW', 'running'));

    expect(await manager.getMemory('show')).toBe('running');
    expect(mockClient.request).toHaveBeenCalledWith({ type: 'memory', data: { name: 'show' } });
    expect(manager.getMemoryValue('IMSHOW')).toBe('running');
  });

  it('sets a value with a post, and clears it with null', async () => {
    mockClient.request.mockResolvedValue(reply('IMCMD', 'start'));
    await manager.setMemory('IMCMD', 'start');
    expect(mockClient.request).toHaveBeenCalledWith({ type: 'memory', method: 'post', data: { name: 'IMCMD', value: 'start' } });
    expect(manager.getMemoryValue('IMCMD')).toBe('start');

    mockClient.request.mockResolvedValue(reply('IMCMD', null));
    await manager.setMemory('IMCMD', null);
    expect(mockClient.request).toHaveBeenLastCalledWith({ type: 'memory', method: 'post', data: { name: 'IMCMD', value: null } });
    expect(manager.getMemoryValue('IMCMD')).toBeNull();
  });

  it('emits memory:changed for changes JMRI sends, and not for an equal value', () => {
    const spy = jest.fn();
    manager.on('memory:changed', spy);

    mockClient.emit('update', reply('IMSHOW', 'lap 1'));
    mockClient.emit('update', reply('IMSHOW', 'lap 1'));
    mockClient.emit('update', reply('IMSHOW', 'lap 2'));

    expect(spy.mock.calls).toEqual([['IMSHOW', 'lap 1'], ['IMSHOW', 'lap 2']]);
  });

  it('compares object values by content', () => {
    const spy = jest.fn();
    manager.on('memory:changed', spy);

    mockClient.emit('update', reply('IMLOCO', { type: 'rosterEntry', name: 'CSX754' }));
    mockClient.emit('update', reply('IMLOCO', { type: 'rosterEntry', name: 'CSX754' }));

    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('keeps an empty (null) value, instead of treating it as missing', async () => {
    mockClient.request.mockResolvedValue(reply('IMEMPTY', null));
    expect(await manager.getMemory('IMEMPTY')).toBeNull();
    expect(manager.getCachedMemories().has('IMEMPTY')).toBe(true);
  });

  it('watches every memory: lists, then subscribes', async () => {
    mockClient.requestList.mockResolvedValue([reply('IMA', 'a').data, reply('IMB', null).data]);
    mockClient.request.mockImplementation(async (m: any) => reply(m.data.name, m.data.name === 'IMA' ? 'a' : null));

    const memories = await manager.watchMemories();

    expect(memories.map(m => m.name)).toEqual(['IMA', 'IMB']);
    expect(mockClient.request).toHaveBeenCalledTimes(2);
    expect(manager.getMemoryValue('IMA')).toBe('a');
  });

  it('rejects with JmriError for an unknown memory', async () => {
    mockClient.request.mockRejectedValue(new JmriError({ code: 404, message: 'not found' }));
    await expect(manager.getMemory('nope')).rejects.toMatchObject({ code: 404 });
  });
});
