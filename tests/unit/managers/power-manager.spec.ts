import { PowerManager } from '../../../src/managers/power-manager';
import { PowerState } from '../../../src/types/jmri-messages';
import { JmriClientError } from '../../../src/types/errors';
import { EventEmitter } from 'events';

jest.mock('../../../src/core/websocket-client');

describe('PowerManager', () => {
  let powerManager: PowerManager;
  let mockClient: any;

  /** JMRI answers a power post with the resulting state */
  const confirmRequests = () =>
    mockClient.request.mockImplementation(async (m: any) => ({ type: 'power', data: { state: m.data?.state } }));

  beforeEach(() => {
    mockClient = new EventEmitter() as any;
    mockClient.request = jest.fn();
    powerManager = new PowerManager(mockClient as any);
  });

  describe('getPower', () => {
    it('should request and return current power state', async () => {
      const response: any = {
        type: 'power',
        data: { state: PowerState.ON }
      };

      mockClient.request.mockResolvedValue(response);

      const state = await powerManager.getPower();

      expect(state).toBe(PowerState.ON);
      expect(mockClient.request).toHaveBeenCalledWith({
        type: 'power'
      });
    });

    it('should read a specific connection with just its prefix (no state, which would mean "set")', async () => {
      mockClient.request.mockResolvedValue({ type: 'power', data: { name: 'LocoNet', prefix: 'L', default: false, state: PowerState.ON } });

      const state = await powerManager.getPower('L');

      expect(state).toBe(PowerState.ON);
      expect(mockClient.request).toHaveBeenCalledWith({ type: 'power', data: { prefix: 'L' } });
    });

    it('should cache the power state', async () => {
      const response: any = {
        type: 'power',
        data: { state: PowerState.OFF }
      };

      mockClient.request.mockResolvedValue(response);

      await powerManager.getPower();
      const cached = powerManager.getCachedState();

      expect(cached).toBe(PowerState.OFF);
    });
  });

  describe('setPower', () => {
    it('should set power state', async () => {
      confirmRequests();

      await powerManager.setPower(PowerState.ON);

      expect(mockClient.request).toHaveBeenCalledWith({
        type: 'power',
        method: 'post',
        data: { state: PowerState.ON }
      });
    });

    it('should update cached state', async () => {
      confirmRequests();

      await powerManager.setPower(PowerState.ON);

      expect(powerManager.getCachedState()).toBe(PowerState.ON);
    });

    it('should emit power:changed event when state changes', async () => {
      confirmRequests();

      const spy = jest.fn();
      powerManager.on('power:changed', spy);

      await powerManager.setPower(PowerState.ON);

      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(PowerState.ON, undefined);
    });

    it('should not emit power:changed event if state has not changed', async () => {
      confirmRequests();

      // Set initial state
      await powerManager.setPower(PowerState.ON);

      const spy = jest.fn();
      powerManager.on('power:changed', spy);

      // Set to same state
      await powerManager.setPower(PowerState.ON);

      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('powerOn', () => {
    it('should set power to ON', async () => {
      confirmRequests();

      await powerManager.powerOn();

      expect(mockClient.request).toHaveBeenCalledWith({
        type: 'power',
        method: 'post',
        data: { state: PowerState.ON }
      });
    });
  });

  describe('powerOff', () => {
    it('should set power to OFF', async () => {
      confirmRequests();

      await powerManager.powerOff();

      expect(mockClient.request).toHaveBeenCalledWith({
        type: 'power',
        method: 'post',
        data: { state: PowerState.OFF }
      });
    });
  });

  describe('power updates', () => {
    it('should handle unsolicited power updates from JMRI', (done) => {
      powerManager.on('power:changed', (state) => {
        expect(state).toBe(PowerState.ON);
        done();
      });

      const message: any = {
        type: 'power',
        data: { state: PowerState.ON }
      };

      mockClient.emit('update', message);
    });

    it('should not emit event if state has not changed', () => {
      const spy = jest.fn();
      powerManager.on('power:changed', spy);

      // Set initial state
      const message1: any = {
        type: 'power',
        data: { state: PowerState.ON }
      };
      mockClient.emit('update', message1);

      expect(spy).toHaveBeenCalledTimes(1);

      // Same state again
      mockClient.emit('update', message1);

      // Should not emit again
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('should emit event when state changes', () => {
      const spy = jest.fn();
      powerManager.on('power:changed', spy);

      mockClient.emit('update', {
        type: 'power',
        data: { state: PowerState.ON }
      });

      mockClient.emit('update', {
        type: 'power',
        data: { state: PowerState.OFF }
      });

      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy).toHaveBeenNthCalledWith(1, PowerState.ON, undefined);
      expect(spy).toHaveBeenNthCalledWith(2, PowerState.OFF, undefined);
    });
  });

  describe('after a reconnect', () => {
    it('reads power again for each known connection and announces what changed meanwhile', async () => {
      mockClient.emit('update', { type: 'power', data: { prefix: 'D', default: true, state: PowerState.ON } });
      mockClient.emit('update', { type: 'power', data: { prefix: 'L', default: false, state: PowerState.ON } });
      mockClient.request.mockImplementation(async (m: any) => ({
        type: 'power',
        data: { prefix: m.data.prefix, default: m.data.prefix === 'D', state: m.data.prefix === 'L' ? PowerState.OFF : PowerState.ON }
      }));
      const spy = jest.fn();
      powerManager.on('power:changed', spy);

      mockClient.emit('reconnected');
      await new Promise(r => setImmediate(r));

      expect(mockClient.request).toHaveBeenCalledTimes(2);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(PowerState.OFF, 'L');
    });

    it('reports a failed refresh as an error', async () => {
      mockClient.emit('update', { type: 'power', data: { prefix: 'D', default: true, state: PowerState.ON } });
      mockClient.request.mockRejectedValue(new Error('timeout'));
      const errors: Error[] = [];
      powerManager.on('error', (e: Error) => errors.push(e));

      mockClient.emit('reconnected');
      await new Promise(r => setImmediate(r));

      expect(errors.map(e => e.message)).toEqual(['timeout']);
    });
  });

  describe('several connections', () => {
    it('keeps a state for each connection and reports which one changed', () => {
      const spy = jest.fn();
      powerManager.on('power:changed', spy);

      mockClient.emit('update', { type: 'power', data: { prefix: 'D', default: true, state: PowerState.ON } });
      mockClient.emit('update', { type: 'power', data: { prefix: 'L', default: false, state: PowerState.OFF } });

      expect(spy).toHaveBeenNthCalledWith(1, PowerState.ON, 'D');
      expect(spy).toHaveBeenNthCalledWith(2, PowerState.OFF, 'L');
      expect(powerManager.getCachedState()).toBe(PowerState.ON);
      expect(powerManager.getCachedState('L')).toBe(PowerState.OFF);
      expect(powerManager.getCachedState('X')).toBe(PowerState.UNKNOWN);
    });

    it('returns the state JMRI confirms, not the one requested', async () => {
      mockClient.request.mockResolvedValue({ type: 'power', data: { prefix: 'D', default: true, state: PowerState.UNKNOWN } });

      expect(await powerManager.setPower(PowerState.ON)).toBe(PowerState.UNKNOWN);
    });
  });

  describe('getCachedState', () => {
    it('should return UNKNOWN initially', () => {
      expect(powerManager.getCachedState()).toBe(PowerState.UNKNOWN);
    });

    it('should return cached state after update', async () => {
      mockClient.request.mockResolvedValue({
        type: 'power',
        data: { state: PowerState.ON }
      });

      await powerManager.getPower();

      expect(powerManager.getCachedState()).toBe(PowerState.ON);
    });
  });

  describe('UNKNOWN state handling', () => {
    it('should handle getPower returning UNKNOWN', async () => {
      mockClient.request.mockResolvedValue({
        type: 'power',
        data: { state: PowerState.UNKNOWN }
      });

      const state = await powerManager.getPower();
      expect(state).toBe(PowerState.UNKNOWN);
    });

    it('should emit power:changed when transitioning to UNKNOWN', (done) => {
      mockClient.request.mockResolvedValue({
        type: 'power',
        data: { state: PowerState.ON }
      });

      powerManager.on('power:changed', (state) => {
        if (state === PowerState.UNKNOWN) {
          done();
        }
      });

      // Set to ON first
      powerManager.getPower().then(() => {
        // Then transition to UNKNOWN via unsolicited update
        mockClient.emit('update', {
          type: 'power',
          data: { state: PowerState.UNKNOWN }
        });
      });
    });

    it('should emit power:changed when transitioning from UNKNOWN to ON', (done) => {
      powerManager.on('power:changed', (state) => {
        if (state === PowerState.ON) {
          done();
        }
      });

      // Starts as UNKNOWN, receive update to ON
      mockClient.emit('update', {
        type: 'power',
        data: { state: PowerState.ON }
      });
    });
  });
  describe('setPower settling', () => {
    it('waits for the real state when JMRI first answers UNKNOWN', async () => {
      mockClient.request.mockImplementation(async () => {
        setTimeout(() => mockClient.emit('update', { type: 'power', data: { state: PowerState.ON, prefix: 'D', default: true } }), 20);
        return { type: 'power', data: { state: PowerState.UNKNOWN, prefix: 'D', default: true } };
      });

      const state = await powerManager.setPower(PowerState.ON, 'D');

      expect(state).toBe(PowerState.ON);
    });

    it('uses a settled state that arrived before the reply', async () => {
      mockClient.request.mockImplementation(async () => {
        mockClient.emit('update', { type: 'power', data: { state: PowerState.OFF, prefix: 'D', default: true } });
        return { type: 'power', data: { state: PowerState.UNKNOWN, prefix: 'D', default: true } };
      });

      expect(await powerManager.setPower(PowerState.OFF, 'D')).toBe(PowerState.OFF);
    });

    it('ignores another connection settling', async () => {
      jest.useFakeTimers();
      try {
        mockClient.request.mockImplementation(async () => {
          setTimeout(() => mockClient.emit('update', { type: 'power', data: { state: PowerState.ON, prefix: 'L' } }), 10);
          return { type: 'power', data: { state: PowerState.UNKNOWN, prefix: 'D' } };
        });

        const pending = powerManager.setPower(PowerState.ON, 'D');
        await jest.advanceTimersByTimeAsync(4000);

        expect(await pending).toBe(PowerState.UNKNOWN);
      } finally {
        jest.useRealTimers();
      }
    });

    it('does not wait when JMRI answers with a settled state', async () => {
      confirmRequests();
      expect(await powerManager.setPower(PowerState.ON)).toBe(PowerState.ON);
    });

    it('turns a connection closed mid-request into a clear error', async () => {
      mockClient.request.mockRejectedValue(new JmriClientError('CONNECTION_LOST', 'Connection closed while a request was waiting for JMRI'));

      await expect(powerManager.setPower(PowerState.ON, 'L')).rejects.toMatchObject({
        code: 'CONNECTION_LOST',
        message: expect.stringContaining("connection 'L'")
      });
    });
  });

  describe('listPowerManagers', () => {
    it('joins power managers to system connections and marks known programmers', async () => {
      mockClient.requestList = jest.fn(async (type: string) => type === 'power'
        ? [
            { name: 'DCC-EX', prefix: 'D', state: PowerState.OFF, default: true },
            { name: 'LocoNet', prefix: 'L', state: PowerState.UNKNOWN, default: false }
          ]
        : [
            { name: 'DCC-EX', prefix: 'D', mfg: 'DCC-EX', description: null, connectionType: 'jmri.jmrix.dccpp.network.ConnectionConfig' },
            { name: 'LocoNet', prefix: 'L', mfg: 'Digitrax', description: null, connectionType: 'jmri.jmrix.loconet.pr4.ConnectionConfig' }
          ]);

      const managers = await powerManager.listPowerManagers();

      expect(managers).toEqual([
        { name: 'DCC-EX', prefix: 'D', state: PowerState.OFF, default: true, connectionType: 'jmri.jmrix.dccpp.network.ConnectionConfig' },
        { name: 'LocoNet', prefix: 'L', state: PowerState.UNKNOWN, default: false, connectionType: 'jmri.jmrix.loconet.pr4.ConnectionConfig', powerCapable: false }
      ]);
    });

    it('leaves powerCapable undefined when the connection type is unknown', async () => {
      mockClient.requestList = jest.fn(async (type: string) => type === 'power'
        ? [{ name: 'X', prefix: 'X', state: PowerState.OFF, default: false }]
        : []);

      const [info] = await powerManager.listPowerManagers();

      expect('powerCapable' in info).toBe(false);
    });
  });
});
