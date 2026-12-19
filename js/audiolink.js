(() => {
  "use strict";
  const audio = document.getElementById("music-audio");
  if (!audio) return;
  const root = document.documentElement;
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = (previous, next, attack, release) =>
    previous + (next - previous) * (next > previous ? attack : release);
  const bottom = 13.75, expBins = 24, totalBins = 240, floor = 0.123, ceiling = 1;
  const frequencyAt = position =>
    bottom * Math.pow(2, ((floor + (ceiling - floor) * position) * totalBins) / expBins);
  const bands = [
    [frequencyAt(0), frequencyAt(0.25)],
    [frequencyAt(0.25), frequencyAt(0.5)],
    [frequencyAt(0.5), frequencyAt(0.75)],
    [frequencyAt(0.75), frequencyAt(1)]
  ];
  let analyser = null, state = null, frame = 0;
  const zero = () => {
    ["bass","low","mid","treble","bass-filtered","low-filtered","mid-filtered","treble-filtered","energy","glow","bass-pulse"].forEach(name => root.style.setProperty("--al-" + name, "0"));
    root.style.setProperty("--al-hue", "145");
    delete root.dataset.audiolink;
  };
  const rms = data => {
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const sample = (data[i] - 128) / 128;
      sum += sample * sample;
    }
    return Math.sqrt(sum / Math.max(1, data.length));
  };
  const binRange = (sampleRate, fftSize, length, low, high) => {
    const hzPerBin = sampleRate / fftSize;
    return [Math.max(1, Math.floor(low / hzPerBin)), Math.min(length - 1, Math.ceil(high / hzPerBin))];
  };
  const energy = (data, sampleRate, fftSize, low, high) => {
    const [start,end] = binRange(sampleRate,fftSize,data.length,low,high);
    if (end <= start) return 0;
    let sum=0,count=0;
    for(let i=start;i<=end;i++){const value=data[i]/255;sum+=value*value;count++;}
    return Math.min(1,Math.pow(Math.sqrt(sum/Math.max(1,count))*1.22,0.82));
  };
  const flux = (current, previous, sampleRate, fftSize, low, high) => {
    const [start,end] = binRange(sampleRate,fftSize,current.length,low,high);
    if(end<=start)return 0;
    let sum=0,weight=0;
    for(let i=start;i<=end;i++){
      const delta=(current[i]-previous[i])/255;
      if(delta<=0)continue;
      const position=(i-start)/Math.max(1,end-start);
      const w=0.7+Math.sin(position*Math.PI)*0.3;
      sum+=delta*delta*w;weight+=w;
    }
    return Math.sqrt(sum/Math.max(1,weight));
  };
  const reset = () => {
    cancelAnimationFrame(frame);
    analyser=null;state=null;zero();
  };
  const start = () => {
    analyser=window.__MAINTENANCE_AUDIO_ANALYSER || null;
    if(!analyser)return;
    const size=analyser.frequencyBinCount;
    state={
      data:new Uint8Array(size),previous:new Uint8Array(size),time:new Uint8Array(analyser.fftSize),
      gain:1,floors:[0.02,0.02,0.02,0.02],peaks:[0.28,0.28,0.28,0.28],
      levels:[0,0,0,0],baselines:[0.006,0.006,0.006,0.006],
      impulses:[0,0,0,0],filtered:[0,0,0,0],pulse:0,energy:0,last:performance.now()
    };
    root.dataset.audiolink="active";
    const tick = now => {
      if(!state||audio.paused)return;
      analyser.getByteFrequencyData(state.data);
      analyser.getByteTimeDomainData(state.time);
      const dt=Math.min(0.1,Math.max(1/240,(now-state.last)/1000));
      state.last=now;
      const sampleRate=analyser.context.sampleRate,fftSize=analyser.fftSize;
      const raw=bands.map(([lo,hi])=>energy(state.data,sampleRate,fftSize,lo,hi));
      const changes=bands.map(([lo,hi])=>flux(state.data,state.previous,sampleRate,fftSize,lo,hi));
      const level=rms(state.time)*state.gain;
      if(level<0.13)state.gain=Math.min(2.4,state.gain+0.22*dt);
      else if(level>0.26)state.gain=Math.max(0.62,state.gain-0.34*dt);
      for(let band=0;band<4;band++){
        const value=Math.min(1,raw[band]*state.gain);
        state.floors[band]+=(value-state.floors[band])*(value<state.floors[band]?0.08:0.0015);
        if(value>state.peaks[band])state.peaks[band]+=(value-state.peaks[band])*0.18;
        else state.peaks[band]+=(Math.max(state.floors[band]+0.12,value)-state.peaks[band])*0.0025;
        const normalized=clamp((value-state.floors[band])/Math.max(0.08,state.peaks[band]-state.floors[band]));
        const rise=Math.max(0,normalized-state.levels[band]);
        state.levels[band]=normalized;
        const baseline=state.baselines[band];
        state.baselines[band]+=(changes[band]-baseline)*(changes[band]>baseline?0.012:0.035);
        const threshold=Math.max(0.0028,state.baselines[band]*1.75);
        const onset=clamp(clamp((changes[band]-threshold)/Math.max(0.006,threshold*2.4))*0.82+rise*1.35);
        const release=Math.exp(-dt/(band===0?0.085:0.105));
        state.impulses[band]=Math.max(onset,state.impulses[band]*release);
        state.filtered[band]=smooth(state.filtered[band],normalized,0.16,0.045);
      }
      state.previous.set(state.data);
      const [bass,low,mid,treble]=state.impulses;
      const [bassSmooth,lowSmooth,midSmooth,trebleSmooth]=state.filtered;
      state.pulse=bass>0.12?Math.max(state.pulse,clamp(bass*1.08)):state.pulse*Math.exp(-dt/0.075);
      state.energy=smooth(state.energy,clamp(bassSmooth*0.26+lowSmooth*0.28+midSmooth*0.27+trebleSmooth*0.19),0.14,0.04);
      const glow=clamp(state.energy*0.18+bassSmooth*0.07+mid*0.08+treble*0.06+state.pulse*0.72);
      const values={
        bass,low,mid,treble,"bass-filtered":bassSmooth,"low-filtered":lowSmooth,
        "mid-filtered":midSmooth,"treble-filtered":trebleSmooth,
        energy:state.energy,glow,"bass-pulse":state.pulse
      };
      Object.entries(values).forEach(([key,value])=>root.style.setProperty("--al-"+key,value.toFixed(4)));
      root.style.setProperty("--al-hue",String(Math.round(260+mid*20+trebleSmooth*34)));
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
  };
  audio.addEventListener("play",start);
  audio.addEventListener("pause",reset);
  audio.addEventListener("ended",reset);
  window.addEventListener("pagehide",reset);
  if(!audio.paused)start();
})();