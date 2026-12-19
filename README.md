# NekoSuneVR Maintenance Page

A standalone, responsive maintenance/status page with a configurable music player. All HTML, CSS and JavaScript are separated into files.

## Files

```text
nekosune-maintenance/
├── index.html
├── README.md
├── assets/
│   └── logo.svg
├── css/
│   ├── style.css
│   └── animations.css
└── js/
    ├── config.js
    ├── maintenance.js
    ├── music-player.js
    └── health-check.js
```

## 1. Configure the page

Edit `js/config.js`.

Set the page mode to one of:

- `maintenance`
- `outage`
- `degraded`
- `recovery`
- `offline`

Edit the corresponding messages, progress percentage, last-updated text and service checks.

## 2. Add remote music

Edit the `music.playlist` list in `js/config.js`. Replace the empty `url` values with direct HTTPS audio URLs, for example:

```js
{ title: "My Track", artist: "Artist Name", url: "https://audio.example.com/music/track.mp3" }
```

Supported formats depend on the visitor's browser, but MP3, OGG and WAV are widely supported. A URL must point directly to an audio file or a compatible audio stream; a normal webpage or a share-page URL will not work.

The music is streamed directly from the external audio host to the visitor's browser. It is not uploaded to Nginx Proxy Manager and is not stored in this project.

**Autoplay:** Browsers commonly block audio autoplay. Visitors must press Play.

**CORS:** This player uses a normal HTML audio element and does not route audio through the Web Audio API, so CORS headers are not required for ordinary playback. The audio host must still allow public access and support HTTPS.

## 3. Optional service health checks

Health checks are disabled by default. To enable one, edit `healthChecks` in `js/config.js`:

```js
healthChecks: {
  website: { enabled: true, url: "/" },
  api: { enabled: true, url: "https://api.example.com/health" }
}
```

Use an endpoint that returns a successful HTTP status when healthy. Cross-origin endpoints may need CORS enabled on that endpoint. A failed browser-side check can also be caused by network or CORS restrictions; it is not definitive proof that a service is down.

## 4. Host behind Nginx Proxy Manager

Nginx Proxy Manager is the reverse proxy; it does not normally store and serve your website files by itself. Run a small static web server (such as an Nginx container) with this folder mounted as its web root, then point an NPM Proxy Host at that container.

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
- Enable Websockets Support if desired (not required for this page)
- Request or select an SSL certificate and enable Force SSL

If NPM and the website container are on the same Docker network, you can instead proxy to the container name `nekosune-maintenance` and port `80`, provided both containers share that network.

## 5. Host CSS and JavaScript on GitHub

For a simple deployment, the recommended approach is to host the whole site (HTML, CSS, JS and assets) together on GitHub Pages or your own static web server. This avoids version mismatches between files.

If you use jsDelivr to load individual CSS/JS files from a public GitHub repository, update the links in `index.html` to the matching jsDelivr URLs and pin them to a commit or release tag. Keep `config.js` loaded before the other JavaScript files. Do not mix files from different versions.

## Notes

- No build step or package manager is required.
- Test the site over HTTP/HTTPS rather than opening `index.html` as a local file.
- Do not put private API keys or secrets in `config.js`; it is public client-side code.
