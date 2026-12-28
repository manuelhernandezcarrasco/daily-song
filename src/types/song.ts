export interface SongEntry {
  date: string;
  spotifyId: string;
  spotifyUrl: string;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  durationMs: number;
  previewUrl?: string | null;
  youtubeVideoId?: string | null;
}

export interface SongsData {
  playlistUrl: string;
  timezone: string;
  queueEmpty: boolean;
  songs: SongEntry[];
}
