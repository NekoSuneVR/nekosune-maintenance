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

The page can read the live audio spectrum when the audio file is hosted on the same origin as this page. For remote audio, enable `music.allowCrossOriginAnalysis: true` in `js/config.js` only if the remote host returns a suitable `Access-Control-Allow-Origin` header for your site. When this setting is disabled, remote tracks still play normally and use the animated visual fallback. If enabled without CORS permission, the browser may block remote playback.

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

## 4. Nginx Proxy Manager: show maintenance on HTTP and HTTPS

**Important:** GitHub Pages and the iframe cannot change which upstream Nginx Proxy Manager sends a visitor to. If HTTP shows the maintenance page but HTTPS shows your normal website, the HTTPS Proxy Host is still forwarding to the normal website. The fix must be applied to the NPM Proxy Host for that domain.

This repository now includes a ready-to-run static Nginx deployment:

- `deployment/compose.yaml`
- `deployment/nginx-maintenance.conf`

### Start the maintenance upstream

From the repository's `deployment` directory, run:

```bash
docker compose up -d
```

This serves the maintenance site on port `8088` of the Docker host. Make sure the NPM container can reach that host and port. If NPM and the maintenance container share a Docker network, you can instead use the container name `nekosune-maintenance` and port `80`; attach both containers to the same network.

### Route the domain through maintenance mode

In Nginx Proxy Manager:

1. Open **Hosts → Proxy Hosts** and edit the Proxy Host for the affected domain.
2. Set **Forward Hostname / IP** to the Docker host address reachable by NPM (or `nekosune-maintenance` on a shared Docker network).
3. Set **Scheme** to `http` and **Forward Port** to `8088` (or `80` on a shared Docker network).
4. Save the Proxy Host.
5. Open its **SSL** tab. Keep the certificate selected and **Force SSL** enabled if you want visitors redirected to HTTPS.
6. Save, then test both `http://yourdomain.example` and `https://yourdomain.example`.

NPM terminates the visitor's HTTPS connection and proxies to the maintenance container over HTTP. This is normal: the visitor still gets HTTPS, while the internal upstream uses HTTP.

**When maintenance is over:** edit the same Proxy Host and restore its original application upstream. If you need to switch often, keep a note of the original hostname/IP, scheme and port before changing them.

### If you use the GitHub Pages iframe

The iframe can display the parent domain, but it cannot take over the parent domain's HTTPS routing. You must configure the NPM Proxy Host for the parent domain as described above. The iframe embed is suitable for a separate maintenance landing page, not as a substitute for changing the HTTPS Proxy Host's upstream.


## Notes

- Do not put private API keys or secrets in `config.js`; it is public client-side code.
- Test over HTTP/HTTPS rather than opening `index.html` as a local file.
- NPM custom error-page fields that escape HTML cannot host this multi-file site. Use a static web server or static hosting and proxy to it.
