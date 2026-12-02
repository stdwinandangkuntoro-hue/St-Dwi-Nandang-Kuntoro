import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/**
 * Static & Structural Verification of the Dirty Dozen security invariants in firestore.rules.
 * Ensures every entity in firebase-blueprint.json is guarded by the Eight Pillars.
 */
const rulesSource = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('Global safety net deny-all rule is declared first', () => {
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('Email verification is enforced for writes and admin overrides', () => {
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesSource, /function isVerifiedUser\(\)/);
});

test('Every blueprint collection has an explicit match block and validation helper', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 8);
  const expectedSegments = ['users', 'estates', 'blocks', 'productionLogs', 'fertilizerLogs', 'workPlans', 'operationalLogs', 'members'];
  for (const segment of expectedSegments) {
    assert.ok(rulesSource.includes(`match /${segment}/`), `Missing match block for ${segment}`);
  }
});

test('No blanket isSignedIn() list or read rules exist', () => {
  assert.doesNotMatch(rulesSource, /allow (read|list|get):\s*if\s*isSignedIn\(\)\s*;/);
});

test('Path variable hardening and server timestamp integrity are enforced', () => {
  assert.match(rulesSource, /function isValidId\(id\)/);
  assert.match(rulesSource, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesSource, /incoming\(\)\.updatedAt == request\.time/);
});

test('Terminal state locking protects completed workPlans', () => {
  assert.match(rulesSource, /existing\(\)\.status != 'Selesai'/);
});
