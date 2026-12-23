// Validates messages against the vendored JMRI schemas (schemas/) with a real JSON Schema validator.

import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';

const SCHEMA_DIR = join(__dirname, '..', '..', 'schemas');
const ID_PREFIX = 'https://jmri.org/json/schema/v5/';

// The schema service's own reply refers to the public meta-schema, which isn't vendored
const SKIP = new Set(['schema/schema-server.json']);

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);

/** message type -> schema path (relative to schemas/) for each direction */
const files: Record<'server' | 'client', Map<string, string>> = { server: new Map(), client: new Map() };

function load(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      load(path);
    } else if (name.endsWith('.json') && name !== 'SOURCE.json') {
      const rel = path.slice(SCHEMA_DIR.length + 1);
      if (SKIP.has(rel)) continue;
      ajv.addSchema(JSON.parse(readFileSync(path, 'utf8')), ID_PREFIX + rel);
      const m = /^(.+)-(server|client)\.json$/.exec(basename(name));
      if (m) files[m[2] as 'server' | 'client'].set(m[1], rel);
    }
  }
}
load(SCHEMA_DIR);

/** True if the vendored schemas describe this message type in this direction */
export function hasSchema(direction: 'server' | 'client', type: string): boolean {
  return files[direction].has(type);
}

/** Errors from validating a message's `data` against its type's schema; empty if it conforms */
export function schemaErrors(direction: 'server' | 'client', type: string, data: unknown): string[] {
  const rel = files[direction].get(type);
  if (!rel) throw new Error(`No ${direction} schema for message type "${type}"`);
  const validate = ajv.getSchema(ID_PREFIX + rel);
  if (!validate) throw new Error(`Schema ${rel} did not compile`);
  validate(data);
  return (validate.errors ?? []).map(e => `${rel}${e.instancePath} ${e.message}${e.params ? ' ' + JSON.stringify(e.params) : ''}`);
}
