<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import FluidBackground from "../components/FluidBackground.vue";
import AmbientOverlay from "../components/AmbientOverlay.vue";
import WaveformTree from "../components/WaveformTree.vue";
import request from "../utils/request";

const router = useRouter();
const route = useRoute();
const username = ref("");
const password = ref("");
const loading = ref(false);
const errorMessage = ref("");
const burstKey = ref(0);
const showBurst = ref(false);
const isRegister = ref(false);

const triggerBurst = () => {
  burstKey.value += 1;
  showBurst.value = true;
  window.setTimeout(() => {
    showBurst.value = false;
  }, 620);
};

const toggleMode = () => {
  isRegister.value = !isRegister.value;
  errorMessage.value = "";
};

const submit = async () => {
  errorMessage.value = "";

  if (!username.value.trim() || !password.value) {
    errorMessage.value = "名号与进入密钥都不能为空";
    return;
  }

  triggerBurst();
  loading.value = true;

  try {
    const endpoint = isRegister.value ? "/auth/register" : "/auth/login";
    const response = await request.post(endpoint, {
      username: username.value.trim(),
      password: password.value
    });

    localStorage.setItem("token", response.token);
    localStorage.setItem("username", response.username);

    await new Promise((resolve) => window.setTimeout(resolve, 260));
    router.replace(route.query.redirect || "/workspace");
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "入口短暂失焦，请稍后再试";
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <main class="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#02040a] px-5 text-slate-100">
    <FluidBackground />
    <AmbientOverlay :layers="['horizon-line']" />
    <WaveformTree />

    <section class="relative z-10 w-full max-w-sm animate-[fade-in-up_0.6s_ease-out] rounded-[8px] border border-white/10 bg-white/[0.026] p-6 shadow-[0_0_72px_rgba(59,130,246,0.12)] backdrop-blur-2xl md:max-w-md md:p-8">
      <div class="mb-7">
        <p class="mb-3 text-[11px] tracking-[0.18em] text-blue-200/60">静水流深</p>
        <h1 class="text-3xl font-black tracking-normal text-white md:text-[34px]">深时</h1>
        <p class="mt-2 text-xs text-slate-500">{{ isRegister ? '初入此门 · 刻下你的名号' : '已识此门 · 以密钥解构而入' }}</p>
      </div>

      <form class="space-y-4" @submit.prevent="submit">
        <label class="block">
          <span class="mb-2 block text-xs text-slate-400">名号</span>
          <input
            v-model="username"
            class="w-full rounded-[8px] border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-300/60 focus:bg-blue-400/[0.07] focus:shadow-[0_0_34px_rgba(59,130,246,0.2)]"
            placeholder="无名行者"
            autocomplete="username"
            type="text"
          />
        </label>

        <label class="block">
          <span class="mb-2 block text-xs text-slate-400">进入密钥</span>
          <input
            v-model="password"
            class="w-full rounded-[8px] border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-300/60 focus:bg-blue-400/[0.07] focus:shadow-[0_0_34px_rgba(59,130,246,0.2)]"
            placeholder="******"
            autocomplete="current-password"
            type="password"
          />
        </label>

        <p v-if="errorMessage" class="text-sm text-amber-200/85">{{ errorMessage }}</p>

        <button
          class="relative mx-auto mt-3 flex h-14 w-full max-w-[280px] items-center justify-center overflow-hidden rounded-[8px] border border-blue-300/30 bg-blue-400/10 px-6 text-sm font-bold text-blue-50 shadow-[0_0_34px_rgba(59,130,246,0.18)] transition hover:border-blue-200/50 hover:bg-blue-400/20 disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          :disabled="loading"
        >
          <span
            v-if="showBurst"
            :key="burstKey"
            class="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-blue-300/40 animate-glow-burst"
          ></span>
          {{ loading ? (isRegister ? "正在铭刻名号" : "正在穿越入口") : (isRegister ? "铭刻名号 · 入此门" : "解构并进入") }}
        </button>

        <p class="pt-2 text-center text-xs text-slate-500">
          {{ isRegister ? '已有名号？' : '初来乍到？' }}
          <button
            type="button"
            class="text-blue-300/80 hover:text-blue-200 underline underline-offset-2 transition"
            @click="toggleMode"
          >{{ isRegister ? '解构并进入' : '铭刻你的名号' }}</button>
        </p>
      </form>
    </section>
  </main>
</template>
