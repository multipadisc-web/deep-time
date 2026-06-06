<script setup>
import { computed } from "vue";

const props = defineProps({
  currentMinutes: { type: Number, default: 0 },
  goalMinutes: { type: Number, default: 240 },
  size: { type: Number, default: 72 }
});

const radius = 28;
const circumference = 2 * Math.PI * radius;
const viewBox = "0 0 72 72";

const progress = computed(() =>
  Math.min(props.goalMinutes > 0 ? props.currentMinutes / props.goalMinutes : 0, 1)
);

const dashOffset = computed(() =>
  circumference * (1 - progress.value)
);

const currentLabel = computed(() => {
  const h = Math.floor(props.currentMinutes / 60);
  const m = props.currentMinutes % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
});

const goalLabel = computed(() => `${Math.floor(props.goalMinutes / 60)}h`);

const ringStroke = computed(() => {
  if (progress.value >= 1) return "rgba(96, 165, 250, 0.7)";
  if (progress.value >= 0.5) return "rgba(96, 165, 250, 0.5)";
  return "rgba(96, 165, 250, 0.35)";
});
</script>

<template>
  <div class="relative inline-flex select-none items-center justify-center" :style="{ width: size + 'px', height: size + 'px' }">
    <svg class="absolute inset-0 -rotate-90" :width="size" :height="size" :viewBox="viewBox" xmlns="http://www.w3.org/2000/svg">
      <circle cx="36" cy="36" :r="radius" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="2.5" />
      <circle
        cx="36" cy="36" :r="radius"
        fill="none"
        :stroke="ringStroke"
        stroke-width="2.5"
        stroke-linecap="round"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="dashOffset"
        class="transition-all duration-700 ease-out"
      />
    </svg>
    <span class="text-[11px] font-bold text-blue-100/90">{{ currentLabel }}</span>
    <span class="absolute bottom-0.5 text-[9px] text-slate-500">/{{ goalLabel }}</span>
  </div>
</template>
