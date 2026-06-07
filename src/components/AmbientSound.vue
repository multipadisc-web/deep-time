<script setup>
import { ref, onBeforeUnmount, watch } from "vue";

const SOUND_DEFS = [
  { id: "rain",      label: "雨声",   emoji: "🌧" },
  { id: "ocean",     label: "潮汐",   emoji: "🌊" },
  { id: "fire",      label: "篝火",   emoji: "🔥" },
  { id: "wind",      label: "竹风",   emoji: "🍃" },
  { id: "keyboard",  label: "键盘",   emoji: "⌨️" },
  { id: "page",      label: "翻书",   emoji: "📖" },
  { id: "cafe",      label: "咖啡馆", emoji: "☕" },
  { id: "birds",     label: "鸟鸣",   emoji: "🐦" },
  { id: "heartbeat", label: "心跳",   emoji: "💓" }
];

const expanded = ref(false);
const activeId = ref(null);
const volume = ref(0.35);
const ready = ref(false);

let ctx = null;
let master = null;
let current = null;
let currentType = null;

// ── noise buffer ──

const noiseBuf = (c, sec = 4) => {
  const sr = c.sampleRate;
  const b = c.createBuffer(1, sr * sec, sr);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};

// ── init on first user click ──

const ensureCtx = () => {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    ready.value = true;
  } catch (e) {
    console.warn("AudioContext not available:", e.message);
  }
};

// ── wake (must be called from user gesture) ──

const wake = () => {
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume();
};

// ── builders ──

const BUILDER = {
  rain(c) {
    const g = c.createGain(); g.gain.value = 0;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 800;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 100;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 4); s.loop = true;
    s.connect(hp).connect(lp).connect(g).connect(master);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); } catch {} } };
  },
  ocean(c) {
    const g = c.createGain(); g.gain.value = 0;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 400;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 4); s.loop = true;
    const lfo = c.createOscillator(); lfo.type = "sine"; lfo.frequency.value = 0.1;
    const la = c.createGain(); la.gain.value = 180;
    lfo.connect(la).connect(lp.frequency);
    lfo.start(0);
    s.connect(lp).connect(g).connect(master);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); lfo.stop(); } catch {} } };
  },
  fire(c) {
    const g = c.createGain(); g.gain.value = 0;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 400;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 2.5); s.loop = true;
    const mg = c.createGain(); mg.gain.value = 0.6;
    const mod = c.createOscillator(); mod.type = "square"; mod.frequency.value = 2.2;
    const md = c.createGain(); md.gain.value = 0.55;
    mod.connect(md).connect(mg.gain);
    mod.start(0);
    s.connect(hp).connect(mg).connect(g).connect(master);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); mod.stop(); } catch {} } };
  },
  wind(c) {
    const g = c.createGain(); g.gain.value = 0;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 5); s.loop = true;
    const lfo = c.createOscillator(); lfo.type = "sine"; lfo.frequency.value = 0.07;
    const la = c.createGain(); la.gain.value = 0.28;
    lfo.connect(la).connect(g.gain);
    lfo.start(0);
    s.connect(lp).connect(g).connect(master);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); lfo.stop(); } catch {} } };
  },
  keyboard(c) {
    const g = c.createGain(); g.gain.value = 0;
    // Bandpassed clicks simulating key presses
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2800; bp.Q.value = 4;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 600;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 1.2); s.loop = true;
    const ampMod = c.createOscillator(); ampMod.type = "square"; ampMod.frequency.value = 8;
    const ampGain = c.createGain(); ampGain.gain.value = 0.5;
    ampMod.connect(ampGain).connect(g.gain);
    ampMod.start(0);
    // Mix dry and click
    const dry = c.createGain(); dry.gain.value = 0.25;
    s.connect(hp).connect(bp).connect(ampGain);
    s.connect(dry).connect(g);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); ampMod.stop(); } catch {} } };
  },
  page(c) {
    const g = c.createGain(); g.gain.value = 0;
    // Low swish noise with slow modulation
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 120;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 3); s.loop = true;
    const lfo = c.createOscillator(); lfo.type = "sine"; lfo.frequency.value = 0.22;
    const la = c.createGain(); la.gain.value = 0.7;
    lfo.connect(la).connect(g.gain);
    lfo.start(0);
    s.connect(hp).connect(lp).connect(g).connect(master);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); lfo.stop(); } catch {} } };
  },
  cafe(c) {
    const g = c.createGain(); g.gain.value = 0;
    // Murmured mid-range noise — simulate distant chatter
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 1.5;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 5); s.loop = true;
    const lfo = c.createOscillator(); lfo.type = "sine"; lfo.frequency.value = 0.05;
    const la = c.createGain(); la.gain.value = 0.35;
    lfo.connect(la).connect(bp.frequency);
    lfo.start(0);
    const tlfo = c.createOscillator(); tlfo.type = "sine"; tlfo.frequency.value = 0.09;
    const tla = c.createGain(); tla.gain.value = 0.3;
    tlfo.connect(tla).connect(g.gain);
    tlfo.start(0);
    s.connect(bp).connect(g).connect(master);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); lfo.stop(); tlfo.stop(); } catch {} } };
  },
  birds(c) {
    const g = c.createGain(); g.gain.value = 0;
    // High-pitched intermittent chirps via bandpass modulation
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3500; bp.Q.value = 8;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 2); s.loop = true;
    const chirpMod = c.createOscillator(); chirpMod.type = "sine"; chirpMod.frequency.value = 4;
    const cg = c.createGain(); cg.gain.value = 0.8;
    chirpMod.connect(cg).connect(g.gain);
    chirpMod.start(0);
    // Secondary slower rhythm
    const slowMod = c.createOscillator(); slowMod.type = "sine"; slowMod.frequency.value = 0.15;
    const sg = c.createGain(); sg.gain.value = 0.25;
    slowMod.connect(sg).connect(bp.frequency);
    slowMod.start(0);
    s.connect(bp).connect(g).connect(master);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); chirpMod.stop(); slowMod.stop(); } catch {} } };
  },
  heartbeat(c) {
    const g = c.createGain(); g.gain.value = 0;
    // Very low frequency double-pulse
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 50;
    const s = c.createBufferSource(); s.buffer = noiseBuf(c, 2); s.loop = true;
    const pulseMod = c.createOscillator(); pulseMod.type = "sine"; pulseMod.frequency.value = 1.1;
    const pg = c.createGain(); pg.gain.value = 0.9;
    pulseMod.connect(pg).connect(g.gain);
    pulseMod.start(0);
    // Double-beat: quick second pulse
    const doubleMod = c.createOscillator(); doubleMod.type = "sine"; doubleMod.frequency.value = 0.55;
    const dg = c.createGain(); dg.gain.value = 0.4;
    doubleMod.connect(dg).connect(pg.gain);
    doubleMod.start(0);
    s.connect(lp).connect(g).connect(master);
    s.start(0);
    return { gain: g, kill() { try { s.stop(); pulseMod.stop(); doubleMod.stop(); } catch {} } };
  }
};

// ── toggle ──

const kill = () => {
  if (current) { try { current.kill(); } catch {} }
  current = null;
  currentType = null;
};

const toggle = (id) => {
  ensureCtx();
  if (!ctx) return;
  wake();

  if (currentType === id) {
    current.gain.gain.setValueAtTime(current.gain.gain.value, ctx.currentTime);
    current.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
    const old = current;
    setTimeout(() => { try { old.kill(); } catch {} }, 250);
    current = null; currentType = null; activeId.value = null;
    return;
  }

  if (current) {
    current.gain.gain.setValueAtTime(current.gain.gain.value, ctx.currentTime);
    current.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.15);
    const old = current;
    setTimeout(() => { try { old.kill(); } catch {} }, 200);
    current = null; currentType = null;
  }

  const node = BUILDER[id](ctx);
  current = node;
  currentType = id;
  activeId.value = id;

  // Fade in to 1.0 (unity) — master gain controls overall volume
  node.gain.gain.setValueAtTime(0, ctx.currentTime);
  node.gain.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.45);
};

// ── volume ──

watch(volume, (v) => {
  if (master && ctx) {
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(v, ctx.currentTime + 0.08);
  }
});

onBeforeUnmount(() => {
  kill();
  if (ctx) { try { ctx.close(); } catch {} }
  ctx = null; master = null;
});
</script>

<template>
  <div class="relative">
    <button
      type="button"
      class="flex h-9 w-9 items-center justify-center rounded-[8px] border transition"
      :class="activeId
        ? 'border-blue-300/40 bg-blue-400/10 text-blue-200'
        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-blue-300/30 hover:text-blue-300'"
      @click="expanded = !expanded; ensureCtx()"
    >
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
      </svg>
    </button>

    <Transition
      enter-active-class="duration-200 ease-out"
      enter-from-class="opacity-0 scale-95 -translate-y-1"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="duration-150 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="expanded"
        class="absolute right-0 top-full z-30 mt-2 w-44 rounded-[8px] border border-white/10 bg-[#060b16]/95 p-3 shadow-[0_0_48px_rgba(59,130,246,0.1)] backdrop-blur-2xl"
      >
        <p class="mb-2 text-[10px] text-slate-500">
          环境音
          <span v-if="!ready" class="ml-1 text-amber-300/50">· 点击音效激活</span>
        </p>
        <div class="space-y-1">
          <button
            v-for="s in SOUND_DEFS"
            :key="s.id"
            type="button"
            class="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-left text-xs transition"
            :class="activeId === s.id ? 'bg-blue-400/12 text-blue-200' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'"
            @click="toggle(s.id)"
          >
            <span class="text-sm">{{ s.emoji }}</span>
            {{ s.label }}
            <span v-if="activeId === s.id" class="ml-auto h-1.5 w-1.5 rounded-full bg-blue-300/80"></span>
          </button>
        </div>
        <div class="mt-3 flex items-center gap-2">
          <svg class="h-3 w-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 9.75v4.5h4.5l5.25 5.25V4.5L8.25 9.75H3.75Z" />
          </svg>
          <input
            v-model.number="volume"
            type="range" min="0.05" max="1" step="0.05"
            class="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-blue-400 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-300"
          />
        </div>
      </div>
    </Transition>

    <div v-if="expanded" class="fixed inset-0 z-20" @click="expanded = false"></div>
  </div>
</template>
