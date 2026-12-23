import { RouteManager } from '../../../src/managers/route-manager';
import { RouteState } from '../../../src/types/jmri-messages';
import { EventEmitter } from 'events';

jest.mock('../../../src/core/websocket-client');

describe('RouteManager', () => {
  let manager: RouteManager;
  let mockClient: any;

  beforeEach(() => {
    mockClient = new EventEmitter() as any;
    mockClient.request = jest.fn();
    mockClient.requestList = jest.fn();
    manager = new RouteManager(mockClient as any);
  });

  const reply = (name: string, state: number) => ({ type: 'route', data: { name, userName: null, comment: null, properties: [], state } });

  it('gets a route state', async () => {
    mockClient.request.mockResolvedValue(reply('IORTE1', RouteState.INACTIVE));
    expect(await manager.getRoute('IORTE1')).toBe(RouteState.INACTIVE);
  });

  it('sets a route with state 2', async () => {
    mockClient.request.mockResolvedValue(reply('IORTE1', RouteState.ACTIVE));
    await manager.activateRoute('IORTE1');
    expect(mockClient.request).toHaveBeenCalledWith({ type: 'route', method: 'post', data: { name: 'IORTE1', state: 2 } });
    expect(manager.getRouteState('IORTE1')).toBe(RouteState.ACTIVE);
  });

  it('toggles a route with state 8, which JMRI reads as "toggle" in a request', async () => {
    mockClient.request.mockResolvedValue(reply('IORTE1', RouteState.INACTIVE));
    await manager.toggleRoute('IORTE1');
    expect(mockClient.request).toHaveBeenCalledWith({ type: 'route', method: 'post', data: { name: 'IORTE1', state: 8 } });
    expect(manager.getRouteState('IORTE1')).toBe(RouteState.INACTIVE);
  });

  it('emits route:changed for changes JMRI sends', () => {
    const spy = jest.fn();
    manager.on('route:changed', spy);
    mockClient.emit('update', reply('IORTE1', RouteState.ACTIVE));
    expect(spy).toHaveBeenCalledWith('IORTE1', RouteState.ACTIVE);
  });
});
