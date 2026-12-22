// The Release workflow rolls CHANGELOG.md with .github/scripts/changelog-release.mjs
// and pushes the result straight to the default branch: it must work on the
// real file and stay Prettier-clean.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { rollChangelog } from '../.github/scripts/changelog-release.mjs';

// Never released: the real changelog already holds the shipped versions, and
// rolling one of them again changes nothing.
const NEXT_VERSION = '99.0.0';

const changelogPath = fileURLToPath(new URL('../CHANGELOG.md', import.meta.url));

test('the Unreleased section moves under the new version, links follow', async () => {
  const text = await readFile(changelogPath, 'utf8');
  const rolled = rollChangelog(text, NEXT_VERSION, '2026-11-30');
  assert.match(rolled, /^## \[Unreleased\]\n\n## \[99\.0\.0\] - 2026-11-30\n/m);
  assert.match(rolled, /^\[Unreleased\]: \S+\/compare\/v99\.0\.0\.\.\.HEAD$/m);
  // Compared with the previous release, or its own page when it is the first.
  assert.match(rolled, /^\[99\.0\.0\]: \S+\/(?:compare\/\S+\.\.\.|releases\/tag\/)v99\.0\.0$/m);
  const options = { ...(await prettier.resolveConfig(changelogPath)), filepath: changelogPath };
  assert.equal(await prettier.format(rolled, options), rolled);
});

test('a version already in the changelog is not rolled twice', async () => {
  const once = rollChangelog(await readFile(changelogPath, 'utf8'), NEXT_VERSION, '2026-11-30');
  assert.equal(rollChangelog(once, NEXT_VERSION, '2026-12-01'), once);
});
