#!/usr/bin/env node
/**
 * Local helper script to obtain a Spotify OAuth2 Refresh Token.
 * Pure Node 20+ ESM, zero external dependencies.
 *
 * Usage:
 *   SPOTIFY_CLIENT_ID=... SPOTIFY_CLIENT_SECRET=... node scripts/get-spotify-token.mjs
 *   (or run directly and enter credentials interactively)
 */

import crypto from 'node:crypto';
import http from 'node:http';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const HOST = '127.0.0.1';
const PORT = 8888;
const REDIRECT_URI = `http://${HOST}:${PORT}/callback`;
const SCOPES = [
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-private',
  'playlist-modify-public',
].join(' ');

async function getCredentials() {
  let clientId = process.env.SPOTIFY_CLIENT_ID?.trim() || '';
  let clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim() || '';

  if (clientId && clientSecret) {
    return { clientId, clientSecret };
  }

  const rl = readline.createInterface({ input, output });
  try {
    if (!clientId) {
      clientId = (await rl.question('Enter SPOTIFY_CLIENT_ID: ')).trim();
    }
    if (!clientSecret) {
      clientSecret = (await rl.question('Enter SPOTIFY_CLIENT_SECRET: ')).trim();
    }
  } finally {
    rl.close();
  }

  if (!clientId || !clientSecret) {
    throw new Error('Both SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET are required.');
  }

  return { clientId, clientSecret };
}

async function exchangeCodeForTokens({ code, clientId, clientSecret }) {
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Spotify token exchange failed (${res.status}): ${errText}`);
  }

  return res.json();
}

function renderHtml(title, message) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #121212; color: #fff; display: grid; place-items: center; min-height: 100vh; margin: 0; }
      .card { background: #181818; border: 1px solid #282828; border-radius: 16px; padding: 32px; max-width: 480px; text-align: center; }
      h1 { color: #1db954; margin-top: 0; font-size: 1.5rem; }
      p { color: #b3b3b3; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${title}</h1>
      <p>${message}</p>
    </div>
  </body>
</html>`;
}

async function main() {
  const { clientId, clientSecret } = await getCredentials();
  const state = crypto.randomBytes(16).toString('hex');

  const authParams = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: SCOPES,
    redirect_uri: REDIRECT_URI,
    state,
    show_dialog: 'true',
  });
  const authUrl = `https://accounts.spotify.com/authorize?${authParams.toString()}`;

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    if (reqUrl.pathname !== '/callback') {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found. Waiting for Spotify OAuth callback at /callback.');
      return;
    }

    const errorParam = reqUrl.searchParams.get('error');
    const returnedState = reqUrl.searchParams.get('state');
    const code = reqUrl.searchParams.get('code');

    if (errorParam) {
      res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderHtml('Authorization failed', `Spotify returned an error: ${errorParam}`));
      console.error(`\nSpotify authorization failed: ${errorParam}`);
      shutdown(1);
      return;
    }

    if (!code || returnedState !== state) {
      res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderHtml('Invalid callback', 'Missing authorization code or state mismatch.'));
      console.error('\nInvalid callback: missing code or state mismatch.');
      shutdown(1);
      return;
    }

    try {
      const tokens = await exchangeCodeForTokens({ code, clientId, clientSecret });
      if (!tokens.refresh_token) {
        throw new Error('Spotify response did not include a refresh_token.');
      }

      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(
        renderHtml(
          'Spotify connected!',
          'You can close this tab and return to your terminal to copy SPOTIFY_REFRESH_TOKEN.'
        )
      );

      console.log('\n============================================================');
      console.log('SUCCESS! Save this secret in GitHub Actions:');
      console.log('\nSPOTIFY_REFRESH_TOKEN=');
      console.log(tokens.refresh_token);
      console.log('============================================================\n');
      shutdown(0);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderHtml('Token exchange failed', 'Check your terminal for error details.'));
      console.error(`\nToken exchange failed: ${err.message}`);
      shutdown(1);
    }
  });

  function shutdown(exitCode) {
    server.close(() => {
      process.exit(exitCode);
    });
    setTimeout(() => process.exit(exitCode), 1500).unref();
  }

  server.listen(PORT, HOST, () => {
    console.log('\nMake sure this Redirect URI is added in your Spotify Developer Dashboard:');
    console.log(`  ${REDIRECT_URI}\n`);
    console.log('Open this URL in your browser to authorize Daily Song:\n');
    console.log(`  ${authUrl}\n`);
    console.log(`Waiting for Spotify callback on ${REDIRECT_URI} ...`);
  });

  server.on('error', (err) => {
    console.error(`Failed to start local callback server on ${HOST}:${PORT}: ${err.message}`);
    process.exit(1);
  });
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
