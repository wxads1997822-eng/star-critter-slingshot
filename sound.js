(function () {
  'use strict';

  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var masterGain = null;
  var noiseBuffer = null;
  var lastPlayed = Object.create(null);
  var wavUrls = {
    uiClick: 'assets/sfx/btn_click.wav',
    scorePing: 'assets/sfx/score_ding.wav'
  };
  var wavBuffers = Object.create(null);
  var wavLoading = Object.create(null);

  function canFetchWav() {
    try {
      return typeof fetch === 'function' &&
        window.location &&
        window.location.protocol !== 'file:';
    } catch (e) {
      return false;
    }
  }

  function preloadWav(key) {
    if (!wavUrls[key] || wavBuffers[key] || wavLoading[key]) return;
    if (!canFetchWav()) return;
    var audioCtx = ensureContext();
    if (!audioCtx || typeof audioCtx.decodeAudioData !== 'function') return;
    wavLoading[key] = true;
    try {
      fetch(wavUrls[key])
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.arrayBuffer();
        })
        .then(function (arr) {
          return audioCtx.decodeAudioData(arr);
        })
        .then(function (decoded) {
          wavBuffers[key] = decoded;
        })
        .catch(function () {
          wavLoading[key] = false;
        });
    } catch (e) {
      wavLoading[key] = false;
    }
  }

  function playWavOrFallback(key, playbackRate, volume, fallbackFn) {
    var rate = clamp(playbackRate != null ? playbackRate : 1, 0.5, 2.0);
    var vol = clamp(volume != null ? volume : 0.72, 0.05, 1.0);

    // 1. Prefer decoded Web Audio buffer for crisp, zero-latency polyphonic playback
    var audioCtx = ensureContext();
    if (audioCtx && masterGain && wavBuffers[key]) {
      try {
        var src = audioCtx.createBufferSource();
        var gain = audioCtx.createGain();
        src.buffer = wavBuffers[key];
        src.playbackRate.setValueAtTime(rate, audioCtx.currentTime);
        gain.gain.setValueAtTime(vol, audioCtx.currentTime);
        src.connect(gain);
        gain.connect(masterGain);
        src.start(0);
        return;
      } catch (e) {
        // Fall through to HTMLAudioElement / synth fallback
      }
    } else if (canFetchWav()) {
      preloadWav(key);
    }

    // 2. Try HTMLAudioElement (works on both http:// and file:// without CORS fetch)
    if (typeof Audio === 'function' && wavUrls[key]) {
      try {
        var el = new Audio(wavUrls[key]);
        el.volume = vol * 0.72;
        if ('preservesPitch' in el) el.preservesPitch = false;
        if ('mozPreservesPitch' in el) el.mozPreservesPitch = false;
        if ('webkitPreservesPitch' in el) el.webkitPreservesPitch = false;
        el.playbackRate = rate;
        var p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {
            if (fallbackFn) fallbackFn(rate);
          });
        }
        return;
      } catch (e) {
        // Fall through to Web Audio synthesized fallback
      }
    }

    // 3. Guaranteed Web Audio synthesized fallback
    if (fallbackFn) fallbackFn(rate);
  }

  function synthUiClick() {
    playTone({
      type: 'triangle',
      freqStart: 920,
      freqEnd: 320,
      duration: 0.055,
      volume: 0.22,
      attack: 0.002,
      expFreq: true
    });
    playNoise({
      filterType: 'highpass',
      freqStart: 2400,
      duration: 0.022,
      volume: 0.14,
      attack: 0.001
    });
  }

  function synthScorePing(rate) {
    var r = rate || 1;
    var notes = [1046.5, 1318.51, 1567.98];
    for (var i = 0; i < notes.length; i++) {
      playTone({
        type: 'sine',
        freqStart: notes[i] * r,
        freqEnd: notes[i] * r * 1.02,
        delay: i * 0.045,
        duration: 0.2,
        volume: 0.16,
        attack: 0.004
      });
    }
  }

  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = window.SFX && window.SFX.muted ? 0 : 0.72;
        masterGain.connect(ctx.destination);
        noiseBuffer = createNoiseBuffer(ctx);
      } catch (e) {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      try {
        ctx.resume();
      } catch (e) {
        // Ignore autoplay resume errors until user gesture
      }
    }
    if (masterGain && window.SFX) {
      masterGain.gain.setValueAtTime(window.SFX.muted ? 0 : 0.72, ctx.currentTime);
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx) {
    var length = Math.floor(audioCtx.sampleRate * 1.4);
    var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function canPlay(key, cooldownMs) {
    if (!window.SFX || window.SFX.muted) return false;
    var now = performance.now ? performance.now() : Date.now();
    var prev = lastPlayed[key] || 0;
    if (now - prev < cooldownMs) return false;
    lastPlayed[key] = now;
    return true;
  }

  function clamp(val, min, max) {
    if (typeof val !== 'number' || isNaN(val)) return min;
    return Math.max(min, Math.min(max, val));
  }

  function playTone(opts) {
    var audioCtx = ensureContext();
    if (!audioCtx || !masterGain || window.SFX.muted) return;

    var now = audioCtx.currentTime + (opts.delay || 0);
    var dur = opts.duration || 0.15;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();

    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freqStart || 440, now);
    if (opts.freqMid != null && opts.midTime != null) {
      if (opts.expFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqMid), now + opts.midTime);
      } else {
        osc.frequency.linearRampToValueAtTime(opts.freqMid, now + opts.midTime);
      }
    }
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      if (opts.expFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + dur);
      } else {
        osc.frequency.linearRampToValueAtTime(opts.freqEnd, now + dur);
      }
    }

    var vol = opts.volume != null ? opts.volume : 0.25;
    var attack = opts.attack != null ? opts.attack : 0.006;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + dur + 0.025);
  }

  function playNoise(opts) {
    var audioCtx = ensureContext();
    if (!audioCtx || !masterGain || !noiseBuffer || window.SFX.muted) return;

    var now = audioCtx.currentTime + (opts.delay || 0);
    var dur = opts.duration || 0.15;
    var src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;

    var filter = audioCtx.createBiquadFilter();
    filter.type = opts.filterType || 'bandpass';
    filter.frequency.setValueAtTime(opts.freqStart || 1000, now);
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + dur);
    }
    if (opts.q != null) {
      filter.Q.setValueAtTime(opts.q, now);
    }

    var gain = audioCtx.createGain();
    var vol = opts.volume != null ? opts.volume : 0.2;
    var attack = opts.attack != null ? opts.attack : 0.004;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    var maxOffset = Math.max(0, 1.35 - dur);
    src.start(now, Math.random() * maxOffset, dur + 0.025);
  }

  var SFX = {
    muted: false,

    toggleMute: function () {
      this.muted = !this.muted;
      if (ctx && masterGain) {
        masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, ctx.currentTime);
      }
      return this.muted;
    },

    unlock: function () {
      var audioCtx = ensureContext();
      if (!audioCtx) return;
      try {
        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
        var buf = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
        var src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.connect(audioCtx.destination);
        src.start(0);
        preloadWav('uiClick');
        preloadWav('scorePing');
      } catch (e) {
        // Safely ignore
      }
    },

    uiClick: function () {
      if (!canPlay('uiClick', 35)) return;
      playWavOrFallback('uiClick', 1.0, 0.72, synthUiClick);
    },

    scorePing: function (combo) {
      if (!canPlay('scorePing', 45)) return;
      var c = (typeof combo === 'number' && !isNaN(combo)) ? Math.max(1, combo) : 1;
      var rate = clamp(1 + (c - 1) * 0.075, 1.0, 1.65);
      playWavOrFallback('scorePing', rate, 0.75, synthScorePing);
    },

    stretch: function (ratio) {
      if (!canPlay('stretch', 75)) return;
      var r = clamp(ratio, 0, 1);
      var baseFreq = 140 + r * 240;
      playTone({
        type: 'triangle',
        freqStart: baseFreq,
        freqEnd: baseFreq * 1.15,
        duration: 0.045,
        volume: 0.09 + r * 0.07,
        expFreq: true
      });
    },

    launch: function () {
      if (!canPlay('launch', 60)) return;
      playTone({
        type: 'triangle',
        freqStart: 170,
        freqEnd: 520,
        duration: 0.14,
        volume: 0.28,
        expFreq: true
      });
      playTone({
        type: 'sine',
        freqStart: 360,
        freqEnd: 140,
        delay: 0.07,
        duration: 0.16,
        volume: 0.16,
        expFreq: true
      });
      playNoise({
        filterType: 'bandpass',
        freqStart: 600,
        freqEnd: 1900,
        q: 1.5,
        duration: 0.18,
        volume: 0.18
      });
    },

    split: function () {
      if (!canPlay('split', 80)) return;
      var notes = [520, 740, 1080];
      for (var i = 0; i < notes.length; i++) {
        playTone({
          type: 'square',
          freqStart: notes[i],
          freqEnd: notes[i] * 1.18,
          delay: i * 0.035,
          duration: 0.08,
          volume: 0.13,
          expFreq: true
        });
      }
      playNoise({
        filterType: 'highpass',
        freqStart: 2200,
        duration: 0.09,
        volume: 0.12
      });
    },

    explode: function () {
      if (!canPlay('explode', 80)) return;
      playTone({
        type: 'sine',
        freqStart: 155,
        freqEnd: 32,
        duration: 0.42,
        volume: 0.48,
        expFreq: true
      });
      playTone({
        type: 'sawtooth',
        freqStart: 95,
        freqEnd: 28,
        duration: 0.28,
        volume: 0.22,
        expFreq: true
      });
      playNoise({
        filterType: 'lowpass',
        freqStart: 1100,
        freqEnd: 110,
        q: 0.9,
        duration: 0.48,
        volume: 0.42
      });
    },

    dash: function () {
      if (!canPlay('dash', 70)) return;
      playTone({
        type: 'sawtooth',
        freqStart: 210,
        freqEnd: 1220,
        duration: 0.18,
        volume: 0.22,
        expFreq: true
      });
      playTone({
        type: 'triangle',
        freqStart: 420,
        freqEnd: 1680,
        delay: 0.02,
        duration: 0.14,
        volume: 0.16,
        expFreq: true
      });
      playNoise({
        filterType: 'bandpass',
        freqStart: 500,
        freqEnd: 3400,
        q: 1.8,
        duration: 0.24,
        volume: 0.28
      });
    },

    slam: function () {
      if (!canPlay('slam', 80)) return;
      playTone({
        type: 'sawtooth',
        freqStart: 460,
        freqEnd: 52,
        duration: 0.22,
        volume: 0.26,
        expFreq: true
      });
      playTone({
        type: 'sine',
        freqStart: 135,
        freqEnd: 28,
        delay: 0.04,
        duration: 0.42,
        volume: 0.5,
        expFreq: true
      });
      playNoise({
        filterType: 'lowpass',
        freqStart: 750,
        freqEnd: 95,
        q: 1.1,
        delay: 0.03,
        duration: 0.36,
        volume: 0.36
      });
    },

    boomerang: function () {
      if (!canPlay('boomerang', 75)) return;
      playTone({
        type: 'triangle',
        freqStart: 620,
        freqMid: 240,
        midTime: 0.09,
        freqEnd: 880,
        duration: 0.26,
        volume: 0.22,
        expFreq: true
      });
      playTone({
        type: 'sine',
        freqStart: 940,
        freqMid: 420,
        midTime: 0.09,
        freqEnd: 1280,
        duration: 0.24,
        volume: 0.12,
        expFreq: true
      });
      playNoise({
        filterType: 'bandpass',
        freqStart: 1600,
        freqEnd: 700,
        q: 2.4,
        duration: 0.22,
        volume: 0.18
      });
    },

    tnt: function () {
      if (!canPlay('tnt', 55)) return;
      playTone({
        type: 'sine',
        freqStart: 185,
        freqEnd: 26,
        duration: 0.52,
        volume: 0.55,
        expFreq: true
      });
      playTone({
        type: 'sawtooth',
        freqStart: 120,
        freqEnd: 30,
        duration: 0.36,
        volume: 0.28,
        expFreq: true
      });
      playNoise({
        filterType: 'lowpass',
        freqStart: 1600,
        freqEnd: 120,
        q: 0.8,
        duration: 0.55,
        volume: 0.48
      });
      playNoise({
        filterType: 'highpass',
        freqStart: 2400,
        delay: 0.02,
        duration: 0.16,
        volume: 0.22
      });
    },

    bounce: function () {
      if (!canPlay('bounce', 50)) return;
      playTone({
        type: 'sine',
        freqStart: 210,
        freqEnd: 720,
        duration: 0.18,
        volume: 0.28,
        expFreq: true
      });
      playTone({
        type: 'triangle',
        freqStart: 540,
        freqEnd: 1180,
        delay: 0.025,
        duration: 0.15,
        volume: 0.14,
        expFreq: true
      });
    },

    quake: function () {
      if (!canPlay('quake', 200)) return;
      playTone({
        type: 'sawtooth',
        freqStart: 72,
        freqEnd: 34,
        duration: 0.95,
        volume: 0.3,
        expFreq: true
      });
      playTone({
        type: 'sine',
        freqStart: 58,
        freqEnd: 26,
        delay: 0.08,
        duration: 0.95,
        volume: 0.45,
        expFreq: true
      });
      playNoise({
        filterType: 'lowpass',
        freqStart: 320,
        freqEnd: 85,
        q: 1.0,
        duration: 1.0,
        volume: 0.42
      });
    },

    meteor: function () {
      if (!canPlay('meteor', 70)) return;
      playTone({
        type: 'sine',
        freqStart: 1480,
        freqEnd: 260,
        duration: 0.34,
        volume: 0.2,
        expFreq: true
      });
      playTone({
        type: 'triangle',
        freqStart: 880,
        freqEnd: 180,
        delay: 0.03,
        duration: 0.32,
        volume: 0.14,
        expFreq: true
      });
      playNoise({
        filterType: 'bandpass',
        freqStart: 2200,
        freqEnd: 380,
        q: 1.4,
        duration: 0.36,
        volume: 0.24
      });
    },

    // --- v3.0 New 5 Synthesized SFX ---

    blackhole: function () {
      if (!canPlay('blackhole', 180)) return;
      // Deep gravity vortex warble + swirling sub-hum
      playTone({
        type: 'sine',
        freqStart: 92,
        freqMid: 38,
        midTime: 0.45,
        freqEnd: 118,
        duration: 0.85,
        volume: 0.44,
        attack: 0.04,
        expFreq: true
      });
      playTone({
        type: 'triangle',
        freqStart: 184,
        freqMid: 74,
        midTime: 0.5,
        freqEnd: 210,
        delay: 0.05,
        duration: 0.78,
        volume: 0.2,
        attack: 0.04,
        expFreq: true
      });
      playNoise({
        filterType: 'bandpass',
        freqStart: 240,
        freqEnd: 780,
        q: 3.2,
        duration: 0.82,
        volume: 0.24,
        attack: 0.05
      });
    },

    freeze: function () {
      if (!canPlay('freeze', 100)) return;
      // Crystalline ice-shatter chime cascade + frosty hiss
      var chimes = [2200, 2950, 3520, 4180];
      for (var i = 0; i < chimes.length; i++) {
        playTone({
          type: 'sine',
          freqStart: chimes[i],
          freqEnd: chimes[i] * 1.06,
          delay: i * 0.035,
          duration: 0.16,
          volume: 0.13
        });
      }
      playTone({
        type: 'triangle',
        freqStart: 1200,
        freqEnd: 2600,
        duration: 0.2,
        volume: 0.12,
        expFreq: true
      });
      playNoise({
        filterType: 'highpass',
        freqStart: 3600,
        duration: 0.28,
        volume: 0.2
      });
    },

    laser: function () {
      if (!canPlay('laser', 80)) return;
      // High-energy prism laser beam sweep
      playTone({
        type: 'sawtooth',
        freqStart: 1950,
        freqEnd: 280,
        duration: 0.26,
        volume: 0.24,
        expFreq: true
      });
      playTone({
        type: 'square',
        freqStart: 1320,
        freqEnd: 410,
        delay: 0.015,
        duration: 0.22,
        volume: 0.14,
        expFreq: true
      });
      playNoise({
        filterType: 'bandpass',
        freqStart: 3200,
        freqEnd: 950,
        q: 2.0,
        duration: 0.24,
        volume: 0.18
      });
    },

    portal: function () {
      if (!canPlay('portal', 90)) return;
      // Sci-fi spatial warp chime
      playTone({
        type: 'sine',
        freqStart: 320,
        freqMid: 1040,
        midTime: 0.12,
        freqEnd: 520,
        duration: 0.28,
        volume: 0.26,
        expFreq: true
      });
      playTone({
        type: 'triangle',
        freqStart: 640,
        freqMid: 1560,
        midTime: 0.12,
        freqEnd: 880,
        delay: 0.02,
        duration: 0.25,
        volume: 0.14,
        expFreq: true
      });
      playNoise({
        filterType: 'bandpass',
        freqStart: 900,
        freqEnd: 2600,
        q: 2.5,
        duration: 0.2,
        volume: 0.12
      });
    },

    wind: function () {
      if (!canPlay('wind', 420)) return;
      // Gentle rising updraft whoosh
      playNoise({
        filterType: 'bandpass',
        freqStart: 340,
        freqEnd: 860,
        q: 1.9,
        duration: 0.42,
        volume: 0.16,
        attack: 0.06
      });
      playTone({
        type: 'sine',
        freqStart: 280,
        freqEnd: 520,
        duration: 0.36,
        volume: 0.06,
        attack: 0.06,
        expFreq: true
      });
    },

    hitWood: function (intensity) {
      if (!canPlay('hitWood', 45)) return;
      var power = clamp(intensity != null ? intensity : 0.5, 0.12, 1);
      var jitter = 0.92 + Math.random() * 0.16;
      playTone({
        type: 'triangle',
        freqStart: 185 * jitter,
        freqEnd: 78 * jitter,
        duration: 0.08 + power * 0.05,
        volume: 0.12 + power * 0.22,
        expFreq: true
      });
      playNoise({
        filterType: 'bandpass',
        freqStart: 480 * jitter,
        freqEnd: 260,
        q: 2.2,
        duration: 0.07 + power * 0.04,
        volume: 0.1 + power * 0.18
      });
    },

    hitGlass: function (intensity) {
      if (!canPlay('hitGlass', 45)) return;
      var power = clamp(intensity != null ? intensity : 0.5, 0.12, 1);
      var base = 1800 + Math.random() * 650;
      playTone({
        type: 'sine',
        freqStart: base,
        freqEnd: base * 1.12,
        duration: 0.09 + power * 0.06,
        volume: 0.08 + power * 0.14
      });
      playTone({
        type: 'triangle',
        freqStart: base * 1.47,
        freqEnd: base * 1.32,
        delay: 0.015,
        duration: 0.08 + power * 0.06,
        volume: 0.06 + power * 0.11
      });
      playNoise({
        filterType: 'highpass',
        freqStart: 2800,
        duration: 0.09 + power * 0.07,
        volume: 0.09 + power * 0.16
      });
    },

    hitStone: function (intensity) {
      if (!canPlay('hitStone', 50)) return;
      var power = clamp(intensity != null ? intensity : 0.5, 0.12, 1);
      var jitter = 0.9 + Math.random() * 0.2;
      playTone({
        type: 'sine',
        freqStart: 105 * jitter,
        freqEnd: 42,
        duration: 0.11 + power * 0.06,
        volume: 0.16 + power * 0.26,
        expFreq: true
      });
      playNoise({
        filterType: 'lowpass',
        freqStart: 420 * jitter,
        freqEnd: 140,
        q: 1.2,
        duration: 0.1 + power * 0.06,
        volume: 0.12 + power * 0.22
      });
    },

    enemyPop: function () {
      if (!canPlay('enemyPop', 40)) return;
      playTone({
        type: 'sine',
        freqStart: 260,
        freqEnd: 820,
        duration: 0.11,
        volume: 0.28,
        expFreq: true
      });
      playTone({
        type: 'triangle',
        freqStart: 988,
        freqEnd: 1318,
        delay: 0.055,
        duration: 0.14,
        volume: 0.18,
        expFreq: true
      });
    },

    win: function () {
      if (!canPlay('win', 200)) return;
      var notes = [
        { f: 523.25, d: 0.0, dur: 0.16 },
        { f: 659.25, d: 0.11, dur: 0.16 },
        { f: 783.99, d: 0.22, dur: 0.16 },
        { f: 1046.5, d: 0.34, dur: 0.42 }
      ];
      for (var i = 0; i < notes.length; i++) {
        playTone({
          type: 'triangle',
          freqStart: notes[i].f,
          delay: notes[i].d,
          duration: notes[i].dur,
          volume: 0.24
        });
        playTone({
          type: 'sine',
          freqStart: notes[i].f * 1.5,
          delay: notes[i].d,
          duration: notes[i].dur * 0.85,
          volume: 0.08
        });
      }
    },

    fail: function () {
      if (!canPlay('fail', 200)) return;
      var notes = [
        { f1: 311.13, f2: 302, d: 0.0, dur: 0.2 },
        { f1: 293.66, f2: 285, d: 0.2, dur: 0.2 },
        { f1: 277.18, f2: 268, d: 0.4, dur: 0.2 },
        { f1: 261.63, f2: 233, d: 0.6, dur: 0.45 }
      ];
      for (var i = 0; i < notes.length; i++) {
        playTone({
          type: 'sawtooth',
          freqStart: notes[i].f1,
          freqEnd: notes[i].f2,
          delay: notes[i].d,
          duration: notes[i].dur,
          volume: 0.14
        });
      }
    }
  };

  window.SFX = SFX;
})();
