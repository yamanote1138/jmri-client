import { powerCapable } from '../../../src/utils/power-capability';

describe('powerCapable', () => {
  it('is false for a LocoNet PR4 and PR2', () => {
    expect(powerCapable({ connectionType: 'jmri.jmrix.loconet.pr4.ConnectionConfig' })).toBe(false);
    expect(powerCapable({ connectionType: 'jmri.jmrix.loconet.pr2.ConnectionConfig' })).toBe(false);
  });

  it('is false for an LCC connection, found by mfg', () => {
    expect(powerCapable({
      mfg: 'LCC',
      connectionType: 'jmri.jmrix.can.adapters.gridconnect.lccbuffer.serialdriver.ConnectionConfig'
    })).toBe(false);
  });

  it('is unknown for a CBUS connection, which shares the CAN adapter classes', () => {
    expect(powerCapable({
      mfg: 'MERG',
      connectionType: 'jmri.jmrix.can.adapters.gridconnect.canrs.serialdriver.ConnectionConfig'
    })).toBeUndefined();
  });

  it('is unknown (never true) for a connection that can supply power', () => {
    expect(powerCapable({ connectionType: 'jmri.jmrix.dccpp.network.ConnectionConfig' })).toBeUndefined();
    expect(powerCapable({ connectionType: 'jmri.jmrix.loconet.locobufferusb.ConnectionConfig' })).toBeUndefined();
  });

  it('is unknown when there is no connection or no type', () => {
    expect(powerCapable(undefined)).toBeUndefined();
    expect(powerCapable({})).toBeUndefined();
  });
});
