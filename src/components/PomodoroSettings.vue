<script setup>
import { ref } from "vue";
import usePreferences from "../composables/usePreferences";

const { prefs } = usePreferences();

const fields = [
  { key: "focusMinutes",        label: "专注时长", unit: "分钟", min: 5,  max: 120 },
  { key: "breakMinutes",        label: "短休息",   unit: "分钟", min: 1,  max: 30  },
  { key: "longBreakMinutes",    label: "长休息",   unit: "分钟", min: 5,  max: 60  },
  { key: "cyclesBeforeLongBreak", label: "循环次数", unit: "轮",   min: 2,  max: 10  }
];
</script>

<template>
  <div>
    <p class="mb-3 text-xs tracking-wider text-slate-500">番茄钟设置</p>
    <div class="grid grid-cols-2 gap-3">
      <div v-for="f in fields" :key="f.key" class="flex flex-col gap-1">
        <label class="text-[10px] text-slate-500">{{ f.label }}</label>
        <div class="flex items-center gap-1.5">
          <input
            v-model.number="prefs.pomodoro[f.key]"
            type="number"
            :min="f.min" :max="f.max"
            class="w-full rounded-[6px] border border-white/10 bg-white/[0.05] px-3 py-2 text-center text-sm text-white outline-none focus:border-blue-300/50"
          />
          <span class="text-[10px] text-slate-600">{{ f.unit }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
