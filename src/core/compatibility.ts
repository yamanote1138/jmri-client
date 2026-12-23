/**
 * Checks the JMRI server's version, from its `hello` message, against what this client supports.
 */

import { SCHEMA_SOURCE } from '../generated/source.js';

/** The oldest JMRI release this client is written and tested for */
export const MINIMUM_JMRI_VERSION = '5.19.0';

/** The JMRI release whose JSON schemas the client types come from (a newer server is probably fine, but untested) */
export const TESTED_JMRI_VERSION = SCHEMA_SOURCE.jmriTag.replace(/^v/, '');

export interface ParsedVersion {
  major: number;
  minor: number;
  patch: number;
  /** Build suffix after "+", such as "R4a5b5e49" in "5.19.2+R4a5b5e49" */
  build?: string;
}

/**
 * - `supported`: at or above the minimum, and not newer than the release the client was tested against
 * - `below-minimum`: older than the minimum; the wire protocol may still work, but it is untested and untyped for it
 * - `newer-than-tested`: a later minor release than the tested one; usually fine
 * - `unknown`: the server sent no version we can read
 */
export type CompatibilityStatus = 'supported' | 'below-minimum' | 'newer-than-tested' | 'unknown';

export interface CompatibilityResult {
  status: CompatibilityStatus;
  /** The JMRI version string as the server sent it, e.g. "5.19.2+R4a5b5e49" */
  serverVersion?: string;
  /** The JSON protocol version the server reports, e.g. "5.6.0" */
  protocolVersion?: string;
  minimum: string;
  testedAgainst: string;
  /** A sentence for a log or a user */
  message: string;
}

/** Raised, via the client's `error` event, when `strictVersion` is on and the server is below the minimum */
export class JmriCompatibilityError extends Error {
  readonly result: CompatibilityResult;

  constructor(result: CompatibilityResult) {
    super(result.message);
    this.name = 'JmriCompatibilityError';
    this.result = result;
  }
}

/**
 * Parse "5.19.2", "5.19", "5.19.2+R4a5b5e49" or a custom build such as "5.15.7plus+spitfire+2026+Rd84e64c";
 * undefined if it doesn't start with a JMRI version. Only the leading numbers count; the rest is the build.
 */
export function parseJmriVersion(text: string | undefined | null): ParsedVersion | undefined {
  const match = /^\s*v?(\d+)\.(\d+)(?:\.(\d+))?(?!\d)(.*?)\s*$/.exec(text ?? '');
  if (!match) return undefined;
  const build = match[4]!.replace(/^[+-]/, '');
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3] ?? 0),
    ...(build !== '' && { build })
  };
}

const compare = (a: ParsedVersion, b: ParsedVersion): number =>
  a.major - b.major || a.minor - b.minor || a.patch - b.patch;

/** Judge the `JMRI` and `json` fields of a `hello` message */
export function checkCompatibility(hello: { JMRI?: string; json?: string } | undefined): CompatibilityResult {
  const serverVersion = hello?.JMRI;
  const base = {
    ...(serverVersion !== undefined && { serverVersion }),
    ...(hello?.json !== undefined && { protocolVersion: hello.json }),
    minimum: MINIMUM_JMRI_VERSION,
    testedAgainst: TESTED_JMRI_VERSION
  };

  const server = parseJmriVersion(serverVersion);
  if (!server) {
    return { ...base, status: 'unknown', message: `The server did not report a JMRI version that jmri-client can read (got ${JSON.stringify(serverVersion)}).` };
  }

  const minimum = parseJmriVersion(MINIMUM_JMRI_VERSION)!;
  const tested = parseJmriVersion(TESTED_JMRI_VERSION)!;

  if (compare(server, minimum) < 0) {
    return { ...base, status: 'below-minimum', message: `JMRI ${serverVersion} is older than ${MINIMUM_JMRI_VERSION}, the oldest release jmri-client supports. Some features may not work.` };
  }
  if (server.major > tested.major || (server.major === tested.major && server.minor > tested.minor)) {
    return { ...base, status: 'newer-than-tested', message: `JMRI ${serverVersion} is newer than ${TESTED_JMRI_VERSION}, the release jmri-client was tested against. It should work.` };
  }
  return { ...base, status: 'supported', message: `JMRI ${serverVersion} is supported.` };
}
