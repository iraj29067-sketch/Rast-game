export function createAudioSystem() {
  const bgAudio = new Audio(encodeURI("./14. Old Ambience 3 (Basement Door Open).mp3"));
  bgAudio.loop = true;
  bgAudio.preload = "auto";

  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: "Night Ambience",
      artist: "Rast Game",
      album: "Secret Neighbor Prototype",
      artwork: [{ src: "./cover.png", sizes: "512x512", type: "image/png" }]
    });
    navigator.mediaSession.setActionHandler("play", () => bgAudio.play().catch(() => {}));
    navigator.mediaSession.setActionHandler("pause", () => bgAudio.pause());
  }

  let audioCtx = null;
  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playBgMusic() {
    bgAudio.play().catch(() => {});
  }

  function playFootstep(surface = "grass", running = false) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const bufferSize = Math.floor(audioCtx.sampleRate * 0.085);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    if (surface === "wood") {
      filter.frequency.setValueAtTime(running ? 430 : 320, now);
      filter.Q.setValueAtTime(1.6, now);
    } else if (surface === "road") {
      filter.frequency.setValueAtTime(running ? 1150 : 900, now);
      filter.Q.setValueAtTime(1.1, now);
    } else {
      filter.frequency.setValueAtTime(running ? 680 : 520, now);
      filter.Q.setValueAtTime(0.8, now);
    }

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(running ? 0.15 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
  }

  function playDoorCreak(opening = true) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const dur = 0.26;
    const osc = audioCtx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(opening ? 390 : 330, now);
    osc.frequency.linearRampToValueAtTime(opening ? 520 : 260, now + dur * 0.7);

    const hp = audioCtx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(280, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(hp);
    hp.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playDrawerWoodSound(opening = true) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const dur = 0.22;
    const bufferSize = Math.floor(audioCtx.sampleRate * dur);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(opening ? 290 : 240, now);
    filter.frequency.linearRampToValueAtTime(opening ? 380 : 195, now + dur);
    filter.Q.setValueAtTime(3.2, now);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.004, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
  }

  return {
    ensureAudioCtx,
    playBgMusic,
    playFootstep,
    playDoorCreak,
    playDrawerWoodSound
  };
}
