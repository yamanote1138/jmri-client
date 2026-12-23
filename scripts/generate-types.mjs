#!/usr/bin/env node
// Generate TypeScript types from the vendored JMRI JSON schemas (./schemas) into
// src/generated, plus a typed message map (src/generated/index.ts).
//
// Schemas carry $id URLs under https://jmri.org/json/schema/v5/ and $ref each other
// relatively, so that URL prefix is resolved to the local vendored copy (no network).
//
// Usage: node scripts/generate-types.mjs            (all message schemas)
//        node scripts/generate-types.mjs --check    (fail if generated output is stale)
import { compile } from 'json-schema-to-typescript';
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, join, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const schemaDir = join(root, 'schemas');
const outDir = join(root, 'src', 'generated');
const ID_PREFIX = 'https://jmri.org/json/schema/v5/';

// Not message payload schemas: the protocol envelope, and the schema service's own
// "schema" reply (it $refs the public JSON Schema meta-schema, which isn't vendored).
const EXCLUDE = new Set([
  'schema/json-client.json', 'schema/json-server.json',
  'schema/schema-server.json', 'schema/empty-data.json',
]);

const pascal = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** "throttle/rosterEntry-server.json" -> { type: "rosterEntry", dir: "server", name: "RosterEntryServer" } */
function describe(rel) {
  const m = /^(.+)\/([A-Za-z0-9]+)-(server|client)\.json$/.exec(rel);
  if (!m) return null;
  const [, , type, dir] = m;
  return { type, dir, name: pascal(type) + pascal(dir) };
}

/** F0..F84 pattern property -> explicit optional boolean properties (typed, no index signature). */
function expandFunctionKeys(schema) {
  const pp = schema.patternProperties;
  if (!pp) return;
  for (const [pattern, def] of Object.entries(pp)) {
    if (!pattern.startsWith('^F(')) continue;
    const re = new RegExp(pattern);
    schema.properties ??= {};
    for (let i = 0; i < 200; i++) {
      if (re.test(`F${i}`)) {
        schema.properties[`F${i}`] = { type: 'boolean', description: `State of function F${i}` };
      }
    }
    if (def.description) schema.description += `\n\nFunction keys: ${def.description}`;
    delete pp[pattern];
  }
  if (Object.keys(pp).length === 0) delete schema.patternProperties;
}

/**
 * `oneOf`/`anyOf` branches that only say `required: [...]` ("name or throttle must be present")
 * come out as `{ [k: string]: unknown }` intersections, which loosen the whole type. TypeScript
 * can't express them usefully, so drop them and keep the rule in the description.
 */
function dropRequiredOnlyAlternatives(schema) {
  for (const key of ['oneOf', 'anyOf']) {
    const alts = schema[key];
    if (!Array.isArray(alts) || !alts.every((a) => Object.keys(a).every((k) => k === 'required'))) continue;
    const rule = alts.map((a) => a.required.join(' + ')).join(key === 'oneOf' ? ' | ' : ' or ');
    schema.description = `${schema.description ?? ''}\n\nRequires ${key === 'oneOf' ? 'exactly one of' : 'at least one of'}: ${rule}.`.trim();
    delete schema[key];
  }
}

/** Load a vendored schema, normalising the title (-> TS name) and expanding function keys. */
async function loadSchema(rel) {
  const schema = JSON.parse(await readFile(join(schemaDir, rel), 'utf8'));
  const d = describe(rel);
  if (d) schema.title = d.name;
  expandFunctionKeys(schema);
  dropRequiredOnlyAlternatives(schema);
  return schema;
}

const localResolver = {
  order: 1,
  canRead: (file) => file.url.startsWith(ID_PREFIX),
  read: async (file) => JSON.stringify(await loadSchema(file.url.slice(ID_PREFIX.length))),
};

async function findSchemas(dir = schemaDir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await findSchemas(p));
    else if (/-(server|client)\.json$/.test(e.name)) out.push(relative(schemaDir, p));
  }
  return out.filter((r) => !EXCLUDE.has(r)).sort();
}

async function main() {
  const check = process.argv.includes('--check');
  const targets = await findSchemas();

  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });

  const exports = { server: [], client: [] };
  for (const rel of targets) {
    const schema = await loadSchema(rel);
    const { name, type, dir } = describe(rel);
    const ts = await compile(schema, name, {
      cwd: ID_PREFIX + dirname(rel) + '/',
      $refOptions: { resolve: { jmri: localResolver, http: false, https: false } },
      additionalProperties: false,
      bannerComment: `/* Generated from JMRI schema ${rel} by scripts/generate-types.mjs. Do not edit. */`,
    });
    const file = rel.replace(/\.json$/, '.ts');
    await mkdir(dirname(join(outDir, file)), { recursive: true });
    await writeFile(join(outDir, file), ts);
    exports[dir].push({ type, name, module: './' + file.replace(/\.ts$/, '.js') });
  }

  const lines = ['/* Generated by scripts/generate-types.mjs from the vendored JMRI schemas. Do not edit. */', ''];
  for (const dir of ['server', 'client']) {
    for (const e of exports[dir]) lines.push(`import type { ${e.name} } from '${e.module}';`);
  }
  lines.push('');
  for (const dir of ['server', 'client']) {
    for (const e of exports[dir]) lines.push(`export type { ${e.name} };`);
  }
  for (const [dir, label] of [['server', 'JMRI to client'], ['client', 'client to JMRI']]) {
    lines.push('', `/** Data payload for each message \`type\`, ${label}. */`,
      `export interface ${pascal(dir)}MessageData {`);
    for (const e of exports[dir]) lines.push(`  ${e.type}: ${e.name};`);
    lines.push('}');
  }
  lines.push('', '/** Every message `type` JMRI documents a schema for, in either direction. */',
    'export type MessageType = keyof ServerMessageData | keyof ClientMessageData;', '');
  await writeFile(join(outDir, 'index.ts'), lines.join('\n'));

  // Which JMRI release the schemas were vendored from (schemas/SOURCE.json), for the compatibility check
  const source = JSON.parse(await readFile(join(schemaDir, 'SOURCE.json'), 'utf8'));
  await writeFile(join(outDir, 'source.ts'), [
    '/* Generated by scripts/generate-types.mjs from schemas/SOURCE.json. Do not edit. */',
    '',
    '/** The JMRI release whose JSON schemas this client is typed against */',
    `export const SCHEMA_SOURCE = { jmriTag: '${source.jmriTag}', jmriCommit: '${source.jmriCommit}' } as const;`,
    ''
  ].join('\n'));

  console.log(`generated ${targets.length} schemas + index.ts + source.ts`);

  if (check) {
    const dirty = execFileSync('git', ['status', '--porcelain', '--', 'src/generated'], { cwd: root }).toString();
    if (dirty.trim()) {
      console.error('src/generated is out of date; run `npm run generate` and commit:\n' + dirty);
      process.exit(1);
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
