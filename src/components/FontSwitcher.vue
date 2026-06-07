<script setup>
import usePreferences from "../composables/usePreferences";

const { prefs, FONTS } = usePreferences();
</script>

<template>
  <div>
    <p class="mb-3 text-xs tracking-wider text-slate-500">计时字体</p>
    <div class="flex gap-2">
      <button
        v-for="f in FONTS"
        :key="f.id"
        type="button"
        class="flex-1 rounded-[8px] border px-3 py-2.5 text-center text-xs transition"
        :class="prefs?.font === f.id
          ? 'border-blue-300/50 bg-blue-400/10 text-blue-200'
          : 'border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20 hover:text-slate-200'"
        @click="prefs.font = f.id"
      >
        <span class="block text-lg font-black" :style="{ fontFamily: f.css }">88:88</span>
        <span class="mt-1 block text-[10px]">{{ f.label }}</span>
      </button>
    </div>
  </div>
</template>
