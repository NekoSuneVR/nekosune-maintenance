(() => {
  const config = window.MAINTENANCE_CONFIG?.music;
  const audio = document.getElementById("music-audio");
  if (!config || !audio || !config.enabled) {
    const panel = document.querySelector(".music-panel");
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
  const tracks = (config.playlist || []).filter(track => track.url && /^https:\/\//i.test(track.url));
  let index = 0;

  audio.volume = Math.min(1, Math.max(0, Number(config.volume ?? 0.45)));
  volumeSlider.value = String(audio.volume);

  function showTrack() {
    if (!tracks.length) {
      title.textContent = "No music configured";
      artist.textContent = "Add HTTPS audio URLs in js/config.js";
      note.textContent = "The player is ready. Add direct MP3, OGG, WAV or stream URLs in the configuration file.";
      playButton.disabled = true;
      playButton.style.opacity = ".4";
      return;
    }
    const track = tracks[index];
    title.textContent = track.title || "Untitled track";
    artist.textContent = track.artist || "NekoSuneVR";
    audio.src = track.url;
    audio.load();
  }

  async function play() {
    if (!tracks.length) return;
    try {
      if (!audio.src) showTrack();
      await audio.play();
      playButton.textContent = "Ⅱ";
      playButton.setAttribute("aria-label", "Pause music");
      visualizer.classList.add("playing");
      note.textContent = "Now playing. Use the controls to change tracks or adjust volume.";
    } catch (error) {
      note.textContent = "Playback could not start. Check the audio URL and make sure the host allows direct playback.";
    }
  }
  function pause() {
    audio.pause();
    playButton.textContent = "▶";
    playButton.setAttribute("aria-label", "Play music");
    visualizer.classList.remove("playing");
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
  audio.addEventListener("ended", () => changeTrack(1));
  audio.addEventListener("error", () => {
    note.textContent = "This track could not be loaded. Check that the URL points directly to an audio file or supported stream.";
    pause();
  });
  showTrack();
})();
