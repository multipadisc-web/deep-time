<script setup>
import { computed } from "vue";
import FluidBackground from "./FluidBackground.vue";

const props = defineProps({
  show: { type: Boolean, default: false },
  formattedTime: { type: String, default: "00:00:00" },
  subject: { type: String, default: "" },
  isRunning: { type: Boolean, default: false }
});

const emit = defineEmits(["close"]);

const hint = computed(() => props.isRunning ? "专注中 · 按 Esc 退出" : "按 Esc 或点击空白处退出");
</script>

<template>
  <Transition
    enter-active-class="duration-400 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="duration-300 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="show"
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#02040a]/95 backdrop-blur-sm"
      @click.self="emit('close')"
      @keydown.escape="emit('close')"
    >
      <FluidBackground />
      <div class="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.14),transparent_50%)]"></div>

      <div class="relative z-10 flex flex-col items-center gap-6 text-center">
        <div class="text-8xl font-black leading-none tracking-normal text-white drop-shadow-[0_0_48px_rgba(59,130,246,0.22)] md:text-[10rem] tabular-nums select-none">
          {{ formattedTime }}
        </div>

        <p v-if="subject" class="text-xl text-slate-400 tracking-wider">{{ subject }}</p>

        <p class="text-xs text-slate-600 mt-8">{{ hint }}</p>
      </div>
    </div>
  </Transition>
</template>
