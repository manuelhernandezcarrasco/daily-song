#!/usr/bin/env node
/**
 * Daily Song automation script (Node 20+ ESM, zero external dependencies).
 *
 * Picks 1 random track from SPOTIFY_SOURCE_PLAYLIST_ID, moves it to
 * SPOTIFY_TARGET_PLAYLIST_ID, enriches it with a 30s preview URL (iTunes/Deezer)
 * and an optional YouTube video ID, and prepends it to public/data/songs.json.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SONGS_FILE = path.join(ROOT_DIR, 'public', 'data', 'songs.json');
const TIMEZONE = 'Europe/Madrid';

function getTodayInMadrid() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlapScore(a, b) {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 10;
  if (normA.includes(normB) || normB.includes(normA)) return 7;

  const setA = new Set(normA.split(' '));
  const setB = new Set(normB.split(' '));
  let overlap = 0;
  for (const token of setA) {
    if (setB.has(token)) overlap += 1;
  }
  return (overlap / Math.max(setA.size, setB.size)) * 5;
}

async function readSongsData() {
  try {
    const raw = await readFile(SONGS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      playlistUrl: typeof parsed.playlistUrl === 'string' ? parsed.playlistUrl : '',
      timezone: TIMEZONE,
      queueEmpty: Boolean(parsed.queueEmpty),
      songs: Array.isArray(parsed.songs) ? parsed.songs : [],
    };
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return {
        playlistUrl: '',
        timezone: TIMEZONE,
        queueEmpty: false,
        songs: [],
      };
    }
    throw error;
  }
}

async function writeSongsData(data) {
  await mkdir(path.dirname(SONGS_FILE), { recursive: true });
  await writeFile(SONGS_FILE, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

async function getSpotifyAccessToken({ clientId, clientSecret, refreshToken }) {
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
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
    throw new Error(`Spotify token refresh failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  if (!data.access_token) {
    throw new Error('Spotify token response did not include an access_token.');
  }
  return data.access_token;
}

async function spotifyFetch(url, accessToken, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  return res;
}

async function fetchPlaylistTracks(playlistId, accessToken) {
  const endpoints = [
    `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/items?limit=100`,
    `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/tracks?limit=100`,
  ];

  let firstResponse = null;
  let lastError = '';

  for (const url of endpoints) {
    const res = await spotifyFetch(url, accessToken);
    if (res.ok) {
      firstResponse = res;
      break;
    }
    const text = await res.text();
    lastError = `${url} -> ${res.status}: ${text}`;
    if (![400, 404, 405].includes(res.status)) {
      throw new Error(`Failed to fetch Spotify playlist: ${lastError}`);
    }
    console.warn(`Endpoint ${url} returned ${res.status}, trying fallback...`);
  }

  if (!firstResponse) {
    throw new Error(`Failed to fetch Spotify playlist from all endpoints: ${lastError}`);
  }

  const validTracks = [];
  let page = await firstResponse.json();

  while (page) {
    const entries = Array.isArray(page.items) ? page.items : [];
    for (const entry of entries) {
      const track = entry?.track ?? entry?.item ?? null;
      if (!track) continue;
      if (track.is_local) continue;
      if (track.type && track.type !== 'track') continue;
      if (!track.id || !track.uri) continue;
      validTracks.push(track);
    }

    if (page.next) {
      const nextRes = await spotifyFetch(page.next, accessToken);
      if (!nextRes.ok) {
        const errText = await nextRes.text();
        throw new Error(`Failed to fetch next playlist page (${nextRes.status}): ${errText}`);
      }
      page = await nextRes.json();
    } else {
      page = null;
    }
  }

  return validTracks;
}

async function addTrackToPlaylist(playlistId, uri, accessToken) {
  const endpoints = [
    `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/items`,
    `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/tracks`,
  ];

  let lastError = '';
  for (const url of endpoints) {
    const res = await spotifyFetch(url, accessToken, {
      method: 'POST',
      body: JSON.stringify({ uris: [uri] }),
    });
    if (res.ok) return;

    const text = await res.text();
    lastError = `${url} -> ${res.status}: ${text}`;
    if (![400, 404, 405].includes(res.status)) {
      throw new Error(`Failed to add track to target playlist: ${lastError}`);
    }
    console.warn(`Add endpoint ${url} returned ${res.status}, trying fallback...`);
  }

  throw new Error(`Failed to add track to target playlist: ${lastError}`);
}

async function removeTrackFromPlaylist(playlistId, uri, accessToken) {
  // The two endpoints disagree on the request body: /items wants `items`,
  // /tracks wants `tracks`. Sending `tracks` to /items yields 400 "No uris
  // provided", which used to fall through to /tracks -- forbidden for this app.
  const endpoints = [
    [`https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/items`, { items: [{ uri }] }],
    [`https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/tracks`, { tracks: [{ uri }] }],
  ];

  let lastError = '';
  for (const [url, payload] of endpoints) {
    const res = await spotifyFetch(url, accessToken, {
      method: 'DELETE',
      body: JSON.stringify(payload),
    });
    if (res.ok) return;

    const text = await res.text();
    lastError = `${url} -> ${res.status}: ${text}`;
    if (![400, 404, 405].includes(res.status)) {
      throw new Error(`Failed to remove track from source playlist: ${lastError}`);
    }
    console.warn(`Delete endpoint ${url} returned ${res.status}, trying fallback...`);
  }

  throw new Error(`Failed to remove track from source playlist: ${lastError}`);
}

async function findItunesPreview(artist, title) {
  try {
    const term = `${artist} ${title}`;
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=5`;
    const res = await fetch(url);
    if (!res.ok) {
      console.warn(`iTunes lookup returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const candidates = (data.results ?? []).filter((item) => Boolean(item?.previewUrl));
    if (candidates.length === 0) return null;

    let best = null;
    let bestScore = -1;

    for (const candidate of candidates) {
      const titleScore = tokenOverlapScore(title, candidate.trackName);
      const artistScore = tokenOverlapScore(artist, candidate.artistName);
      const score = titleScore * 1.5 + artistScore * 1.2;
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }

    if (best && bestScore >= 4) {
      return best.previewUrl;
    }
    return candidates[0].previewUrl ?? null;
  } catch (error) {
    console.warn(`iTunes preview lookup failed: ${error.message}`);
    return null;
  }
}

async function findDeezerPreview(artist, title, isrc) {
  if (isrc) {
    try {
      const isrcRes = await fetch(
        `https://api.deezer.com/track/isrc:${encodeURIComponent(isrc)}`
      );
      if (isrcRes.ok) {
        const trackData = await isrcRes.json();
        if (trackData?.preview) {
          return trackData.preview;
        }
      }
    } catch (error) {
      console.warn(`Deezer ISRC lookup failed: ${error.message}`);
    }
  }

  try {
    const query = `${artist} ${title}`;
    const res = await fetch(
      `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=5`
    );
    if (!res.ok) {
      console.warn(`Deezer search returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    const candidates = (data.data ?? []).filter((item) => Boolean(item?.preview));
    if (candidates.length === 0) return null;

    let best = null;
    let bestScore = -1;
    for (const candidate of candidates) {
      const titleScore = tokenOverlapScore(title, candidate.title);
      const artistScore = tokenOverlapScore(artist, candidate.artist?.name);
      const score = titleScore * 1.5 + artistScore * 1.2;
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }

    return best?.preview ?? candidates[0].preview ?? null;
  } catch (error) {
    console.warn(`Deezer search lookup failed: ${error.message}`);
    return null;
  }
}

async function findYoutubeVideoId(artist, title, apiKey) {
  if (!apiKey) return null;

  try {
    const query = `${artist} ${title} official audio`;
    const url =
      'https://www.googleapis.com/youtube/v3/search' +
      `?part=snippet&type=video&maxResults=3&q=${encodeURIComponent(query)}` +
      `&key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url);
    if (!res.ok) {
      const errText = await res.text();
      console.warn(`YouTube API returned ${res.status}: ${errText}`);
      return null;
    }

    const data = await res.json();
    const firstItem = (data.items ?? []).find((item) => Boolean(item?.id?.videoId));
    return firstItem?.id?.videoId ?? null;
  } catch (error) {
    console.warn(`YouTube lookup failed: ${error.message}`);
    return null;
  }
}

async function main() {
  const force =
    process.argv.includes('--force') ||
    String(process.env.FORCE_RUN ?? '').toLowerCase() === 'true';
  const today = getTodayInMadrid();

  console.log(`Daily Song run for ${today} (${TIMEZONE})${force ? ' [FORCE]' : ''}`);

  const songsData = await readSongsData();
  const alreadyExists = songsData.songs.some((song) => song.date === today);

  if (alreadyExists && !force) {
    console.log(`Song for ${today} already exists in public/data/songs.json. Exiting cleanly.`);
    return;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;
  const sourcePlaylistId = process.env.SPOTIFY_SOURCE_PLAYLIST_ID;
  const targetPlaylistId = process.env.SPOTIFY_TARGET_PLAYLIST_ID;
  const youtubeApiKey = process.env.YOUTUBE_API_KEY;

  const missing = [
    ['SPOTIFY_CLIENT_ID', clientId],
    ['SPOTIFY_CLIENT_SECRET', clientSecret],
    ['SPOTIFY_REFRESH_TOKEN', refreshToken],
    ['SPOTIFY_SOURCE_PLAYLIST_ID', sourcePlaylistId],
    ['SPOTIFY_TARGET_PLAYLIST_ID', targetPlaylistId],
  ]
    .filter(([, val]) => !val)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  const targetPlaylistUrl = `https://open.spotify.com/playlist/${targetPlaylistId}`;

  console.log('Refreshing Spotify access token...');
  const accessToken = await getSpotifyAccessToken({
    clientId,
    clientSecret,
    refreshToken,
  });

  console.log('Fetching tracks from source playlist...');
  const tracks = await fetchPlaylistTracks(sourcePlaylistId, accessToken);
  console.log(`Found ${tracks.length} valid track(s) in source playlist.`);

  if (tracks.length === 0) {
    console.warn('Source playlist is empty! Marking queueEmpty: true and preserving history.');
    songsData.playlistUrl = targetPlaylistUrl;
    songsData.timezone = TIMEZONE;
    songsData.queueEmpty = true;
    await writeSongsData(songsData);
    return;
  }

  const chosen = tracks[Math.floor(Math.random() * tracks.length)];
  const artistNames = (chosen.artists ?? []).map((a) => a.name).filter(Boolean);
  const artist = artistNames.join(', ') || 'Unknown Artist';
  const primaryArtist = artistNames[0] || artist;
  const title = chosen.name || 'Untitled';
  const album = chosen.album?.name || '';
  const coverUrl = chosen.album?.images?.[0]?.url || '';
  const durationMs = Number.isFinite(chosen.duration_ms) ? chosen.duration_ms : 0;
  const spotifyUrl =
    chosen.external_urls?.spotify || `https://open.spotify.com/track/${chosen.id}`;
  const isrc = chosen.external_ids?.isrc || null;

  console.log(`Selected track: "${title}" by ${artist} (${chosen.id})`);

  // Remove before adding: if the removal fails we abort having changed nothing,
  // rather than leaving the track sitting in both playlists.
  console.log('Removing track from source playlist...');
  await removeTrackFromPlaylist(sourcePlaylistId, chosen.uri, accessToken);

  // Past this point the track has already left the queue, so a failure here must
  // not lose the day: warn and still record the song.
  console.log('Adding track to target playlist...');
  try {
    await addTrackToPlaylist(targetPlaylistId, chosen.uri, accessToken);
  } catch (error) {
    console.warn(
      `Track was removed from the source playlist but could not be added to the target playlist: ${error.message}`
    );
    console.warn(`Add it manually: ${chosen.uri}`);
  }

  console.log('Enriching audio metadata (iTunes/Deezer preview & YouTube video)...');
  let previewUrl = await findItunesPreview(primaryArtist, title);
  if (!previewUrl) {
    previewUrl = await findDeezerPreview(primaryArtist, title, isrc);
  }
  if (!previewUrl && chosen.preview_url) {
    previewUrl = chosen.preview_url;
  }

  const youtubeVideoId = await findYoutubeVideoId(primaryArtist, title, youtubeApiKey);

  const newSong = {
    date: today,
    spotifyId: chosen.id,
    spotifyUrl,
    title,
    artist,
    album,
    coverUrl,
    durationMs,
    previewUrl: previewUrl ?? null,
    youtubeVideoId: youtubeVideoId ?? null,
  };

  const remainingSongs = force
    ? songsData.songs.filter((song) => song.date !== today)
    : songsData.songs;

  const updatedData = {
    playlistUrl: targetPlaylistUrl,
    timezone: TIMEZONE,
    queueEmpty: false,
    songs: [newSong, ...remainingSongs],
  };

  await writeSongsData(updatedData);
  console.log(
    `Saved "${title}" by ${artist} for ${today} (preview: ${Boolean(previewUrl)}, youtube: ${Boolean(youtubeVideoId)}).`
  );
}

main().catch((error) => {
  console.error('Daily Song failed:', error);
  process.exit(1);
});
