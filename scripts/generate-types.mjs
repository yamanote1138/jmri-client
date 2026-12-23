#!/usr/bin/env node
// Generate TypeScript types from the vendored JMRI JSON schemas (./schemas).
// Schemas carry $id URLs under https://jmri.org/json/schema/v5/ and $ref each other
// relatively, so we resolve that URL prefix to the local vendored copy (no network).
import { compile } from 'json-schema-to-typescript';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const schemaDir = join(root, 'schemas');
const outDir = join(root, 'src', 'generated');
const ID_PREFIX = 'https://jmri.org/json/schema/v5/';

const only = process.argv.slice(2);          // optional: schema files, relative to schemas/
const targets = only.length ? only : [
  'throttle/throttle-server.json', 'throttle/throttle-client.json',
  'turnout/turnout-server.json',   'turnout/turnout-client.json',
  'light/light-server.json',       'light/light-client.json',
  'power/power-server.json',       'power/power-client.json',
  'roster/rosterEntry-server.json','roster/rosterGroup-server.json',
  'util/systemConnection-server.json',
];

const localResolver = {
  order: 1,
  canRead: (file) => file.url.startsWith(ID_PREFIX),
  read: (file) => readFile(join(schemaDir, file.url.slice(ID_PREFIX.length)), 'utf8'),
};

await mkdir(outDir, { recursive: true });
for (const rel of targets) {
  const schema = JSON.parse(await readFile(join(schemaDir, rel), 'utf8'));
  const ts = await compile(schema, schema.title ?? rel, {
    cwd: ID_PREFIX + dirname(rel) + '/',
    $refOptions: { resolve: { jmri: localResolver, http: false, https: false } },
    additionalProperties: false,
    bannerComment: `/* Generated from JMRI schema ${rel} by scripts/generate-types.mjs. Do not edit. */`,
    unreachableDefinitions: false,
  });
  const out = join(outDir, rel.replace(/\.json$/, '.d.ts'));
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, ts);
  console.log('generated', relative(root, out));
}
