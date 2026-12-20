export class GameMusicController {
  constructor(tracks, options = {}) {
    this.tracks = tracks;
    this.currentIndex = 0;
    this.audio = new Audio();
    this.audio.preload = "metadata";
    this.audio.crossOrigin = "anonymous";
    this.audio.volume = options.volume ?? 0.7;

    this.audioCtx = null;
    this.sourceNode = null;
    this.gainNode = null;
    this.filterNode = null;
    this.positionTimer = null;

    this.gameTitle = options.gameTitle || "Rast Game";
    this.onTrackChange = options.onTrackChange || null;
    this.onStateChange = options.onStateChange || null;

    this._bindEvents();
    this._loadTrack(0, false);
  }

  _initWebAudio() {
    if (this.audioCtx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.audioCtx = new AudioContextClass();
    this.sourceNode = this.audioCtx.createMediaElementSource(this.audio);

    this.filterNode = this.audioCtx.createBiquadFilter();
    this.filterNode.type = "lowpass";
    this.filterNode.frequency.value = 18000;

    this.gainNode = this.audioCtx.createGain();
    this.gainNode.gain.value = 1.0;

    this.sourceNode.connect(this.filterNode);
    this.filterNode.connect(this.gainNode);
    this.gainNode.connect(this.audioCtx.destination);
  }

  _loadTrack(index, autoPlay = false) {
    if (!this.tracks.length) return;
    this.currentIndex = (index + this.tracks.length) % this.tracks.length;
    const track = this.tracks[this.currentIndex];

    this.audio.src = track.src;
    this.audio.load();
    this._updateMediaMetadata(track);

    if (this.onTrackChange) {
      this.onTrackChange(track, this.currentIndex);
    }

    if (autoPlay) {
      this.play().catch(() => {});
    }
  }

  async play() {
    this._initWebAudio();
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      await this.audioCtx.resume().catch(() => {});
    }
    await this.audio.play();
    this._setPlaybackState("playing");
    this._startPositionSync();
  }

  pause() {
    this.audio.pause();
    this._setPlaybackState("paused");
    this._stopPositionSync();
  }

  async toggle() {
    if (this.audio.paused) {
      await this.play().catch(() => {});
    } else {
      this.pause();
    }
  }

  next() {
    this._loadTrack(this.currentIndex + 1, !this.audio.paused);
  }

  prev() {
    if (this.audio.currentTime > 3) {
      this.seek(0);
      return;
    }
    this._loadTrack(this.currentIndex - 1, !this.audio.paused);
  }

  seek(seconds) {
    const duration = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
    const target = Math.max(0, Math.min(seconds, duration || seconds));
    this.audio.currentTime = target;
    this._updatePositionState();
  }

  _setPlaybackState(state) {
    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = state;
    }
    if (this.onStateChange) {
      this.onStateChange(state === "playing");
    }
  }

  _updateMediaMetadata(track) {
    if (!("mediaSession" in navigator)) return;

    const artwork = track.cover
      ? [{ src: track.cover, sizes: "512x512", type: track.coverType || "image/png" }]
      : [];

    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist || this.gameTitle,
      album: this.gameTitle,
      artwork
    });
  }

  _updatePositionState() {
    if (!("mediaSession" in navigator)) return;
    if (typeof navigator.mediaSession.setPositionState !== "function") return;

    const duration = this.audio.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;

    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: this.audio.playbackRate || 1,
        position: Math.min(this.audio.currentTime || 0, duration)
      });
    } catch {}
  }

  _startPositionSync() {
    this._stopPositionSync();
    this._updatePositionState();
    this.positionTimer = setInterval(() => {
      this._updatePositionState();
    }, 1000);
  }

  _stopPositionSync() {
    if (this.positionTimer) {
      clearInterval(this.positionTimer);
      this.positionTimer = null;
    }
  }

  _bindEvents() {
    this.audio.addEventListener("loadedmetadata", () => this._updatePositionState());
    this.audio.addEventListener("play", () => {
      this._setPlaybackState("playing");
      this._startPositionSync();
    });
    this.audio.addEventListener("pause", () => {
      this._setPlaybackState("paused");
      this._stopPositionSync();
    });
    this.audio.addEventListener("ended", () => {
      if (this.tracks.length > 1) {
        this.next();
      } else {
        this.seek(0);
        this.play().catch(() => {});
      }
    });

    if (!("mediaSession" in navigator)) return;

    navigator.mediaSession.setActionHandler("play", () => this.play().catch(() => {}));
    navigator.mediaSession.setActionHandler("pause", () => this.pause());
    navigator.mediaSession.setActionHandler("nexttrack", () => this.next());
    navigator.mediaSession.setActionHandler("previoustrack", () => this.prev());
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (typeof details.seekTime === "number") {
        this.seek(details.seekTime);
      }
    });
    navigator.mediaSession.setActionHandler("seekbackward", (details) => {
      this.seek((this.audio.currentTime || 0) - (details.seekOffset || 10));
    });
    navigator.mediaSession.setActionHandler("seekforward", (details) => {
      this.seek((this.audio.currentTime || 0) + (details.seekOffset || 10));
    });
  }
}
