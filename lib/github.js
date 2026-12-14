const REQUEST_TIMEOUT_MS = 10_000;

async function githubGet(url, headers) {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    next: { revalidate: 300 },
  });

  if (response.status === 404) throw new Error('NOT_FOUND');
  if (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0') {
    throw new Error('GITHUB_RATE_LIMIT');
  }
  if (!response.ok) throw new Error('GITHUB_API_ERROR');
  return response.json();
}

export async function fetchGithubProfile(username) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const safeUsername = encodeURIComponent(username);
  const user = await githubGet(`https://api.github.com/users/${safeUsername}`, headers);
  const repos = await githubGet(
    `https://api.github.com/users/${safeUsername}/repos?per_page=100&sort=updated`,
    headers
  );

  return { user, repos };
}
