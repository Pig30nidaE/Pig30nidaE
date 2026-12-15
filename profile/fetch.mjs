import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const query = `query Profile($login: String!, $cursor: String, $first: Boolean!) {
  user(login: $login) {
    followers @include(if: $first) { totalCount }
    contributionsCollection @include(if: $first) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
    repositories(first: 50, after: $cursor, ownerAffiliations: [OWNER], privacy: PUBLIC,
                 orderBy: {field: NAME, direction: ASC}) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        isFork stargazerCount
        languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
          totalSize
          edges { size node { name } }
        }
      }
    }
  }
}`;

export async function collect(login, request) {
  let cursor = null;
  const result = { login, stars: 0, languages: {} };
  do {
    const response = await request({query, variables: {login, cursor, first: cursor === null}});
    if (response.errors?.length) throw new Error(response.errors.map(e => e.message).join('\n'));
    const {user} = response.data;
    if (!user) throw new Error('No public GitHub profile for ' + login);
    const {repositories} = user;
    if (!cursor) {
      const c = user.contributionsCollection;
      const {weeks, totalContributions} = c.contributionCalendar;
      const days = weeks.flatMap(w => w.contributionDays);
      if (!days.length || days.reduce((sum, d) => sum + d.contributionCount, 0) !== totalContributions)
        throw new Error('Incomplete GitHub calendar');
      Object.assign(result, {
        followers: user.followers.totalCount, repos: repositories.totalCount,
        commits: c.totalCommitContributions, prs: c.totalPullRequestContributions,
        issues: c.totalIssueContributions, total: totalContributions, days
      });
    }
    for (const repo of repositories.nodes) {
      if (repo.isFork) continue;
      result.stars += repo.stargazerCount;
      let remainder = repo.languages.totalSize;
      for (const {size, node} of repo.languages.edges) {
        result.languages[node.name] = (result.languages[node.name] ?? 0) + size;
        remainder -= size;
      }
      if (remainder > 0) result.languages.Other = (result.languages.Other ?? 0) + remainder;
    }
    cursor = repositories.pageInfo.hasNextPage ? repositories.pageInfo.endCursor : null;
  } while (cursor);
  return result;
}

export async function save(data) {
  const dir = new URL('./data/', import.meta.url);
  await mkdir(dir, {recursive: true});
  const tmp = new URL('github.json.tmp', dir);
  await writeFile(tmp, JSON.stringify(data, null, 2) + '\n');
  await rename(tmp, new URL('github.json', dir));
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('GITHUB_TOKEN is unset. Keeping any previous data. New previews will use labeled sample data.');
    return;
  }
  const {username} = JSON.parse(await readFile(new URL('./config.json', import.meta.url)));
  const data = await collect(username, async payload => {
    const res = await fetch(process.env.GITHUB_GRAPHQL_URL || 'https://api.github.com/graphql', {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
      body: JSON.stringify(payload), signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) throw new Error('GitHub API returned HTTP ' + res.status);
    return res.json();
  });
  await save(data);
  console.log('Fetched ' + data.days.length + ' days of contributions for ' + username);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
