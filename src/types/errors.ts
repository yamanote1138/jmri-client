// Error raised when JMRI answers a request with an "error" message

import type { ServerMessageData } from '../generated/index.js';

type ErrorData = ServerMessageData['error'];

/**
 * A JMRI error reply. `code` is an HTTP-style status (400, 404, 409, 500, ...).
 * A 409 from a delete means something still uses the object: `conflict` says what,
 * and sending `forceDelete` back in a second delete removes it anyway.
 */
export class JmriError extends Error {
  readonly code: ErrorData['code'];
  readonly forceDelete?: ErrorData['forceDelete'];
  readonly conflict?: ErrorData['conflict'];

  constructor(data: Partial<ErrorData> = {}) {
    super(data.message ?? `JMRI error ${data.code ?? 'unknown'}`);
    this.name = 'JmriError';
    this.code = data.code as ErrorData['code'];
    this.forceDelete = data.forceDelete;
    this.conflict = data.conflict;
  }
}
