import { ThrottleManager } from '../../../src/managers/throttle-manager';
import { EventEmitter } from 'events';

jest.mock('../../../src/core/websocket-client');

describe('ThrottleManager', () => {
  let throttleManager: ThrottleManager;
  let mockClient: any;

  beforeEach(() => {
    mockClient = new EventEmitter() as any;
    mockClient.request = jest.fn();
    mockClient.send = jest.fn();
    throttleManager = new ThrottleManager(mockClient as any);
  });

  const echo = (data: object) => mockClient.emit('update', { type: 'throttle', data: { throttle: 'CSX754', ...data } });

  describe('acquireThrottle', () => {
    it('should acquire throttle and return ID', async () => {
      const response: any = {
        type: 'throttle',
        data: {
          throttle: 'CSX754',
          address: 754
        }
      };

      mockClient.request.mockResolvedValue(response);

      const throttleId = await throttleManager.acquireThrottle({ address: 754 });

      expect(throttleId).toBe('CSX754');
      expect(mockClient.request).toHaveBeenCalledWith({
        type: 'throttle',
        data: {
          address: 754,
          name: expect.stringContaining('jmri-client')
        }
      });
    });

    it('should initialize throttle state', async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });

      const throttleId = await throttleManager.acquireThrottle({ address: 754 });
      const state = throttleManager.getThrottleState(throttleId);

      expect(state).toBeDefined();
      expect(state?.id).toBe('CSX754');
      expect(state?.address).toBe(754);
      expect(state?.speed).toBe(0);
      expect(state?.forward).toBe(true);
      expect(state?.acquired).toBe(true);
    });

    it('should emit throttle:acquired event', (done) => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });

      throttleManager.on('throttle:acquired', (id) => {
        expect(id).toBe('CSX754');
        done();
      });

      throttleManager.acquireThrottle({ address: 754 });
    });

    it('should use generated ID if no throttle ID returned', async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { address: 754 }
      });

      const throttleId = await throttleManager.acquireThrottle({ address: 754 });

      // Should get a generated ID that includes the address
      expect(throttleId).toContain('754');
      expect(throttleId).toContain('jmri-client');
    });
  });

  describe('acquireThrottle state from the reply', () => {
    it('starts from the speed, direction and functions JMRI reports', async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754, speed: 0.4, forward: false, F0: true, F1: false, F5: true }
      });

      const id = await throttleManager.acquireThrottle({ address: 754 });
      const state = throttleManager.getThrottleState(id)!;

      expect(state.speed).toBe(0.4);
      expect(state.forward).toBe(false);
      expect(state.functions.get('F0')).toBe(true);
      expect(state.functions.get('F1')).toBe(false);
      expect(state.functions.get('F5')).toBe(true);
    });

    it('returns the existing throttle when the address is already acquired', async () => {
      mockClient.request.mockResolvedValue({ type: 'throttle', data: { throttle: 'CSX754', address: 754 } });

      const first = await throttleManager.acquireThrottle({ address: 754 });
      const second = await throttleManager.acquireThrottle({ address: 754 });

      expect(second).toBe(first);
      expect(mockClient.request).toHaveBeenCalledTimes(1);
    });

    it('lets two simultaneous requests for one locomotive share a single acquisition', async () => {
      let answer!: (v: any) => void;
      mockClient.request.mockReturnValue(new Promise(resolve => { answer = resolve; }));

      const first = throttleManager.acquireThrottle({ address: 3 });
      const second = throttleManager.acquireThrottle({ address: 3 });
      answer({ type: 'throttle', data: { throttle: 'T3', address: 3 } });

      expect(await first).toBe('T3');
      expect(await second).toBe('T3');
      expect(mockClient.request).toHaveBeenCalledTimes(1);
    });

    it('does not take a throttle on a named connection for a request for the default connection', async () => {
      mockClient.request
        .mockResolvedValueOnce({ type: 'throttle', data: { throttle: 'ON-L', address: 3, prefix: 'L' } })
        .mockResolvedValueOnce({ type: 'throttle', data: { throttle: 'ON-DEFAULT', address: 3, prefix: 'D' } });

      await throttleManager.acquireThrottle({ address: 3, prefix: 'L' });
      const other = await throttleManager.acquireThrottle({ address: 3 });

      expect(other).toBe('ON-DEFAULT');
      expect(mockClient.request).toHaveBeenCalledTimes(2);
    });

    it('acquires again after a release', async () => {
      mockClient.request.mockResolvedValue({ type: 'throttle', data: { throttle: 'T3', address: 3 } });
      const id = await throttleManager.acquireThrottle({ address: 3 });
      await throttleManager.releaseThrottle(id);
      await throttleManager.acquireThrottle({ address: 3 });

      expect(mockClient.request).toHaveBeenCalledTimes(3); // acquire, release, acquire
    });

    it('treats the same address on another connection as a different throttle', async () => {
      mockClient.request
        .mockResolvedValueOnce({ type: 'throttle', data: { throttle: 'A', address: 3, prefix: 'D' } })
        .mockResolvedValueOnce({ type: 'throttle', data: { throttle: 'B', address: 3, prefix: 'L' } });

      await throttleManager.acquireThrottle({ address: 3, prefix: 'D' });
      await throttleManager.acquireThrottle({ address: 3, prefix: 'L' });

      expect(throttleManager.getThrottleByAddress(3, 'D')?.id).toBe('A');
      expect(throttleManager.getThrottleByAddress(3, 'L')?.id).toBe('B');
      expect(throttleManager.getThrottleByAddress(3)?.id).toBe('A');
      expect(throttleManager.getThrottleByAddress(99)).toBeUndefined();
    });
  });

  describe('releaseThrottle', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });
      await throttleManager.acquireThrottle({ address: 754 });
    });

    it('should release throttle', async () => {
      mockClient.request.mockResolvedValue({});

      await throttleManager.releaseThrottle('CSX754');

      expect(mockClient.request).toHaveBeenCalledWith({
        type: 'throttle',
        data: {
          throttle: 'CSX754',
          release: null
        }
      });
    });

    it('should remove throttle from tracking', async () => {
      mockClient.request.mockResolvedValue({});

      await throttleManager.releaseThrottle('CSX754');

      const state = throttleManager.getThrottleState('CSX754');
      expect(state).toBeUndefined();
    });

    it('should emit throttle:released event', (done) => {
      mockClient.request.mockResolvedValue({});

      throttleManager.on('throttle:released', (id) => {
        expect(id).toBe('CSX754');
        done();
      });

      throttleManager.releaseThrottle('CSX754');
    });

    it('should throw error for non-existent throttle', async () => {
      await expect(
        throttleManager.releaseThrottle('NonExistent')
      ).rejects.toThrow('Throttle not found');
    });
  });

  describe('setSpeed', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });
      await throttleManager.acquireThrottle({ address: 754 });
    });

    it('should set throttle speed', async () => {
      await throttleManager.setSpeed('CSX754', 0.5);

      expect(mockClient.send).toHaveBeenCalledWith({
        type: 'throttle',
        data: {
          throttle: 'CSX754',
          speed: 0.5
        }
      });
    });

    it('should leave state alone until JMRI confirms the change', async () => {
      const updates: any[] = [];
      throttleManager.on('throttle:updated', (...args) => updates.push(args));

      await throttleManager.setSpeed('CSX754', 0.75);
      expect(throttleManager.getThrottleState('CSX754')?.speed).toBe(0);
      expect(updates).toEqual([]);

      echo({ speed: 0.7142857 });
      expect(throttleManager.getThrottleState('CSX754')?.speed).toBe(0.7142857);
      expect(updates).toEqual([['CSX754', expect.objectContaining({ speed: 0.7142857 })]]);
    });

    it('should throw error for invalid speed', async () => {
      await expect(
        throttleManager.setSpeed('CSX754', -0.1)
      ).rejects.toThrow('Invalid speed');

      await expect(
        throttleManager.setSpeed('CSX754', 1.5)
      ).rejects.toThrow('Invalid speed');
    });

    it('should throw error for non-existent throttle', async () => {
      await expect(
        throttleManager.setSpeed('NonExistent', 0.5)
      ).rejects.toMatchObject({ name: 'JmriClientError', code: 'THROTTLE_NOT_FOUND' });
    });
  });

  describe('setDirection', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });
      await throttleManager.acquireThrottle({ address: 754 });
    });

    it('should set throttle direction forward', async () => {
      await throttleManager.setDirection('CSX754', true);

      expect(mockClient.send).toHaveBeenCalledWith({
        type: 'throttle',
        data: {
          throttle: 'CSX754',
          forward: true
        }
      });
    });

    it('should take the new direction from JMRI\'s confirmation', async () => {
      await throttleManager.setDirection('CSX754', false);
      expect(throttleManager.getThrottleState('CSX754')?.forward).toBe(true);

      echo({ forward: false });
      expect(throttleManager.getThrottleState('CSX754')?.forward).toBe(false);
    });

    it('should throw error for non-existent throttle', async () => {
      await expect(
        throttleManager.setDirection('NonExistent', true)
      ).rejects.toThrow('Throttle not found');
    });
  });

  describe('setFunction', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });
      await throttleManager.acquireThrottle({ address: 754 });
    });

    it('should set throttle function', async () => {
      await throttleManager.setFunction('CSX754', 'F0', true);

      expect(mockClient.send).toHaveBeenCalledWith({
        type: 'throttle',
        data: {
          throttle: 'CSX754',
          F0: true
        }
      });
    });

    it('should take function states from JMRI\'s confirmation', async () => {
      await throttleManager.setFunction('CSX754', 'F2', true);
      expect(throttleManager.getThrottleState('CSX754')?.functions.get('F2')).toBeUndefined();

      echo({ F2: true });
      expect(throttleManager.getThrottleState('CSX754')?.functions.get('F2')).toBe(true);
    });

    it('should send function keys F0 and F28', async () => {
      await throttleManager.setFunction('CSX754', 'F0', true);
      await throttleManager.setFunction('CSX754', 'F28', true);

      expect(mockClient.send).toHaveBeenCalledWith({ type: 'throttle', data: { throttle: 'CSX754', F28: true } });
    });

    it('should throw error for invalid function key', async () => {
      await expect(
        throttleManager.setFunction('CSX754', 'F85' as any, true)
      ).rejects.toThrow('Invalid function key');
    });

    it('should accept function keys up to F84 (the schema maximum, used by TMCC)', async () => {
      await throttleManager.setFunction('CSX754', 'F84', true);

      expect(mockClient.send).toHaveBeenCalledWith({ type: 'throttle', data: { throttle: 'CSX754', F84: true } });
    });

    it('should throw error for non-existent throttle', async () => {
      await expect(
        throttleManager.setFunction('NonExistent', 'F0', true)
      ).rejects.toThrow('Throttle not found');
    });
  });

  describe('idle', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });
      await throttleManager.acquireThrottle({ address: 754 });
    });

    it('should set speed to 0', async () => {
      await throttleManager.idle('CSX754');

      const state = throttleManager.getThrottleState('CSX754');
      expect(state?.speed).toBe(0);
    });
  });

  describe('releaseThrottle with brakeMs', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754, speed: 0.8 }
      });
      await throttleManager.acquireThrottle({ address: 754 });
    });

    const speedsSent = () =>
      mockClient.send.mock.calls.map((c: any[]) => c[0].data.speed).filter((v: any) => v !== undefined);

    it('steps the speed down in a straight line to zero, then releases', async () => {
      await throttleManager.releaseThrottle('CSX754', { brakeMs: 40, brakeStepMs: 10 });

      const speeds = speedsSent();
      expect(speeds[speeds.length - 1]).toBe(0);
      expect(speeds.length).toBe(4);
      expect(speeds[0]).toBeCloseTo(0.6);
      expect(speeds[1]).toBeCloseTo(0.4);
      expect(speeds[2]).toBeCloseTo(0.2);
      expect(throttleManager.getThrottleState('CSX754')).toBeUndefined();
      expect(mockClient.request).toHaveBeenLastCalledWith({ type: 'throttle', data: { throttle: 'CSX754', release: null } });
    });

    it('releases at once when the throttle is already stopped', async () => {
      mockClient.emit('update', { type: 'throttle', data: { throttle: 'CSX754', speed: 0 } });

      await throttleManager.releaseThrottle('CSX754', { brakeMs: 40, brakeStepMs: 10 });

      expect(speedsSent()).toEqual([]);
    });

    it('still releases when braking fails', async () => {
      mockClient.send.mockImplementation(() => { throw new Error('socket gone'); });

      await throttleManager.releaseThrottle('CSX754', { brakeMs: 40, brakeStepMs: 10 });

      expect(mockClient.request).toHaveBeenLastCalledWith({ type: 'throttle', data: { throttle: 'CSX754', release: null } });
    });

    it('does not brake without brakeMs', async () => {
      await throttleManager.releaseThrottle('CSX754');

      expect(speedsSent()).toEqual([]);
    });

    it('brakes each throttle in releaseAllThrottles', async () => {
      await throttleManager.releaseAllThrottles({ brakeMs: 20, brakeStepMs: 10 });

      expect(speedsSent().pop()).toBe(0);
      expect(throttleManager.getThrottleIds()).toEqual([]);
    });
  });

  describe('getThrottleIds', () => {
    it('should return all throttle IDs', async () => {
      mockClient.request.mockResolvedValueOnce({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      }).mockResolvedValueOnce({
        type: 'throttle',
        data: { throttle: 'UP3985', address: 3985 }
      });

      await throttleManager.acquireThrottle({ address: 754 });
      await throttleManager.acquireThrottle({ address: 3985 });

      const ids = throttleManager.getThrottleIds();

      expect(ids).toHaveLength(2);
      expect(ids).toContain('CSX754');
      expect(ids).toContain('UP3985');
    });
  });

  describe('getAllThrottles', () => {
    it('should return all throttle states', async () => {
      mockClient.request.mockResolvedValueOnce({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      }).mockResolvedValueOnce({
        type: 'throttle',
        data: { throttle: 'UP3985', address: 3985 }
      });

      await throttleManager.acquireThrottle({ address: 754 });
      await throttleManager.acquireThrottle({ address: 3985 });

      const throttles = throttleManager.getAllThrottles();

      expect(throttles).toHaveLength(2);
    });
  });

  describe('releaseAllThrottles', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });
      await throttleManager.acquireThrottle({ address: 754 });

      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'UP3985', address: 3985 }
      });
      await throttleManager.acquireThrottle({ address: 3985 });
    });

    it('should release all throttles', async () => {
      mockClient.request.mockResolvedValue({});

      await throttleManager.releaseAllThrottles();

      expect(throttleManager.getThrottleIds()).toHaveLength(0);
    });

    it('should continue on error', async () => {
      mockClient.request.mockClear();

      mockClient.request
        .mockRejectedValueOnce(new Error('Release failed'))
        .mockResolvedValueOnce({});

      // Listen for error event to prevent unhandled error
      const errorSpy = jest.fn();
      throttleManager.on('error', errorSpy);

      await throttleManager.releaseAllThrottles();

      // Should still try to release both (2 throttles acquired in beforeEach)
      expect(mockClient.request).toHaveBeenCalledTimes(2);
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe('late confirmations after release', () => {
    it('are ignored rather than reported as lost', async () => {
      mockClient.request.mockResolvedValue({ type: 'throttle', data: { throttle: 'CSX754', address: 754 } });
      await throttleManager.acquireThrottle({ address: 754 });
      await throttleManager.releaseThrottle('CSX754');

      const lost = jest.fn();
      throttleManager.on('throttle:lost', lost);
      mockClient.emit('update', { type: 'throttle', data: { throttle: 'CSX754', speed: 0 } });

      expect(lost).not.toHaveBeenCalled();
    });
  });

  describe('throttle updates', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });
      await throttleManager.acquireThrottle({ address: 754 });
    });

    it('should handle unsolicited throttle updates', (done) => {
      throttleManager.on('throttle:updated', (id, data) => {
        expect(id).toBe('CSX754');
        expect(data.speed).toBe(0.5);
        done();
      });

      const message: any = {
        type: 'throttle',
        data: {
          throttle: 'CSX754',
          speed: 0.5
        }
      };

      mockClient.emit('update', message);
    });

    it('should update throttle state from unsolicited updates', () => {
      const message: any = {
        type: 'throttle',
        data: {
          throttle: 'CSX754',
          speed: 0.75,
          forward: false,
          F0: true
        }
      };

      mockClient.emit('update', message);

      const state = throttleManager.getThrottleState('CSX754');
      expect(state?.speed).toBe(0.75);
      expect(state?.forward).toBe(false);
      expect(state?.functions.get('F0')).toBe(true);
    });

    it('should emit throttle:lost for unknown throttle', (done) => {
      throttleManager.on('throttle:lost', (id) => {
        expect(id).toBe('UnknownThrottle');
        done();
      });

      const message: any = {
        type: 'throttle',
        data: {
          throttle: 'UnknownThrottle',
          speed: 0.5
        }
      };

      mockClient.emit('update', message);
    });
  });

  describe('disconnect handling', () => {
    beforeEach(async () => {
      mockClient.request.mockResolvedValue({
        type: 'throttle',
        data: { throttle: 'CSX754', address: 754 }
      });
      await throttleManager.acquireThrottle({ address: 754 });
    });

    it('should drop throttles on disconnect, reporting each as lost', () => {
      const lost: string[] = [];
      throttleManager.on('throttle:lost', id => lost.push(id));

      mockClient.emit('disconnected');

      expect(lost).toEqual(['CSX754']);
      expect(throttleManager.getThrottleState('CSX754')).toBeUndefined();
      expect(throttleManager.getThrottleIds()).toEqual([]);
    });

    it('should let the address be acquired again after a disconnect', async () => {
      mockClient.emit('disconnected');
      await throttleManager.acquireThrottle({ address: 754 });
      expect(mockClient.request).toHaveBeenCalledTimes(2);
    });
  });
});
