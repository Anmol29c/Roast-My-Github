import { NextResponse } from 'next/server';
import { fetchGithubProfile } from '../../../lib/github';
import { calculateScore } from '../../../lib/scoring';
import { generateRoast } from '../../../lib/gemini';

const USERNAME_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON request.' }, { status: 400 });
  }

  const username = typeof payload?.username === 'string'
    ? payload.username.trim().replace(/^@/, '')
    : '';

  if (!username || !USERNAME_PATTERN.test(username)) {
    return NextResponse.json(
      { error: 'Enter a valid GitHub username (letters, numbers and internal hyphens only).' },
      { status: 400 }
    );
  }

  const mode = payload?.mode === 'hype' ? 'hype' : 'roast';

  try {
    const { user, repos } = await fetchGithubProfile(username);
    if (!Array.isArray(repos)) {
      return NextResponse.json({ error: 'GitHub returned an unexpected repository response.' }, { status: 502 });
    }

    const scoring = calculateScore(user, repos);
    const roast = await generateRoast({ username, user, scoring, mode });

    return NextResponse.json({
      username,
      avatarUrl: user.avatar_url,
      name: user.name,
      scoring,
      roast,
    });
  } catch (err) {
    if (err.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'That GitHub username does not exist.' }, { status: 404 });
    }
    if (err.message === 'GITHUB_RATE_LIMIT') {
      return NextResponse.json({ error: 'GitHub rate limit reached. Please try again later.' }, { status: 429 });
    }
    if (err.name === 'AbortError' || err.name === 'TimeoutError') {
      return NextResponse.json({ error: 'GitHub took too long to respond. Please retry.' }, { status: 504 });
    }
    console.error('Roast API failed:', err.message);
    return NextResponse.json({ error: 'The review could not be generated. Please try again shortly.' }, { status: 502 });
  }
}
