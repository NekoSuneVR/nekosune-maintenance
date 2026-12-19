/* NoxivyaVT AudioLink-compatible music player for the maintenance page. */
(() => {
  const config = window.MAINTENANCE_CONFIG?.music;
  const audio = document.getElementById("music-audio");
  const panel = document.querySelector(".music-panel");
  if (!config || !audio || !config.enabled) { if (panel) panel.hidden = true; return; }

  const $ = id => document.getElementById(id);
  const title = $("track-title"), artist = $("track-artist");
  const playButton = $("play-toggle"), previousButton = $("previous-track"), nextButton = $("next-track");
  const muteButton = $("mute-toggle"), volumeSlider = $("volume-slider"), volumeValue = $("volume-value");
  const shuffleButton = $("shuffle-toggle"), repeatButton = $("repeat-toggle");
  const seek = $("track-seek"), note = $("music-note");
  const canvas = $("audio-visualizer"), ctx = canvas?.getContext("2d");
  const audioBaseUrl = config.audioBaseUrl || "https://noxivyavt.site";
  // Use the maintenance host proxy for NoxivyaVT media. Keeping audio same-origin
  // is required for Web Audio analyser access (AudioLink) and cover requests.
  const resolveMediaUrl = value => {
    const parsed = new URL(value, audioBaseUrl);
    if (parsed.hostname === new URL(audioBaseUrl).hostname) return parsed.pathname + parsed.search + parsed.hash;
    return parsed.href;
  };
  const fallbackTracks = (config.playlist || []).filter(track => track.url && (/^https:\/\//i.test(track.url) || track.url.startsWith("/audios/"))).map(track => ({ ...track, url: resolveMediaUrl(track.url) }));
  let tracks = [...fallbackTracks];
  let index = 0, shuffle = false, repeat = config.repeat || "all", seeking = false;
  let audioContext = null, analyser = null, source = null, animationFrame = 0;
  let audioLink = null;

  const clamp01 = value => Math.min(1, Math.max(0, value));
  const time = value => !Number.isFinite(value) ? "0:00" :
    Math.floor(value / 60) + ":" + String(Math.floor(value % 60)).padStart(2, "0");

  audio.volume = Math.min(1, Math.max(0, Number(config.volume ?? 0.45)));
  volumeSlider.value = String(audio.volume);
  volumeValue.textContent = Math.round(audio.volume * 100) + "%";

  function showTrack() {
    if (!tracks.length) {
      title.textContent = "No music configured";
      artist.textContent = "Add audio tracks in js/config.js";
      note.textContent = "The audio library could not be loaded.";
      playButton.disabled = true;
      return;
    }
    const track = tracks[index];
    title.textContent = track.title || "Untitled track";
    artist.textContent = [track.artist, track.album].filter(Boolean).join(" · ") || "NoxivyaVT Audio Library";
    $("track-count").textContent = (index + 1) + " / " + tracks.length;
    const art = $("album-art");
    art.replaceChildren();
    if (track.cover) {
      const image = document.createElement("img");
      image.src = track.cover;
      image.alt = (track.album || track.title || "Album") + " cover";
      image.loading = "lazy";
      image.onerror = () => { art.replaceChildren(); const fallback = document.createElement("span"); fallback.textContent = "NE"; art.append(fallback); };
      art.append(image);
    } else {
      const span = document.createElement("span");
      span.textContent = "NE";
      art.append(span);
    }
    audio.pause();
    audio.removeAttribute("crossorigin");
    audio.src = track.url || track.src;
    audio.load();
    seek.value = "0";
    $("current-time").textContent = "0:00";
    $("duration-time").textContent = "0:00";
    updateMediaSession(track);
    resetAudioLinkLevels();
  }

  async function refreshAudioLibrary({ initial = false } = {}) {
    const current = tracks[index];
    const currentId = current?.id || current?.url || current?.src;
    try {
      const response = await fetch(config.libraryEndpoint || "/api/audio-library", {
        method: "GET", cache: "no-store", headers: { "Accept": "application/json" }
      });
      if (!response.ok) throw new Error("Audio library returned HTTP " + response.status);
      const payload = await response.json();
      if (!Array.isArray(payload.tracks)) throw new Error("Audio library response has no tracks array");
      const discovered = payload.tracks
        .filter(track => track && typeof track.src === "string" && track.src.startsWith("/audios/"))
        .map(track => ({
          id: String(track.id || track.src),
          title: String(track.title || track.id || "Untitled track"),
          artist: String(track.artist || "NoxivyaVT"),
          album: String(track.album || ""),
          cover: typeof track.cover === "string" && track.cover.startsWith("/") ? resolveMediaUrl(track.cover) : null,
          src: track.src,
          url: resolveMediaUrl(track.src)
        }));
      if (!discovered.length) throw new Error("Audio library returned no playable tracks");
      const previousCount = tracks.length;
      const previousId = currentId;
      tracks = discovered;
      const nextIndex = previousId ? tracks.findIndex(track => track.id === previousId || track.src === previousId) : -1;
      const currentStillExists = nextIndex >= 0;
      if (currentStillExists) index = nextIndex;
      else index = Math.min(index, tracks.length - 1);
      if (initial || !currentStillExists) showTrack();
      else {
        const activeTrack = tracks[index];
        $("track-count").textContent = (index + 1) + " / " + tracks.length;
        title.textContent = activeTrack.title || "Untitled track";
        artist.textContent = [activeTrack.artist, activeTrack.album].filter(Boolean).join(" · ") || "NoxivyaVT Audio Library";
        updateMediaSession(activeTrack);
        const art = $("album-art");
        const image = art.querySelector("img");
        if (activeTrack.cover && image && image.src !== new URL(activeTrack.cover, location.href).href) image.src = activeTrack.cover;
        else if (activeTrack.cover && !image) {
          const cover = document.createElement("img");
          cover.src = activeTrack.cover;
          cover.alt = (activeTrack.album || activeTrack.title || "Album") + " cover";
          cover.loading = "lazy";
          cover.onerror = () => { art.replaceChildren(); const fallback = document.createElement("span"); fallback.textContent = "NE"; art.append(fallback); };
          art.replaceChildren(cover);
        }
      }
      if (initial || previousCount !== tracks.length) {
        note.textContent = tracks.length + " tracks loaded from the live NoxivyaVT audio library.";
      }
      return true;
    } catch (error) {
      if (!tracks.length) tracks = [...fallbackTracks];
      if (initial) {
        if (tracks.length) showTrack();
        note.textContent = "Live audio library unavailable; using the saved playlist. " + error.message;
      }
      return false;
    }
  }

  function updateMediaSession(track) {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title, artist: track.artist || "NoxivyaVT", album: track.album || "NoxivyaVT Audio Library",
      artwork: track.cover ? [{ src: track.cover, sizes: "512x512", type: "image/jpeg" }] : []
    });
  }

  function setupAudioLink() {
    // Cross-origin media routed through Web Audio can be muted by browser CORS
    // protections. Let the native audio element play those URLs directly.
    try {
      const mediaOrigin = new URL(audio.currentSrc || audio.src, location.href).origin;
      if (mediaOrigin !== location.origin) {
        resetAudioLinkCss();
        return;
      }
    } catch { return; }
    if (audioContext || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioContext = new AudioContextClass();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.12;
      source = audioContext.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      audioLink = {
        data: new Uint8Array(analyser.frequencyBinCount),
        previous: new Uint8Array(analyser.frequencyBinCount),
        time: new Uint8Array(analyser.fftSize),
        lastFrameAt: performance.now(), gain: 1,
        floors: [.02,.02,.02,.02], peaks: [.28,.28,.28,.28],
        previousLevels: [0,0,0,0], fluxBaselines: [.006,.006,.006,.006],
        impulses: [0,0,0,0], filtered: [0,0,0,0], pulse: 0, energy: 0
      };
      document.documentElement.dataset.audiolink = "active";
    } catch (error) {
      audioContext = null; analyser = null; source = null; audioLink = null;
      note.textContent = "AudioLink analysis is unavailable in this browser; music playback can still be used.";
    }
  }

  const bottomFrequency = 13.75, expBins = 24, totalBins = 240;
  const bandFrequency = position => bottomFrequency * Math.pow(2,
    ((.123 + (1 - .123) * position) * totalBins) / expBins);
  const bandRanges = [
    [bandFrequency(0),bandFrequency(.25)],[bandFrequency(.25),bandFrequency(.5)],
    [bandFrequency(.5),bandFrequency(.75)],[bandFrequency(.75),bandFrequency(1)]
  ];

  function bandEnergy(data,minHz,maxHz,sampleRate,fftSize) {
    const hzPerBin=sampleRate/fftSize,start=Math.max(1,Math.floor(minHz/hzPerBin));
    const end=Math.min(data.length-1,Math.ceil(maxHz/hzPerBin));
    if(end<=start)return 0;
    let sum=0,count=0;
    for(let i=start;i<=end;i++){const v=data[i]/255;sum+=v*v;count++;}
    return Math.min(1,Math.pow(Math.sqrt(sum/Math.max(1,count))*1.22,.82));
  }
  function spectralFlux(current,previous,minHz,maxHz,sampleRate,fftSize) {
    const hzPerBin=sampleRate/fftSize,start=Math.max(1,Math.floor(minHz/hzPerBin));
    const end=Math.min(current.length-1,Math.ceil(maxHz/hzPerBin));
    if(end<=start)return 0;
    let flux=0,weight=0;
    for(let i=start;i<=end;i++){
      const delta=(current[i]-previous[i])/255;if(delta<=0)continue;
      const position=(i-start)/Math.max(1,end-start),w=.7+Math.sin(position*Math.PI)*.3;
      flux+=delta*delta*w;weight+=w;
    }
    return Math.sqrt(flux/Math.max(1,weight));
  }
  function rms(data) {
    let sum=0;for(let i=0;i<data.length;i++){const sample=(data[i]-128)/128;sum+=sample*sample;}
    return Math.sqrt(sum/Math.max(1,data.length));
  }
  function smooth(previous,next,attack,release) {
    return previous+(next-previous)*(next>previous?attack:release);
  }
  function resetAudioLinkLevels() {
    if(!audioLink)return;
    audioLink.floors=[.02,.02,.02,.02];audioLink.peaks=[.28,.28,.28,.28];
    audioLink.previousLevels=[0,0,0,0];audioLink.fluxBaselines=[.006,.006,.006,.006];
    audioLink.impulses=[0,0,0,0];audioLink.filtered=[0,0,0,0];
    audioLink.previous.fill(0);audioLink.pulse=0;audioLink.energy=0;audioLink.gain=1;
    const root=document.documentElement;
    ["bass","low","mid","treble","bass-filtered","low-filtered","mid-filtered","treble-filtered","energy","glow","bass-pulse"].forEach(k=>root.style.setProperty("--al-"+k,"0"));
    root.style.setProperty("--al-auto-gain","1");
  }
  function resetAudioLinkCss() {
    const root=document.documentElement;delete root.dataset.audiolink;
    ["bass","low","mid","treble","energy","glow","bass-pulse","bass-filtered","low-filtered","mid-filtered","treble-filtered"].forEach(k=>root.style.setProperty("--al-"+k,"0"));
    root.style.setProperty("--al-hue","270");root.style.setProperty("--al-auto-gain","1");
  }
  function tickAudioLink(now) {
    if(!audioLink||!analyser||!audioContext)return;
    const state=audioLink;analyser.getByteFrequencyData(state.data);analyser.getByteTimeDomainData(state.time);
    const dt=Math.min(.1,Math.max(1/240,(now-state.lastFrameAt)/1000));state.lastFrameAt=now;
    const sampleRate=audioContext.sampleRate,fftSize=analyser.fftSize;
    const raw=bandRanges.map(([a,b])=>bandEnergy(state.data,a,b,sampleRate,fftSize));
    const flux=bandRanges.map(([a,b])=>spectralFlux(state.data,state.previous,a,b,sampleRate,fftSize));
    const level=rms(state.time)*state.gain;
    if(level<.13)state.gain=Math.min(2.4,state.gain+.22*dt);
    else if(level>.26)state.gain=Math.max(.62,state.gain-.34*dt);

    for(let band=0;band<4;band++){
      const value=Math.min(1,raw[band]*state.gain);
      state.floors[band]+=(value-state.floors[band])*(value<state.floors[band]?.08:.0015);
      if(value>state.peaks[band])state.peaks[band]+=(value-state.peaks[band])*.18;
      else state.peaks[band]+=(Math.max(state.floors[band]+.12,value)-state.peaks[band])*.0025;
      const span=Math.max(.08,state.peaks[band]-state.floors[band]);
      const normalized=clamp01((value-state.floors[band])/span);
      const rise=Math.max(0,normalized-state.previousLevels[band]);state.previousLevels[band]=normalized;
      const baseline=state.fluxBaselines[band];
      state.fluxBaselines[band]+=(flux[band]-baseline)*(flux[band]>baseline?.012:.035);
      const threshold=Math.max(.0028,state.fluxBaselines[band]*1.75);
      const onsetFlux=clamp01((flux[band]-threshold)/Math.max(.006,threshold*2.4));
      const onset=clamp01(onsetFlux*.82+rise*1.35);
      const release=Math.exp(-dt/(band===0?.085:.105));
      state.impulses[band]=Math.max(onset,state.impulses[band]*release);
      state.filtered[band]=smooth(state.filtered[band],normalized,.16,.045);
    }
    state.previous.set(state.data);
    const [bass,low,mid,treble]=state.impulses;
    const [bassF,lowF,midF,trebleF]=state.filtered;
    state.pulse=bass>.12?Math.max(state.pulse,clamp01(bass*1.08)):state.pulse*Math.exp(-dt/.075);
    state.energy=smooth(state.energy,clamp01(bassF*.26+lowF*.28+midF*.27+trebleF*.19),.14,.04);
    const glow=clamp01(state.energy*.18+bassF*.07+mid*.08+treble*.06+state.pulse*.72);
    const root=document.documentElement,vars={
      "--al-bass":bass,"--al-low":low,"--al-mid":mid,"--al-treble":treble,
      "--al-bass-filtered":bassF,"--al-low-filtered":lowF,"--al-mid-filtered":midF,
      "--al-treble-filtered":trebleF,"--al-energy":state.energy,"--al-glow":glow,
      "--al-bass-pulse":state.pulse,"--al-auto-gain":state.gain,
      "--al-hue":Math.round(260+mid*20+trebleF*34)
    };
    Object.entries(vars).forEach(([key,value])=>root.style.setProperty(key,Number(value).toFixed(4)));
  }

  function draw() {
    if(!ctx||!canvas)return;
    const width=canvas.clientWidth||480,height=canvas.clientHeight||84,dpr=window.devicePixelRatio||1;
    if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    const count=48,gap=3,bar=(width-gap*(count-1))/count;
    const data=new Uint8Array(analyser?.frequencyBinCount||count);
    if(analyser&&!audio.paused)analyser.getByteFrequencyData(data);
    const now=performance.now()/460;
    for(let i=0;i<count;i++){
      const level=analyser?data[Math.floor(i*data.length/count)]/255:
        (audio.paused?.045:.12+Math.abs(Math.sin(now+i*.43))*.32+Math.abs(Math.sin(now*.63+i*.19))*.14);
      const h=Math.max(3,level*(height-10));
      const gradient=ctx.createLinearGradient(0,(height-h)/2,0,(height+h)/2);
      gradient.addColorStop(0,"#b0ffca");gradient.addColorStop(1,"#20bd68");
      ctx.fillStyle=gradient;ctx.globalAlpha=.55+level*.45;
      ctx.beginPath();ctx.roundRect(i*(bar+gap),(height-h)/2,bar,h,3);ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function animate() {
    if(!audio.paused&&audioLink)tickAudioLink(performance.now());
    draw();
    if(!audio.paused)animationFrame=requestAnimationFrame(animate);
  }

  async function play() {
    if(!tracks.length)return;
    try{
      // Start the media element first. AudioContext resume is best-effort and
      // must never prevent ordinary playback when a browser rejects it.
      setupAudioLink();
      const resumeAudio = audioContext?.state === "suspended"
        ? audioContext.resume().catch(() => null)
        : Promise.resolve();
      await audio.play();
      await resumeAudio;
      playButton.textContent="Ⅱ";playButton.setAttribute("aria-label","Pause music");
      note.textContent=audioLink
        ? "AudioLink active · Live bass, low-mid, high-mid and treble response."
        : "Music playing · AudioLink analysis is unavailable for this audio connection.";
      cancelAnimationFrame(animationFrame);animate();
    }catch(error){
      const mediaError = audio.error;
      const details = mediaError
        ? "Media error " + mediaError.code + (mediaError.message ? ": " + mediaError.message : "")
        : (error?.message || "Unknown playback error");
      note.textContent="Playback failed · " + details + " · Requested: " + (audio.currentSrc || audio.src);
      pause();
    }
  }
  function pause() {
    audio.pause();playButton.textContent="▶";playButton.setAttribute("aria-label","Play music");
    cancelAnimationFrame(animationFrame);resetAudioLinkLevels();draw();
  }
  function changeTrack(direction,autoplay=!audio.paused) {
    if(!tracks.length)return;
    if(shuffle&&direction>0&&tracks.length>1){
      let next=index;while(next===index)next=Math.floor(Math.random()*tracks.length);index=next;
    }else index=(index+direction+tracks.length)%tracks.length;
    showTrack();if(autoplay)play();
  }
  function next() {
    if(index===tracks.length-1&&repeat==="off"){pause();audio.currentTime=0;return;}
    changeTrack(1,true);
  }
  function previous() {
    if(audio.currentTime>4){audio.currentTime=0;return;}
    changeTrack(-1);
  }
  function cycleRepeat() {
    repeat=repeat==="off"?"all":repeat==="all"?"one":"off";
    repeatButton.classList.toggle("active",repeat!=="off");
    repeatButton.setAttribute("aria-pressed",String(repeat!=="off"));
    repeatButton.title="Repeat: "+repeat;
    note.textContent="Repeat "+(repeat==="one"?"current track":repeat==="all"?"playlist":"off")+".";
  }

  playButton.addEventListener("click",()=>audio.paused?play():pause());
  previousButton.addEventListener("click",previous);
  nextButton.addEventListener("click",next);
  shuffleButton.addEventListener("click",()=>{
    shuffle=!shuffle;shuffleButton.classList.toggle("active",shuffle);
    shuffleButton.setAttribute("aria-pressed",String(shuffle));
    note.textContent=shuffle?"Shuffle is on · Random track order.":"Shuffle is off · Playlist order.";
  });
  repeatButton?.addEventListener("click",cycleRepeat);
  muteButton.addEventListener("click",()=>{
    audio.muted=!audio.muted;muteButton.textContent=audio.muted?"◖×":"◖))";
    muteButton.setAttribute("aria-label",audio.muted?"Unmute music":"Mute music");
  });
  volumeSlider.addEventListener("input",()=>{
    audio.volume=Number(volumeSlider.value);volumeValue.textContent=Math.round(audio.volume*100)+"%";
    if(audio.volume>0&&audio.muted){audio.muted=false;muteButton.textContent="◖))";}
  });
  seek.addEventListener("input",()=>{
    seeking=true;if(Number.isFinite(audio.duration))audio.currentTime=Number(seek.value)/1000*audio.duration;
  });
  seek.addEventListener("change",()=>{seeking=false;});
  audio.addEventListener("timeupdate",()=>{
    $("current-time").textContent=time(audio.currentTime);
    if(!seeking&&Number.isFinite(audio.duration)&&audio.duration>0)seek.value=String(Math.round(audio.currentTime/audio.duration*1000));
  });
  audio.addEventListener("loadedmetadata",()=>{$("duration-time").textContent=time(audio.duration);});
  audio.addEventListener("ended",()=>{
    if(repeat==="one"){audio.currentTime=0;play();return;}
    if(index<tracks.length-1||repeat==="all")changeTrack(1,true);
    else pause();
  });
  audio.addEventListener("error",()=>{
    note.textContent="This track could not be loaded. Check the Nginx /audios/ proxy and the track URL.";
    pause();
  });
  if("mediaSession" in navigator){
    navigator.mediaSession.setActionHandler("play",()=>play());
    navigator.mediaSession.setActionHandler("pause",pause);
    navigator.mediaSession.setActionHandler("nexttrack",next);
    navigator.mediaSession.setActionHandler("previoustrack",previous);
  }
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden&&audioContext?.state==="running")audioContext.suspend();
    else if(!document.hidden&&!audio.paused&&audioContext?.state==="suspended")audioContext.resume();
  });
  window.addEventListener("resize",draw);
  showTrack();draw();
  refreshAudioLibrary({ initial: true }).then(() => {
    window.setInterval(() => refreshAudioLibrary(), Number(config.refreshMs) > 0 ? Number(config.refreshMs) : 300000);
  });
  window.addEventListener("focus", () => refreshAudioLibrary());
})();