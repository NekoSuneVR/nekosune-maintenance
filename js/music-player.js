(() => {
  const config = window.MAINTENANCE_CONFIG?.music;
  const audio = document.getElementById("music-audio");
  const panel = document.querySelector(".music-panel");
  if (!config || !audio || !config.enabled) {
    if (panel) panel.hidden = true;
    return;
  }

  const title = document.getElementById("track-title");
  const artist = document.getElementById("track-artist");
  const playButton = document.getElementById("play-toggle");
  const previousButton = document.getElementById("previous-track");
  const nextButton = document.getElementById("next-track");
  const muteButton = document.getElementById("mute-toggle");
  const volumeSlider = document.getElementById("volume-slider");
  const visualizer = document.getElementById("visualizer");
  const note = document.getElementById("music-note");
  const tracks = (config.playlist || []).filter(track => track.url && /^(https?:)?\\/\\//i.test(track.url));
  let index = 0;
  let audioContext = null;
  let analyser = null;
  let source = null;
  let animationFrame = 0;

  audio.volume = Math.min(1, Math.max(0, Number(config.volume ?? 0.45)));
  if (volumeSlider) volumeSlider.value = String(audio.volume);

  function setPlayingUi(playing) {
    playButton.textContent = playing ? "Ⅱ" : "▶";
    playButton.setAttribute("aria-label", playing ? "Pause music" : "Play music");
    visualizer.classList.toggle("playing", playing);
  }

  function showTrack() {
    if (!tracks.length) {
      title.textContent = "No music configured";
      artist.textContent = "Add direct audio URLs in js/config.js";
      note.textContent = "Add MP3, OGG or WAV audio URLs to the playlist configuration.";
      playButton.disabled = true;
      return;
    }
    const track = tracks[index];
    title.textContent = track.title || "Untitled track";
    artist.textContent = track.artist || "NekoSuneVR";
    audio.src = track.url;
    audio.load();
    note.textContent = `Track ${index + 1} of ${tracks.length} · Auto-next is enabled.`;
  }

  function startVisualizer() {
    if (!analyser) return;
    const bars = [...visualizer.querySelectorAll("i")];
    const data = new Uint8Array(analyser.frequencyBinCount);
    const draw = () => {
      analyser.getByteFrequencyData(data);
      bars.forEach((bar, i) => {
        const value = data[Math.floor(i * data.length / bars.length)] / 255;
        bar.style.height = `${Math.max(4, 4 + value * 28)}px`;
        bar.style.opacity = String(0.45 + value * 0.55);
      });
      animationFrame = requestAnimationFrame(draw);
    };
    cancelAnimationFrame(animationFrame);
    draw();
  }

  function setupAudioAnalysis() {
    if (audioContext || !window.AudioContext) return;
    const trackUrl = new URL(tracks[index].url, window.location.href);
    const sameOrigin = trackUrl.origin === window.location.origin;
    if (!sameOrigin && !config.allowCrossOriginAnalysis) {
      note.textContent = "Audio is playing. Live spectrum mode needs same-origin audio or CORS enabled on the audio host.";
      return;
    }
    try {
      audio.crossOrigin = "anonymous";
      audioContext = new AudioContext();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 128;
      source = audioContext.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(audioContext.destination);
    } catch {
      analyser = null;
    }
  }

  async function play() {
    if (!tracks.length) return;
    try {
      if (!audio.src) showTrack();
      setupAudioAnalysis();
      if (audioContext?.state === "suspended") await audioContext.resume();
      await audio.play();
      setPlayingUi(true);
      if (analyser) startVisualizer();
      else note.textContent = `Now playing · Track ${index + 1} of ${tracks.length} · Automatic playlist is on.`;
    } catch {
      note.textContent = "Playback could not start. Check the audio URL and whether the audio host permits playback.";
      setPlayingUi(false);
    }
  }

  function pause() {
    audio.pause();
    setPlayingUi(false);
    cancelAnimationFrame(animationFrame);
  }

  function changeTrack(direction) {
    if (!tracks.length) return;
    const wasPlaying = !audio.paused;
    index = (index + direction + tracks.length) % tracks.length;
    showTrack();
    if (wasPlaying) play();
  }

  playButton.addEventListener("click", () => audio.paused ? play() : pause());
  previousButton.addEventListener("click", () => changeTrack(-1));
  nextButton.addEventListener("click", () => changeTrack(1));
  muteButton.addEventListener("click", () => {
    audio.muted = !audio.muted;
    muteButton.textContent = audio.muted ? "◖×" : "◖))";
    muteButton.setAttribute("aria-label", audio.muted ? "Unmute music" : "Mute music");
  });
  volumeSlider.addEventListener("input", () => {
    audio.volume = Number(volumeSlider.value);
    if (audio.volume > 0 && audio.muted) {
      audio.muted = false;
      muteButton.textContent = "◖))";
    }
  });
  audio.addEventListener("play", () => setPlayingUi(true));
  audio.addEventListener("pause", () => setPlayingUi(false));
  audio.addEventListener("ended", () => {
    if (!tracks.length) return;
    index = (index + 1) % tracks.length;
    showTrack();
    play();
  });
  audio.addEventListener("error", () => {
    note.textContent = "This track failed to load. Skipping to the next track…";
    if (tracks.length > 1) {
      index = (index + 1) % tracks.length;
      showTrack();
      if (!audio.paused) play();
    }
  });
  showTrack();
})();