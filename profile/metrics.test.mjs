import { test } from 'node:test';
import assert from 'node:assert/strict';
import { languageShares, streaks } from './metrics.mjs';
import { collect } from './fetch.mjs';

test('100 cells including small languages, with no invented bytes', () => {
  assert.deepEqual(languageShares({}), []);
  assert.deepEqual(languageShares({B:1, A:1, C:1}).map(s => s.count), [34,33,33]);
  const slices = languageShares({A:28, B:21, C:10, D:11, E:15, F:9, G:5, H:1});
  assert.equal(slices.length, 6);
  assert.equal(slices.at(-1).name, 'Other');
  assert.equal(slices.at(-1).count, 15);
  assert.equal(slices.reduce((sum, x) => sum + x.count, 0), 100);
});

test('streaks span weeks, allow today to be empty, and distinguish completed streaks', () => {
  const history = s => streaks([...s].map((x, i) => ({date:i, contributionCount:+x})));
  assert.equal(history('000').longest.length, 0);
  assert.equal(history('1110').current.length, 3);
  assert.equal(history('11100').current.length, 0);
  assert.equal(history('1110111').longest[0].date, 4);
  assert.equal(history('011111111001').longest.length, 8);
  assert.equal(history('011111111001').current.length, 1);
});

test('paginate public repositories, skip forks in code and stars, include unlisted languages', async () => {
  const basic = {followers: {totalCount: 1}, contributionsCollection: {
    totalCommitContributions: 1, totalPullRequestContributions: 0, totalIssueContributions: 0,
    contributionCalendar: {totalContributions: 1, weeks: [{contributionDays: [{contributionCount: 1}]}]}
  }};
  const result = await collect('sample', ({variables}) => {
    const {first, cursor} = variables;
    assert.equal(cursor, first ? null : 'next');
    return {data:{user:{...(first ? basic : {}), repositories: {totalCount: 3,
      pageInfo: {hasNextPage: first, endCursor: 'next'},
      nodes: first ? [{isFork:true, stargazerCount:18}] : [1,2].map(n => ({
        isFork:false, stargazerCount:n, languages:{totalSize:n+1, edges:[{node:{name:'C'},size:n}]}
      }))}}}};
  });
  assert.equal(result.repos, 3);
  assert.equal(result.stars, 3);
  assert.deepEqual(result.languages, {C:3, Other:2});
  await assert.rejects(collect('sample', () => ({errors:[{message:'failed'}]})), /failed/);
});
