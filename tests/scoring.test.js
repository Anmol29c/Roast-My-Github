import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateScore } from '../lib/scoring.js';

const user = {
  login: 'sample-dev',
  bio: 'Building useful things',
  blog: 'https://example.com',
  company: 'Example',
  avatar_url: 'https://avatars.githubusercontent.com/u/1',
  followers: 10,
  public_repos: 3,
  created_at: '2022-01-01T00:00:00Z',
};

test('returns bounded integer scores and expected score keys', () => {
  const result = calculateScore(user, [
    { name: 'alpha', fork: false, description: 'A useful project', stargazers_count: 2, size: 500, language: 'JavaScript', pushed_at: new Date().toISOString() },
    { name: 'sample-dev', fork: false, description: 'Profile readme', stargazers_count: 0, size: 100, language: 'Python', pushed_at: new Date().toISOString() },
  ]);
  assert.equal(typeof result.overall, 'number');
  assert.ok(result.overall >= 0 && result.overall <= 100);
  for (const value of Object.values(result.scores)) {
    assert.ok(Number.isInteger(value));
    assert.ok(value >= 0 && value <= 100);
  }
  assert.equal(result.stats.totalRepos, 2);
});

test('handles an empty repository list without NaN', () => {
  const result = calculateScore({ ...user, public_repos: 0 }, []);
  assert.ok(Number.isFinite(result.overall));
  assert.equal(result.stats.totalRepos, 0);
  assert.deepEqual(result.stats.languages, []);
});

test('excludes forked repositories from original project count', () => {
  const result = calculateScore(user, [
    { name: 'forked', fork: true, description: 'Fork', stargazers_count: 5, size: 50, language: 'Python', pushed_at: new Date().toISOString() },
  ]);
  assert.equal(result.stats.totalRepos, 0);
  assert.equal(result.stats.forkedCount, 1);
});
