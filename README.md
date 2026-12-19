# NekoSuneVR Maintenance Page

A standalone, responsive maintenance and service-status page with a playlist player, live host checks and an interactive audio visualiser. No build step or package manager is required.

## Features

- Maintenance, outage, degraded, recovery and offline page modes.
- Live website check against the exact page/domain currently being visited.
- Current hostname, protocol, browser response time and visitor session timer.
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

The maintenance player loads its playlist live from `/api/audio-library`, which is proxied to `https://noxivyavt.site/api/audio-library`. The API scans the NoxivyaVT website's `public/audios` directory and returns each file's ID, source URL, title, artist, album and embedded cover URL. New audio files appear automatically on the next refresh; the player checks every five minutes and whenever the page regains focus. The saved `js/config.js` playlist is only a fallback if the API is temporarily unavailable.

Track URLs and embedded cover images are served through same-origin Nginx proxies: `/audios/`, `/api/audio-library`, and `/api/audio-library/cover`. This lets the browser play music, load album artwork and read its live spectrum without depending on cross-origin CORS headers.

The player includes previous/next, seek, volume, mute, shuffle, and three repeat modes: off, playlist, and current track. Browsers commonly block autoplay, so visitors must press Play once.

### AudioLink visual response

The player follows the browser-side AudioLink mechanism used by NoxivyaVT: bass, low-mid, high-mid and treble frequency bands; adaptive gain and noise floors; spectral-flux beat detection; transient impulses; bass pulses; smoothed energy; and CSS-driven page lighting.

This is a webpage visualiser. It does not transmit audio into a VRChat world or drive VRChat AudioLink shaders.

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
docker compose up -d --force-recreate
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
