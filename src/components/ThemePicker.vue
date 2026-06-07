<script setup>
import usePreferences from "../composables/usePreferences";

const { prefs, THEMES } = usePreferences();

const select = (id) => {
  if (!prefs.value) return;
  prefs.value.theme = id;
};
</script>

<template>
  <div>
    <p class="mb-3 text-xs tracking-wider text-slate-500">氛围场景</p>
    <div class="grid grid-cols-5 gap-2">
      <button
        v-for="t in THEMES"
        :key="t.id"
        type="button"
        class="flex flex-col items-center gap-1.5 rounded-[8px] border p-3 transition"
        :class="prefs?.theme === t.id
          ? 'border-blue-300/50 bg-blue-400/10'
          : 'border-white/10 bg-white/[0.02] hover:border-white/20'"
        :title="t.label"
        @click="select(t.id)"
      >
        <span
          class="inline-block h-5 w-5 rounded-full"
          :style="{ background: t.accent, boxShadow: `0 0 12px ${t.accent}66` }"
        ></span>
        <span class="text-[10px] text-slate-400">{{ t.label }}</span>
      </button>
    </div>
  </div>
</template>
