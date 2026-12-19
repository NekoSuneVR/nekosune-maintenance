# NekoSuneVR Maintenance Page

A standalone, responsive maintenance and service-status page with a playlist player, live host checks and an interactive audio visualiser. No build step or package manager is required.

## Features

- Maintenance, outage, degraded, recovery and offline page modes.
- Live website check against the exact page/domain currently being visited.
- Current hostname, protocol, browser response time and visitor session timer.
- Optional API/service health check.
- Full 39-track NEFFEX library from the NoxivyaVT website.
- Playlist controls, previous/next, volume, mute, seek, shuffle and repeat off/all/one.
- AudioLink-compatible four-band analysis (bass, low-mid, high-mid and treble), adaptive gain, spectral-flux beat detection and bass-pulse response.
- Live audio-reactive page lighting and spectrum visualiser.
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

The player uses the same `public/audios` library from the `NoxivyaVTSite` branch of `nekowebsite`. The maintenance Nginx deployment proxies `/audios/` to `https://noxivyavt.site/audios/`, keeping playback same-origin for real AudioLink analysis. The complete playlist is maintained in `js/config.js`.

```js
music: {
  enabled: true,
  volume: 0.45,
  allowCrossOriginAnalysis: true,
  playlist: [
    { title: "Track One", artist: "Artist", url: "https://audio.example.com/track-one.mp3" },
    { title: "Track Two", artist: "Artist", url: "https://audio.example.com/track-two.mp3" }
  ]
}
```

The maintenance page includes the 39 MP3 tracks from `NekoSuneVR/nekowebsite` on branch `NoxivyaVTSite`, served from `https://noxivyavt.site/audios/`. The player supports repeat off, repeat playlist and repeat current track, plus shuffle.

Supported formats depend on the browser and host; MP3, OGG and WAV are widely supported. A URL must point directly to an audio file or compatible audio stream, not a normal webpage or share page.

### Audio visualiser and CORS

The AudioLink analyser uses the browser Web Audio API. The audio host must allow cross-origin access with an appropriate `Access-Control-Allow-Origin` response header when the maintenance page is served from a different origin. The current configuration enables anonymous CORS analysis for the NoxivyaVT audio host. If the audio server does not return that header, the browser can block the audio request; configure CORS on the audio host or serve the maintenance page from the same origin. Browsers commonly block autoplay, so visitors must press Play once.

Browsers commonly block autoplay. Visitors must press Play once.

### AudioLink scope

This ports the NoxivyaVT website's browser-side AudioLink mechanism and visual response. It reacts to the music playing in this webpage; it does **not** transmit audio into a VRChat world or drive VRChat AudioLink shaders.

## 3. Live host status

The Website row automatically checks the page's current URL and displays the hostname being visited. It does not assume a fixed domain, so the same files can be hosted at domains such as `distro.nekosunevr.co.uk` without changing the site configuration.

The response time is measured by the visitor's browser fetching the current page. It is not server CPU, RAM, disk, bandwidth or infrastructure telemetry. A browser-side failure can also be caused by the visitor's connection.

The website check is dynamic and uses the current page URL regardless of the `website` setting.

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
