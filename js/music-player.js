(() => {
  const config = window.MAINTENANCE_CONFIG?.music;
  const audio = document.getElementById("music-audio");
  const panel = document.querySelector(".music-panel");
  if (!config || !audio || !config.enabled) { if (panel) panel.hidden = true; return; }

  const $ = id => document.getElementById(id);
  const title = $("track-title"), artist = $("track-artist");
  const playButton = $("play-toggle"), previousButton = $("previous-track"), nextButton = $("next-track");
  const muteButton = $("mute-toggle"), volumeSlider = $("volume-slider"), volumeValue = $("volume-value");
  const shuffleButton = $("shuffle-toggle"), seek = $("track-seek"), note = $("music-note");
  const canvas = $("audio-visualizer"), ctx = canvas?.getContext("2d");
  const tracks = (config.playlist || []).filter(track => track.url && /^https:\/\//i.test(track.url));
  let index = 0, shuffle = false, audioContext = null, analyser = null, source = null;
  let animationFrame = 0, failedAttempts = 0, seeking = false;

  audio.volume = Math.min(1, Math.max(0, Number(config.volume ?? 0.45)));
  volumeSlider.value = String(audio.volume);
  volumeValue.textContent = Math.round(audio.volume * 100) + "%";

  const time = value => {
    if (!Number.isFinite(value)) return "0:00";
    return Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");
  };

  function showTrack() {
    if (!tracks.length) {
      title.textContent = "No music configured";
      artist.textContent = "Add HTTPS audio URLs in js/config.js";
      note.textContent = "Add direct MP3, OGG, WAV or supported stream URLs to the playlist.";
      playButton.disabled = true;
      return;
    }
    const track = tracks[index];
    title.textContent = track.title || "Untitled track";
    artist.textContent = track.artist || "NekoSuneVR";
    $("track-count").textContent = (index + 1) + " / " + tracks.length;
    const art = $("album-art");
    art.replaceChildren();
    if (track.artwork) {
      const img = document.createElement("img");
      img.src = track.artwork; img.alt = ""; art.append(img);
    } else {
      const span = document.createElement("span"); span.textContent = "NS"; art.append(span);
    }
    audio.crossOrigin = config.allowCrossOriginAnalysis ? "anonymous" : null;
    audio.src = track.url;
    audio.load();
    seek.value = "0";
    $("current-time").textContent = "0:00";
    $("duration-time").textContent = "0:00";
  }

  function setupAnalyser() {
    if (audioContext || !(window.AudioContext || window.webkitAudioContext)) return;
    const track = tracks[index];
    const sameOrigin = new URL(track.url, location.href).origin === location.origin;
    if (!tracks.every(item => new URL(item.url, location.href).origin === location.origin || config.allowCrossOriginAnalysis)) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioContext = new AudioContextClass();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 128;
      source = audioContext.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(audioContext.destination);
    } catch { audioContext = null; analyser = null; }
  }

  function draw() {
    if (!ctx || !canvas) return;
    const width = canvas.clientWidth || 480, height = canvas.clientHeight || 84;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const count = 48, gap = 3, bar = (width - gap * (count - 1)) / count;
    const data = new Uint8Array(analyser?.frequencyBinCount || count);
    if (analyser && !audio.paused) analyser.getByteFrequencyData(data);
    const now = performance.now() / 460;
    for (let i = 0; i < count; i++) {
      const level = analyser ? data[Math.floor(i * data.length / count)] / 255 :
        (audio.paused ? .045 : .12 + Math.abs(Math.sin(now + i * .43)) * .32 + Math.abs(Math.sin(now * .63 + i * .19)) * .14);
      const h = Math.max(3, level * (height - 10));
      const gradient = ctx.createLinearGradient(0, (height - h) / 2, 0, (height + h) / 2);
      gradient.addColorStop(0, "#b0ffca"); gradient.addColorStop(1, "#20bd68");
      ctx.fillStyle = gradient; ctx.globalAlpha = .55 + level * .45;
      ctx.beginPath(); ctx.roundRect(i * (bar + gap), (height - h) / 2, bar, h, 3); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function animate() {
    draw();
    if (!audio.paused) animationFrame = requestAnimationFrame(animate);
  }

  async function play() {
    if (!tracks.length) return;
    try {
      if (!audio.src) showTrack();
      setupAnalyser();
      if (audioContext?.state === "suspended") await audioContext.resume();
      await audio.play();
      playButton.textContent = "Ⅱ";
      playButton.setAttribute("aria-label", "Pause music");
      $("visualizer").classList.add("playing");
      note.textContent = "Now playing · Automatic next track and playlist repeat are enabled.";
      cancelAnimationFrame(animationFrame); animate();
    } catch {
      note.textContent = "Playback could not start. Check the audio URL and whether the host permits direct playback.";
      pause();
    }
  }

  function pause() {
    audio.pause();
    playButton.textContent = "▶";
    playButton.setAttribute("aria-label", "Play music");
    $("visualizer").classList.remove("playing");
    cancelAnimationFrame(animationFrame); draw();
  }

  function changeTrack(direction, autoplay = !audio.paused) {
    if (!tracks.length) return;
    if (shuffle && direction > 0 && tracks.length > 1) {
      let next = index;
      while (next === index) next = Math.floor(Math.random() * tracks.length);
      index = next;
    } else index = (index + direction + tracks.length) % tracks.length;
    failedAttempts = 0;
    showTrack();
    if (autoplay) play();
  }

  playButton.addEventListener("click", () => audio.paused ? play() : pause());
  previousButton.addEventListener("click", () => changeTrack(-1));
  nextButton.addEventListener("click", () => changeTrack(1));
  shuffleButton.addEventListener("click", () => {
    shuffle = !shuffle;
    shuffleButton.classList.toggle("active", shuffle);
    shuffleButton.setAttribute("aria-pressed", String(shuffle));
    note.textContent = shuffle ? "Shuffle is on · Random track order." : "Shuffle is off · Playlist order.";
  });
  muteButton.addEventListener("click", () => {
    audio.muted = !audio.muted;
    muteButton.textContent = audio.muted ? "◖×" : "◖))";
    muteButton.setAttribute("aria-label", audio.muted ? "Unmute music" : "Mute music");
  });
  volumeSlider.addEventListener("input", () => {
    audio.volume = Number(volumeSlider.value);
    volumeValue.textContent = Math.round(audio.volume * 100) + "%";
    if (audio.volume > 0 && audio.muted) { audio.muted = false; muteButton.textContent = "◖))"; }
  });
  seek.addEventListener("input", () => {
    seeking = true;
    if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value) / 1000 * audio.duration;
  });
  seek.addEventListener("change", () => { seeking = false; });
  audio.addEventListener("timeupdate", () => {
    $("current-time").textContent = time(audio.currentTime);
    if (!seeking && Number.isFinite(audio.duration) && audio.duration > 0) seek.value = String(Math.round(audio.currentTime / audio.duration * 1000));
  });
  audio.addEventListener("loadedmetadata", () => { $("duration-time").textContent = time(audio.duration); });
  audio.addEventListener("ended", () => changeTrack(1, true));
  audio.addEventListener("error", () => {
    if (!tracks.length) return;
    failedAttempts++;
    if (failedAttempts < tracks.length) {
      note.textContent = "Track unavailable. Skipping to the next song…";
      index = (index + 1) % tracks.length; showTrack(); play();
    } else {
      note.textContent = "The playlist could not be loaded. Check the configured audio URLs.";
      pause();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && audioContext?.state === "running") audioContext.suspend();
    else if (!document.hidden && !audio.paused && audioContext?.state === "suspended") audioContext.resume();
  });
  window.addEventListener("resize", draw);
  showTrack(); draw();
})();