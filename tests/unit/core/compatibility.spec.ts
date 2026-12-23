import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  parseJmriVersion, checkCompatibility, JmriCompatibilityError,
  MINIMUM_JMRI_VERSION, TESTED_JMRI_VERSION
} from '../../../src/core/compatibility';
import { SCHEMA_SOURCE } from '../../../src/generated/source';

describe('parseJmriVersion', () => {
  it.each([
    ['5.19.2', { major: 5, minor: 19, patch: 2 }],
    ['5.19', { major: 5, minor: 19, patch: 0 }],
    ['v5.19.2', { major: 5, minor: 19, patch: 2 }],
    ['5.19.2+R4a5b5e49', { major: 5, minor: 19, patch: 2, build: 'R4a5b5e49' }],
    ['5.15.7', { major: 5, minor: 15, patch: 7 }],
    ['5.19.2-SNAPSHOT', { major: 5, minor: 19, patch: 2, build: 'SNAPSHOT' }],
    ['5.15.7plus+spitfire+20260609T0508Z+Rd84e64c3500', { major: 5, minor: 15, patch: 7, build: 'plus+spitfire+20260609T0508Z+Rd84e64c3500' }],
    ['5.19.2plus', { major: 5, minor: 19, patch: 2, build: 'plus' }]
  ])('reads %s', (text, expected) => {
    expect(parseJmriVersion(text)).toEqual(expected);
  });

  it.each(['', 'JMRI', '5', 'five.nineteen', undefined, null])('rejects %p', (text) => {
    expect(parseJmriVersion(text as any)).toBeUndefined();
  });
});

describe('checkCompatibility', () => {
  const status = (JMRI?: string) => checkCompatibility({ JMRI, json: '5.6.0' }).status;

  it('supports the release the schemas came from, with the real build suffix', () => {
    expect(status('5.19.2+R4a5b5e49')).toBe('supported');
  });

  it('supports the minimum and later patch releases of the tested minor', () => {
    expect(status('5.19.0')).toBe('supported');
    expect(status('5.19')).toBe('supported');
    expect(status('5.19.9')).toBe('supported');
  });

  it('judges a custom build by its leading version', () => {
    expect(status('5.15.7plus+spitfire+20260609T0508Z+Rd84e64c3500')).toBe('below-minimum');
    expect(status('5.19.2plus+custom')).toBe('supported');
  });

  it('flags releases below the minimum', () => {
    expect(status('5.18')).toBe('below-minimum');
    expect(status('5.15.7')).toBe('below-minimum');
    expect(status('4.99.1')).toBe('below-minimum');
  });

  it('flags a later minor or major release as newer than tested', () => {
    expect(status('5.20')).toBe('newer-than-tested');
    expect(status('5.21.3')).toBe('newer-than-tested');
    expect(status('6.0.1')).toBe('newer-than-tested');
  });

  it('answers unknown when there is no readable version', () => {
    expect(status(undefined)).toBe('unknown');
    expect(status('garbage')).toBe('unknown');
    expect(checkCompatibility(undefined).status).toBe('unknown');
  });

  it('reports the versions and a message a person can read', () => {
    const result = checkCompatibility({ JMRI: '5.15.7', json: '5.0.0' });

    expect(result).toMatchObject({ serverVersion: '5.15.7', protocolVersion: '5.0.0', minimum: MINIMUM_JMRI_VERSION, testedAgainst: TESTED_JMRI_VERSION });
    expect(result.message).toContain('5.15.7');
    expect(result.message).toContain(MINIMUM_JMRI_VERSION);
  });

  it('wraps a result in an error that carries it', () => {
    const result = checkCompatibility({ JMRI: '5.10' });
    const error = new JmriCompatibilityError(result);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('JmriCompatibilityError');
    expect(error.result).toBe(result);
  });
});

describe('the declared JMRI versions', () => {
  const pkg = JSON.parse(readFileSync(join(__dirname, '..', '..', '..', 'package.json'), 'utf8'));

  it('are the same in package.json, for tools and docs that read it', () => {
    expect(pkg.jmri).toEqual({ minimumVersion: MINIMUM_JMRI_VERSION, schemaTag: SCHEMA_SOURCE.jmriTag });
  });

  it('keep the tested release at or above the minimum', () => {
    const [tested, minimum] = [TESTED_JMRI_VERSION, MINIMUM_JMRI_VERSION].map(parseJmriVersion);
    expect(tested!.major * 1e6 + tested!.minor * 1e3 + tested!.patch).toBeGreaterThanOrEqual(minimum!.major * 1e6 + minimum!.minor * 1e3 + minimum!.patch);
  });
});
