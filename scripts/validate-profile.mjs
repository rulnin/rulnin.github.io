import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function validateProfile(profile, experience, publicDirectory) {
  for (const field of ['name', 'title', 'location']) assert(profile[field]?.trim(), `Missing profile ${field}`);
  const github = new URL(profile.github);
  assert(github.protocol === 'https:' && github.hostname === 'github.com' && !github.username && !github.password, 'GitHub must use an HTTPS github.com URL');
  if (profile.linkedin) {
    const url = new URL(profile.linkedin);
    assert(url.protocol === 'https:' && ['linkedin.com', 'www.linkedin.com'].includes(url.hostname) && /^\/in\/[^/]+\/?$/.test(url.pathname) && !url.username && !url.password, 'LinkedIn must be an HTTPS personal profile URL');
  }
  if (profile.email) assert(/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(profile.email), 'Email must be a valid address without whitespace');
  if (profile.resume) {
    assert(/^\/resume\/[a-zA-Z0-9_.-]+\.pdf$/.test(profile.resume), 'Resume must be a local /resume/*.pdf path');
    const contents = readFileSync(resolve(publicDirectory, `.${profile.resume}`));
    assert(contents.subarray(0, 5).toString() === '%PDF-', 'Resume must exist and contain a PDF header');
  }
  const month = /^\d{4}-(0[1-9]|1[0-2])$/;
  for (const role of experience) {
    for (const field of ['title', 'company', 'source']) assert(role[field]?.trim(), `Experience requires ${field}`);
    assert(month.test(role.start) && (!role.end || (month.test(role.end) && role.end >= role.start)), 'Experience dates must be ordered YYYY-MM values');
    assert(role.responsibilities.length && role.responsibilities.every(item => item.trim()), 'Experience requires verified responsibilities');
  }
}
