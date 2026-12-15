// Allocate indivisible cells by largest remainder so the legend always adds up to 100.
export function languageShares(bytes) {
  const sorted = Object.entries(bytes).filter(([, size]) => size > 0)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  const total = sorted.reduce((n, [, size]) => n + size, 0);
  if (!total) return [];
  const top = sorted.filter(([name, size]) => name !== 'Other' && size * 100 >= total).slice(0, 5);
  const rest = total - top.reduce((n, [, size]) => n + size, 0);
  if (rest) top.push(['Other', rest]);
  const shares = top.map(([name, size]) => {
    const exact = 100 * size / total;
    return { name, count: Math.floor(exact), remainder: exact % 1 };
  });
  const left = 100 - shares.reduce((n, s) => n + s.count, 0);
  for (const s of [...shares].sort((a, b) => b.remainder - a.remainder).slice(0, left)) s.count++;
  return shares.filter(s => s.count);
}

// The current day can still receive contributions. A blank yesterday ends the streak.
export function streaks(days) {
  let run = [], longest = [];
  for (const [i, day] of days.entries()) {
    if (day.contributionCount) {
      run = [...run, day];
      if (run.length >= longest.length) longest = run;
    } else if (i < days.length - 1) {
      run = [];
    }
  }
  return { current: run, longest };
}

export function sampleData() {
  const days = Array.from({length: 365}, (_, i) => ({
    date: new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10),
    contributionCount: (i * 13 % 23) % 7, contributionLevel: ['NONE', 'FIRST_QUARTILE',
      'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'][Math.min(4, (i * 13 % 23) % 7)]
  }));
  return { sample: true, days, total: days.reduce((n, d) => n + d.contributionCount, 0),
    commits: 180, prs: 27, issues: 9, stars: 12, repos: 6, followers: 8,
    languages: { Python: 35, TypeScript: 26, C: 17, 'C++': 13, JavaScript: 7, Other: 2 } };
}
