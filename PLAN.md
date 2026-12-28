# Daily Song — Plan Técnico y Arquitectónico

Aplicación web **mobile-first** (y responsive en desktop) altamente visual, inspirada en la estética de Spotify, donde cada día a las **00:00 hora de España (`Europe/Madrid`)** aparece un nuevo regalo. Al tocarlo, se abre con una animación y revela la canción del día, que puede escucharse directamente desde la web **sin requerir login en Spotify**.

---

## 1. Experiencia de usuario y modelo funcional

- **Navegación horizontal (carrusel):**
  - **Centro (hoy):** Tarjeta con regalo cerrado → al tocarlo se abre y revela la canción del día.
  - **Izquierda (histórico):** Días anteriores con la fecha debajo. Si el visitante no abrió un día pasado, aparece **cerrado para abrir** (estilo calendario de adviento); los días ya abiertos se muestran revelados. El estado de apertura se guarda en `localStorage` por dispositivo.
  - **Derecha (mañana):** Tarjeta `?` manteniendo el mismo lenguaje visual que el resto de las tarjetas + **cuenta regresiva en vivo** hasta las `00:00 Europe/Madrid`.
- **Acciones adicionales:**
  - Botón visible para seguir la **playlist principal completa en Spotify**.
  - Si la playlist de "Próximas canciones" se queda vacía, se muestra un estado especial discreto sin romper el histórico.

---

## 2. Arquitectura y hosting (100% gratis, sin base de datos)

- **Hosting Frontend:** **GitHub Pages** (`https://manuelhernandezcarrasco.github.io/daily-song/`).
  - Deploy automático desde GitHub Actions en cada push a `main`.
  - Requiere `base: '/daily-song/'` en `vite.config.ts`.
- **Stack Frontend:** `Vite + React + TypeScript + Tailwind CSS + Framer Motion`.
- **Persistencia:** Archivo versionado en el propio repositorio: `public/data/songs.json` (accesible estáticamente en runtime y versionado en git).
- **Automatización diaria:** **GitHub Actions** ejecutando `scripts/daily-song.mjs` todos los días.

---

## 3. Flujo del Cron diario (`00:00 Europe/Madrid`)

Como GitHub Actions corre en **UTC** y España alterna entre **CET (UTC+1)** y **CEST (UTC+2)**:
- El workflow `.github/workflows/daily-song.yml` corre a las `22:00 UTC` y `23:00 UTC` todos los días, además de soportar ejecución manual (`workflow_dispatch`).
- **Idempotencia:** El script calcula la fecha actual en `Europe/Madrid` (`YYYY-MM-DD`). Si esa fecha ya existe en `public/data/songs.json`, sale limpiamente sin duplicar canciones.

### Pasos del script `scripts/daily-song.mjs`
1. **Autenticación Spotify (OAuth2 Refresh Token):**
   - Intercambia `SPOTIFY_REFRESH_TOKEN` (+ `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET`) por un `access_token` fresco.
   - *Nota:* En Development Mode de Spotify, la cuenta dueña de la app debe tener Spotify Premium activo. Los visitantes de la web no necesitan cuenta ni login.
2. **Rotación de playlists:**
   - Obtiene todos los tracks de `SPOTIFY_SOURCE_PLAYLIST_ID` (con paginación).
   - Si está vacía: marca `"queueEmpty": true` en `public/data/songs.json` y termina limpiamente sin romper el histórico.
   - Si tiene canciones: elige 1 track aleatorio, lo agrega a `SPOTIFY_TARGET_PLAYLIST_ID` y lo elimina de `SPOTIFY_SOURCE_PLAYLIST_ID`.
3. **Enriquecimiento de audio (sin login para visitantes):**
   - **Preview 30s (`previewUrl`):** Busca el track en la **iTunes Search API** (pública, sin API key) y, si no encuentra, hace fallback a la **Deezer API** (por ISRC o artista + título).
   - **Canción completa (`youtubeVideoId`):** Si está configurada `YOUTUBE_API_KEY`, consulta **YouTube Data API v3** buscando `"{artist} {title} official audio"` (1 búsqueda diaria = 1% de la cuota gratuita).
4. **Commit automático:** Inserta la canción al inicio de `public/data/songs.json`, hace commit y push a `main`, lo que dispara automáticamente el workflow de deploy a GitHub Pages.

---

## 4. Esquema de datos (`public/data/songs.json`)

```json
{
  "playlistUrl": "https://open.spotify.com/playlist/...",
  "timezone": "Europe/Madrid",
  "queueEmpty": false,
  "songs": [
    {
      "date": "2026-12-28",
      "spotifyId": "4iV5W9uYEdYUVa79Axb7Rh",
      "spotifyUrl": "https://open.spotify.com/track/4iV5W9uYEdYUVa79Axb7Rh",
      "title": "Nombre de la canción",
      "artist": "Artista",
      "album": "Álbum",
      "coverUrl": "https://i.scdn.co/image/...",
      "durationMs": 215000,
      "previewUrl": "https://audio-ssl.itunes.apple.com/...",
      "youtubeVideoId": "dQw4w9WgXcQ"
    }
  ]
}
```

---

## 5. Estrategia de Audio Híbrida (Mobile-first)

1. **Al abrir el regalo:** El tap del usuario habilita la reproducción en iOS/Android y reproduce el `previewUrl` de 30s en un **player 100% custom** sobre `<audio>` nativo (instantáneo, sin anuncios, fade-in suave y control visual total).
2. **Escuchar completa en la web:** Toggle/botón para cambiar al **reproductor de YouTube** (`youtubeVideoId` via YouTube IFrame embed) sin salir de la web.
3. **Abrir en Spotify:** Botón directo al track (`spotifyUrl`) para abrir o guardar la canción en la app de Spotify.
4. **Fallbacks:** Si un tema puntual no tiene `previewUrl`, la tarjeta ofrece directamente el reproductor de YouTube o el Spotify Embed compacto (`https://open.spotify.com/embed/track/{spotifyId}`).

---

## 6. Configuración de API Keys y GitHub Secrets

Todos los secretos se cargan en GitHub en:
**Repo → Settings → Secrets and variables → Actions → New repository secret**

| Secret | Dónde obtenerlo |
|---|---|
| `SPOTIFY_CLIENT_ID` | [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) → Create App (Redirect URI: `http://127.0.0.1:8888/callback`). |
| `SPOTIFY_CLIENT_SECRET` | En la misma app de Spotify Developer Dashboard → Settings. |
| `SPOTIFY_REFRESH_TOKEN` | Ejecutar una sola vez localmente `npm run spotify:auth` (incluido en `scripts/get-spotify-token.mjs`). |
| `SPOTIFY_SOURCE_PLAYLIST_ID` | ID de la playlist "Próximas canciones" (el texto después de `/playlist/` en la URL de Spotify). |
| `SPOTIFY_TARGET_PLAYLIST_ID` | ID de la playlist principal. |
| `YOUTUBE_API_KEY` | *(Opcional pero recomendado)* [Google Cloud Console](https://console.cloud.google.com/) → Crear proyecto → Habilitar **YouTube Data API v3** → Credentials → Create API Key. |

Además, en GitHub → **Settings → Pages → Source**, seleccionar **GitHub Actions**.
