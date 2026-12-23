/**
 * Which JMRI connections cannot supply track power.
 *
 * JMRI lists a power manager for every connection that has one, including connections that can
 * never switch power (a programmer-only LocoNet PR2 or PR4). Nothing in JMRI's reply says so.
 * This table answers only "known not to": it never answers true, because a connection that is
 * missing from the table may or may not support power.
 */

import type { SystemConnection } from '../types/jmri-messages.js';

interface Rule {
  /** Substring of the connection's `connectionType` class name */
  connectionType: string;
  reason: string;
}

const NO_POWER: Rule[] = [
  { connectionType: 'jmri.jmrix.loconet.pr4.', reason: 'LocoNet PR4 is a programmer' },
  { connectionType: 'jmri.jmrix.loconet.pr2.', reason: 'LocoNet PR2 is a programmer' }
];

/**
 * `false` when the connection is known not to supply track power, otherwise `undefined` (unknown).
 */
export function powerCapable(connection: Pick<SystemConnection, 'connectionType'> | undefined): false | undefined {
  const type = connection?.connectionType;
  if (!type) {
    return undefined;
  }
  return NO_POWER.some(rule => type.includes(rule.connectionType)) ? false : undefined;
}
