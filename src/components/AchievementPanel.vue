<script setup>
import { onMounted, ref } from "vue";
import request from "../utils/request";

const props = defineProps({ show: { type: Boolean, default: false } });
const emit = defineEmits(["close"]);

const achievements = ref([]);
const stats = ref({});
const loading = ref(false);

const load = async () => {
  loading.value = true;
  try {
    const res = await request.get("/achievements");
    achievements.value = res.data.achievements || [];
    stats.value = res.data.stats || {};
  } catch { /* silent */ }
  finally { loading.value = false; }
};

onMounted(load);
</script>

<template>
  <Transition
    enter-active-class="duration-300 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="duration-200 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div v-if="show" class="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm px-5" @click.self="emit('close')">
      <div class="relative w-full max-w-md max-h-[80vh] overflow-y-auto rounded-[8px] border border-white/10 bg-[#060b16] p-6 shadow-[0_0_48px_rgba(59,130,246,0.12)]">
        <div class="flex items-center justify-between mb-6">
          <p class="text-sm font-bold text-slate-200">成就</p>
          <button class="text-slate-500 hover:text-white text-lg leading-none" type="button" @click="emit('close')">&times;</button>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div v-for="a in achievements" :key="a.key"
            class="rounded-[8px] border p-3 text-center transition"
            :class="a.unlocked
              ? 'border-blue-300/30 bg-blue-400/[0.06]'
              : 'border-white/5 bg-white/[0.01] opacity-40'">
            <span class="text-2xl">{{ a.icon }}</span>
            <p class="mt-1 text-xs font-bold" :class="a.unlocked ? 'text-blue-200' : 'text-slate-600'">{{ a.title }}</p>
            <p class="mt-0.5 text-[10px] text-slate-500">{{ a.desc }}</p>
          </div>
        </div>

        <div v-if="achievements.length === 0 && loading" class="text-xs text-slate-500 text-center py-8">加载中...</div>

        <button class="mt-6 w-full rounded-[6px] border border-white/10 px-4 py-2 text-xs text-slate-400 hover:text-white" type="button" @click="emit('close')">关闭</button>
      </div>
    </div>
  </Transition>
</template>
