import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateProfile } from './validate-profile.mjs';
import { profile } from '../src/data/profile.ts';
import { experience } from '../src/data/experience.ts';

test('current owner configuration validates without publishing missing fields', () => {
  validateProfile(profile, experience, new URL('../public', import.meta.url).pathname);
});

test('optional contacts reject executable URLs and malformed email', () => {
  for (const linkedin of ['javascript:alert(1)', 'https://linkedin.com.evil.test/in/person', 'https://user:secret@linkedin.com/in/person']) {
    assert.throws(() => validateProfile({ ...profile, linkedin }, [], '/tmp'));
  }
  assert.throws(() => validateProfile({ ...profile, email: 'person@example.com\nother' }, [], '/tmp'));
});

test('resume links require a real local PDF and cannot escape the public directory', () => {
  const directory = mkdtempSync(join(tmpdir(), 'portfolio-profile-'));
  try {
    mkdirSync(join(directory, 'resume'));
    for (const resume of ['/resume/missing.pdf', '/resume/../../private.pdf', 'https://example.com/file.pdf']) {
      assert.throws(() => validateProfile({ ...profile, resume }, [], directory));
    }
    writeFileSync(join(directory, 'resume/test.pdf'), 'not a PDF');
    assert.throws(() => validateProfile({ ...profile, resume: '/resume/test.pdf' }, [], directory));
    writeFileSync(join(directory, 'resume/test.pdf'), '%PDF-1.7\n');
    validateProfile({ ...profile, resume: '/resume/test.pdf' }, [], directory);
  } finally { rmSync(directory, { recursive: true }); }
});

test('employment requires provenance and chronological dates', () => {
  const role = { company: 'Fixture company', title: 'Fixture role', start: '2024-01', end: '2024-12', responsibilities: ['Fixture responsibility'], source: 'Automated test fixture only' };
  validateProfile(profile, [role], '/tmp');
  for (const invalid of [{ ...role, source: '' }, { ...role, end: '2023-12' }, { ...role, start: '2024-13' }]) {
    assert.throws(() => validateProfile(profile, [invalid], '/tmp'));
  }
});
