# NekoSuneVR Maintenance Page

A standalone, responsive maintenance and service-status page with a playlist player, live host checks and an interactive audio visualiser. No build step or package manager is required.

## Features

- Maintenance, outage, degraded, recovery and offline page modes.
- Live website check against the exact page/domain currently being visited.
- Current hostname, protocol, browser response time and visitor session timer.
- Optional API/service health check.
- Playlist controls, previous/next, volume, mute, seek and shuffle.
- Automatic next-track playback; after the final track, playback wraps to the first track.
- Audio-reactive spectrum visualiser for same-origin audio or remote tracks explicitly marked as CORS-enabled. Other remote audio uses a lightweight animated visual fallback.
- Optional visual mode and responsive dark/neon-green layout.

## 1. Configure the page

Edit `js/config.js`.

Set `mode` to one of:

- `maintenance`
- `outage`
- `degraded`
- `recovery`
- `offline`

Edit the corresponding messages, progress percentage, and last-updated text.

## 2. Configure music

Add direct HTTPS audio URLs to `music.playlist` in `js/config.js`:

```js
music: {
  enabled: true,
  volume: 0.45,
  playlist: [
    { title: "Track One", artist: "Artist", url: "https://audio.example.com/track-one.mp3" },
    { title: "Track Two", artist: "Artist", url: "https://audio.example.com/track-two.mp3" }
  ]
}
```

The player automatically advances when a track ends. It wraps from the final playlist entry back to the first. Shuffle is available in the player controls.

Supported formats depend on the browser and host; MP3, OGG and WAV are widely supported. A URL must point directly to an audio file or compatible audio stream, not a normal webpage or share page.

### Audio visualiser and CORS

The page can read the live audio spectrum when the audio file is hosted on the same origin as this page. For a remote audio host, that host must return a suitable `Access-Control-Allow-Origin` header. If the remote host supports CORS, mark that individual track:

```js
{ title: "Remote track", artist: "Artist", url: "https://audio.example.com/track.mp3", cors: true }
```

Only set `cors: true` when the audio host actually permits cross-origin requests. Otherwise the browser may block playback. Tracks without audio-analysis permission still play normally and use the animated visual fallback.

Browsers commonly block autoplay. Visitors must press Play once.

### VRChat AudioLink note

This page's visualiser is AudioLink-inspired and reacts to audio in the browser when browser security permits it. It does **not** transmit audio data into a VRChat world or drive VRChat AudioLink shaders. Actual VRChat AudioLink integration requires an AudioLink-enabled Unity world/avatar setup; a standalone webpage cannot connect to those shaders by itself.

## 3. Live host and service status

The Website row automatically checks the page's current URL and displays the hostname being visited. It does not assume a fixed domain, so the same files can be hosted at domains such as `distro.nekosunevr.co.uk` without changing the site configuration.

The response time is measured by the visitor's browser fetching the current page. It is not server CPU, RAM, disk, bandwidth or infrastructure telemetry. A browser-side failure can also be caused by the visitor's connection.

The API / Services row remains "Not configured" until you provide an endpoint in `js/config.js`:

```js
healthChecks: {
  website: { enabled: true, url: "/" },
  api: { enabled: true, url: "https://api.example.com/health" }
}
```

The website check is dynamic and uses the current page URL regardless of the `website` setting. Configure the API endpoint only if you have a real health endpoint. Cross-origin API endpoints may need CORS enabled.

## 4. Host behind Nginx Proxy Manager

Nginx Proxy Manager is the reverse proxy; it does not normally store and serve this multi-file website by itself. Run a small static web server (such as an Nginx container) with this folder mounted as its web root, then point an NPM Proxy Host at that container.

Example Docker Compose file (save as `compose.yaml` beside the project folder):

```yaml
services:
  maintenance:
    image: nginx:alpine
    container_name: nekosune-maintenance
    restart: unless-stopped
    ports:
      - "8088:80"
    volumes:
      - ./nekosune-maintenance:/usr/share/nginx/html:ro
```

Start it:

```bash
docker compose up -d
```

In Nginx Proxy Manager, create a Proxy Host:
- Domain Names: your maintenance subdomain
- Scheme: `http`
- Forward Hostname / IP: the Docker host address reachable by NPM
- Forward Port: `8088`
- Request or select an SSL certificate and enable Force SSL

If NPM and the website container share a Docker network, you can proxy to the container name `nekosune-maintenance` and port `80`.

## Notes

- Do not put private API keys or secrets in `config.js`; it is public client-side code.
- Test over HTTP/HTTPS rather than opening `index.html` as a local file.
- NPM custom error-page fields that escape HTML cannot host this multi-file site. Use a static web server or static hosting and proxy to it.
