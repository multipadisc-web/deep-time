<script setup>
import usePreferences from "../composables/usePreferences";

const { prefs } = usePreferences();

const sliders = [
  { key: "density",      label: "粒子密度", min: 0.2, max: 1.0, step: 0.1 },
  { key: "speed",        label: "流动速度", min: 0.2, max: 1.0, step: 0.1 },
  { key: "glowIntensity",label: "光晕强度", min: 0.2, max: 1.0, step: 0.1 },
  { key: "hue",          label: "色调",     min: 0,   max: 360, step: 5 }
];
</script>

<template>
  <div>
    <p class="mb-3 text-xs tracking-wider text-slate-500">粒子参数</p>
    <div class="space-y-3">
      <div v-for="s in sliders" :key="s.key" class="flex items-center gap-3">
        <span class="w-16 shrink-0 text-[10px] text-slate-400">{{ s.label }}</span>
        <input
          v-model.number="prefs.particles[s.key]"
          type="range"
          :min="s.min" :max="s.max" :step="s.step"
          class="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-white/10 accent-blue-400 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-300"
        />
        <span class="w-8 shrink-0 text-right text-[10px] tabular-nums text-slate-500">
          {{ s.key === 'hue' ? prefs.particles[s.key] + '°' : Math.round(prefs.particles[s.key] * 100) + '%' }}
        </span>
      </div>
    </div>
  </div>
</template>
