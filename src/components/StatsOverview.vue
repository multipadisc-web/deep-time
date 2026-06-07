<script setup>
import { computed } from "vue";

const props = defineProps({
  /** Past 7 days: [{ date, total_minutes, day_label }] */
  weekly: { type: Array, default: () => [] },
  /** Subject breakdown: [{ name, minutes }] */
  subjects: { type: Array, default: () => [] },
  /** All-time total minutes */
  totalMinutes: { type: Number, default: 0 },
  /** User's daily goal */
  dailyGoal: { type: Number, default: 240 },
  /** 0=Sunday, 1=Monday */
  weekStart: { type: Number, default: 1 },
  /** Map of subject name -> color */
  subjectColors: { type: Object, default: () => ({}) }
});

const totalHours = computed(() => Math.floor(props.totalMinutes / 60));
const remainderMins = computed(() => props.totalMinutes % 60);
const totalLabel = computed(() => `${totalHours.value}h ${remainderMins.value}m`);

const maxBarMinutes = computed(() => {
  const max = Math.max(...props.weekly.map(d => d.total_minutes), props.dailyGoal);
  return max > 0 ? max : 240;
});

const subjectMax = computed(() => {
  const max = Math.max(...props.subjects.map(s => s.minutes), 1);
  return max;
});

const dayBarWidth = (minutes) => {
  return (minutes / maxBarMinutes.value) * 100;
};

const subjectBarWidth = (minutes) => {
  return (minutes / subjectMax.value) * 100;
};

const subjectColor = (name, index) => {
  if (props.subjectColors && props.subjectColors[name]) {
    return { background: props.subjectColors[name] };
  }
  const colors = [
    "bg-blue-400/50",
    "bg-indigo-400/50",
    "bg-violet-400/50",
    "bg-sky-400/50",
    "bg-cyan-400/50",
    "bg-blue-300/40",
    "bg-indigo-300/40"
  ];
  return colors[index % colors.length];
};

const sortedWeekly = computed(() => {
  const days = [...props.weekly];
  // Days already come from backend as Mon-Sun (day_label: 一,二,...日)
  // If weekStart is Sunday (0), rotate to show Sun first
  if (props.weekStart === 0) {
    // move Sunday to front
    const sunIdx = days.findIndex(d => d.day_label === "日");
    if (sunIdx >= 0) {
      const sun = days.splice(sunIdx, 1)[0];
      days.unshift(sun);
    }
  }
  return days;
});
</script>

<template>
  <div class="space-y-12">
    <!-- Hero number -->
    <div class="text-center">
      <p class="mb-2 text-xs tracking-wider text-slate-500">深时累计</p>
      <p class="text-6xl font-black text-white md:text-7xl">{{ totalLabel }}</p>
    </div>

    <!-- Weekly bars -->
    <div>
      <p class="mb-5 text-xs tracking-wider text-slate-500">七日轨迹</p>
      <div class="flex items-end justify-between gap-1 h-28">
        <div v-for="(day, i) in sortedWeekly" :key="day.date" class="flex flex-1 flex-col items-center gap-1.5">
          <span class="text-[10px] text-slate-500 tabular-nums">
            {{ day.total_minutes > 0 ? Math.floor(day.total_minutes / 60) + 'h' : '' }}
          </span>
          <div class="w-full rounded-full bg-white/[0.04] overflow-hidden" style="height: 84px">
            <div
              class="w-full mt-auto rounded-full transition-all duration-500 ease-out"
              :class="day.total_minutes >= props.dailyGoal ? 'bg-blue-400/50' : 'bg-blue-400/25'"
              :style="{ height: Math.max(day.total_minutes > 0 ? dayBarWidth(day.total_minutes) + '%' : '2px', '2px') }"
            ></div>
          </div>
          <span class="text-[10px] text-slate-600">{{ day.day_label }}</span>
        </div>
      </div>
      <!-- Goal line -->
      <div class="mt-1 flex items-center gap-2">
        <div class="h-px flex-1 bg-blue-300/20"></div>
        <span class="text-[10px] text-blue-200/50">每日目标 · {{ Math.floor(dailyGoal / 60) }}h</span>
      </div>
    </div>

    <!-- Subject breakdown -->
    <div v-if="subjects.length > 0">
      <p class="mb-5 text-xs tracking-wider text-slate-500">科目分布</p>
      <div class="space-y-3">
        <div v-for="(s, i) in subjects" :key="s.name" class="flex items-center gap-3">
          <span class="w-20 shrink-0 text-right text-sm text-slate-300">{{ s.name }}</span>
          <div class="h-2 flex-1 rounded-full bg-white/[0.04] overflow-hidden">
            <div
              :class="typeof subjectColor(s.name, i) === 'string' ? subjectColor(s.name, i) : ''"
              class="h-full rounded-full transition-all duration-500 ease-out"
              :style="{ width: subjectBarWidth(s.minutes) + '%', ...(typeof subjectColor(s.name, i) === 'object' ? subjectColor(s.name, i) : {}) }"
            ></div>
          </div>
          <span class="w-12 shrink-0 text-right text-xs tabular-nums text-slate-500">{{ Math.floor(s.minutes / 60) }}h {{ s.minutes % 60 }}m</span>
        </div>
      </div>
    </div>
  </div>
</template>
