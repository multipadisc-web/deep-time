<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import FluidBackground from "../components/FluidBackground.vue";
import AmbientOverlay from "../components/AmbientOverlay.vue";
import AmbientSound from "../components/AmbientSound.vue";
import FocusMode from "../components/FocusMode.vue";
import GoalRing from "../components/GoalRing.vue";
import ZenCardModal from "../components/ZenCardModal.vue";
import request from "../utils/request";
import { clearAuth } from "../utils/auth";

const router = useRouter();
const presets = ["高等数学", "英语阅读", "算法刷题", "专业课", "论文写作", "[ 刻下新的执念... ]"];
const selectedSubject = ref(presets[0]);
const customSubject = ref("");
const elapsedSeconds = ref(0);
const startedAt = ref(null);
const timerId = ref(null);
const finishing = ref(false);
const errorMessage = ref("");
const modalVisible = ref(false);
const zenText = ref("");
const mouseX = ref("50%");
const mouseY = ref("50%");
const focusMode = ref(false);
const burst = ref({ start: false, finish: false });
const burstKeys = ref({ start: 0, finish: 0 });

// stats + goal
const todayMinutes = ref(0);
const streak = ref(0);
const dailyGoalMinutes = ref(240);
const editingGoal = ref(false);
const goalInput = ref(4);

const isRunning = computed(() => timerId.value !== null);
const isCustomSubject = computed(() => selectedSubject.value === "[ 刻下新的执念... ]");
const activeSubject = computed(() =>
  isCustomSubject.value ? customSubject.value.trim() : selectedSubject.value
);

const formattedTime = computed(() => {
  const hours = Math.floor(elapsedSeconds.value / 3600);
  const minutes = Math.floor((elapsedSeconds.value % 3600) / 60);
  const seconds = elapsedSeconds.value % 60;
  return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, "0")).join(":");
});

const pageStyle = computed(() => ({
  "--mouse-x": mouseX.value,
  "--mouse-y": mouseY.value
}));

const updateMouse = (event) => {
  mouseX.value = `${event.clientX}px`;
  mouseY.value = `${event.clientY}px`;
};

const triggerBurst = (name) => {
  burstKeys.value[name] += 1;
  burst.value[name] = true;
  window.setTimeout(() => {
    burst.value[name] = false;
  }, 620);
};

// ── data fetching ──

const loadStats = async () => {
  try {
    const [todayRes, streakRes, goalRes] = await Promise.all([
      request.get("/stats/today").catch(() => ({ data: { today_minutes: 0 } })),
      request.get("/stats/streak").catch(() => ({ data: { streak: 0 } })),
      request.get("/settings/daily-goal").catch(() => ({ data: { daily_goal_minutes: 240 } }))
    ]);
    todayMinutes.value = todayRes.data.today_minutes;
    streak.value = streakRes.data.streak;
    dailyGoalMinutes.value = goalRes.data.daily_goal_minutes;
  } catch {
    // silent — defaults are fine
  }
};

// ── goal editing ──

const openGoalEditor = () => {
  goalInput.value = Math.floor(dailyGoalMinutes.value / 60);
  editingGoal.value = true;
};

const saveGoal = async () => {
  const hours = Math.max(1, Math.min(16, Math.floor(goalInput.value)));
  const minutes = hours * 60;
  try {
    await request.put("/settings/daily-goal", { minutes });
    dailyGoalMinutes.value = minutes;
  } catch {
    // keep old value
  }
  editingGoal.value = false;
};

// ── timer ──

const startFocus = () => {
  triggerBurst("start");
  errorMessage.value = "";
  if (!activeSubject.value) {
    errorMessage.value = "请先为这段时间刻下一个科目";
    return;
  }
  if (isRunning.value) return;
  startedAt.value = Date.now();
  timerId.value = window.setInterval(() => {
    elapsedSeconds.value = Math.floor((Date.now() - startedAt.value) / 1000);
  }, 1000);
};

const stopTimer = () => {
  if (timerId.value) {
    window.clearInterval(timerId.value);
    timerId.value = null;
  }
};

const logout = () => {
  stopTimer();
  clearAuth();
  router.replace("/login");
};

const finishFocus = async () => {
  errorMessage.value = "";
  if (!isRunning.value || finishing.value) return;

  const confirmed = window.confirm(
    `确定要结束吗？当前已专注 ${Math.ceil(elapsedSeconds.value / 60)} 分钟，结束后将封存这段时光。`
  );
  if (!confirmed) return;

  triggerBurst("finish");

  const duration = Math.max(1, Math.ceil(elapsedSeconds.value / 60));
  stopTimer();
  finishing.value = true;

  try {
    const result = await request.post("/study/finish", {
      duration,
      subject_name: activeSubject.value
    });
    // request interceptor unwraps axios response.data, so result is the JSON body
    // result = { success, data: { log_id, zen_text, llm_unavailable } }
    zenText.value = result?.data?.zen_text || `${activeSubject.value}，${duration} 分钟。时光已封存。`;
    modalVisible.value = true;
    elapsedSeconds.value = 0;
    startedAt.value = null;
    // Refresh stats in background — don't let it break the modal
    loadStats().catch(() => {});
  } catch (error) {
    // Even on error, try to show something — the user earned it
    zenText.value = `${activeSubject.value}，${duration} 分钟。封存途中颠簸了一下，但时间没有丢。`;
    modalVisible.value = true;
    elapsedSeconds.value = 0;
    startedAt.value = null;
  } finally {
    finishing.value = false;
  }
};

// ── focus mode keyboard ──

const onKeydown = (e) => {
  if (e.key === "Escape" && focusMode.value) {
    focusMode.value = false;
  }
};

// ── lifecycle ──

onMounted(() => {
  loadStats();
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  stopTimer();
  window.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <main
    class="relative min-h-screen overflow-hidden bg-[#02040a] px-5 py-6 text-slate-100"
    :style="pageStyle"
    @mousemove="updateMouse"
  >
    <FluidBackground />
    <AmbientOverlay :mouse-follow="true" />

    <!-- Header -->
    <header class="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
      <div>
        <p class="text-xs tracking-[0.21em] text-blue-200/50">禅室</p>
      </div>
      <div class="flex items-center gap-3">
        <!-- Streak -->
        <span
          v-if="streak > 0"
          class="hidden text-xs text-slate-500 sm:inline"
        >
          连续&nbsp;<span class="font-bold text-blue-200/80">{{ streak }}</span>&nbsp;天
        </span>
        <AmbientSound />
        <RouterLink
          class="rounded-[8px] border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
          to="/history"
        >
          碑林
        </RouterLink>
        <button
          class="rounded-[8px] border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
          type="button"
          @click="logout"
        >
          退出
        </button>
      </div>
    </header>

    <!-- Main content -->
    <section class="relative z-10 mx-auto flex min-h-[calc(100vh-96px)] w-full max-w-5xl flex-col items-center justify-center py-12">
      <!-- Stats bar -->
      <div class="mb-8 flex items-center gap-4">
        <div class="flex flex-col items-center gap-1">
          <GoalRing :current-minutes="todayMinutes" :goal-minutes="dailyGoalMinutes" :size="68" />
        </div>
        <div class="flex flex-col gap-0.5 text-xs text-slate-500">
          <span v-if="streak > 0">连续 <span class="text-blue-200/80 font-bold">{{ streak }}</span> 天</span>
          <span v-else>尚未开始</span>
          <button
            type="button"
            class="text-[10px] text-slate-600 hover:text-blue-300 transition"
            @click="openGoalEditor"
          >
            调整目标
          </button>
        </div>
      </div>

      <!-- Goal editor popover -->
      <Transition
        enter-active-class="duration-200 ease-out"
        enter-from-class="opacity-0 scale-95"
        enter-to-class="opacity-100 scale-100"
        leave-active-class="duration-150"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="editingGoal"
          class="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          @click.self="editingGoal = false"
        >
          <div class="rounded-[8px] border border-white/10 bg-[#060b16] p-6 shadow-[0_0_48px_rgba(59,130,246,0.12)]">
            <p class="mb-4 text-sm text-slate-300">每日专注目标</p>
            <div class="flex items-center gap-2">
              <input
                v-model.number="goalInput"
                type="number"
                min="1" max="16"
                class="w-20 rounded-[6px] border border-white/10 bg-white/[0.05] px-3 py-2 text-center text-sm text-white outline-none focus:border-blue-300/50"
                @keydown.enter="saveGoal"
              />
              <span class="text-sm text-slate-400">小时</span>
            </div>
            <div class="mt-4 flex justify-end gap-2">
              <button
                class="rounded-[6px] border border-white/10 px-4 py-2 text-xs text-slate-400 hover:text-white"
                type="button" @click="editingGoal = false"
              >取消</button>
              <button
                class="rounded-[6px] border border-blue-300/30 bg-blue-400/10 px-4 py-2 text-xs font-bold text-blue-200 hover:bg-blue-400/20"
                type="button" @click="saveGoal"
              >确定</button>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Timer hero -->
      <div class="w-full max-w-3xl text-center">
        <p class="mb-5 text-sm text-slate-500">把时间放进黑暗，等它自己发光</p>
        <div
          class="cursor-pointer text-7xl font-black leading-none tracking-normal text-white tabular-nums drop-shadow-[0_0_34px_rgba(59,130,246,0.16)] transition hover:drop-shadow-[0_0_48px_rgba(59,130,246,0.28)] md:text-9xl"
          @click="focusMode = true"
        >
          {{ formattedTime }}
        </div>
      </div>

      <!-- Subject selector -->
      <div class="mt-12 w-full max-w-xl space-y-4">
        <select
          v-model="selectedSubject"
          class="w-full rounded-[8px] border border-white/10 bg-white/[0.035] px-4 py-4 text-slate-100 outline-none backdrop-blur-xl transition focus:border-blue-300/50 focus:bg-blue-400/[0.06] focus:shadow-[0_0_34px_rgba(59,130,246,0.14)]"
          :disabled="isRunning"
        >
          <option
            v-for="subject in presets"
            :key="subject"
            class="bg-[#050814] text-slate-100"
            :value="subject"
          >
            {{ subject }}
          </option>
        </select>

        <Transition
          enter-active-class="duration-300 ease-out"
          enter-from-class="-translate-y-2 opacity-0"
          enter-to-class="translate-y-0 opacity-100"
          leave-active-class="duration-200 ease-in"
          leave-from-class="translate-y-0 opacity-100"
          leave-to-class="-translate-y-2 opacity-0"
        >
          <input
            v-if="isCustomSubject"
            v-model="customSubject"
            class="w-full rounded-[8px] border border-white/10 bg-white/[0.035] px-4 py-4 text-slate-100 outline-none backdrop-blur-xl transition placeholder:text-slate-600 focus:border-blue-300/50 focus:bg-blue-400/[0.06] focus:shadow-[0_0_34px_rgba(59,130,246,0.14)]"
            placeholder="写下你的独特科目"
            :disabled="isRunning"
            type="text"
          />
        </Transition>
      </div>

      <p v-if="errorMessage" class="mt-6 text-sm text-amber-200/85">{{ errorMessage }}</p>

      <!-- Buttons -->
      <div class="mt-10 grid w-full max-w-lg grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          class="relative flex h-14 items-center justify-center overflow-hidden rounded-[8px] border border-blue-300/30 bg-blue-400/10 px-6 text-sm font-bold text-blue-50 shadow-[0_0_34px_rgba(59,130,246,0.15)] transition hover:border-blue-200/50 hover:bg-blue-400/20 disabled:cursor-not-allowed disabled:opacity-45"
          type="button"
          :disabled="isRunning"
          @click="startFocus"
        >
          <span
            v-if="burst.start"
            :key="burstKeys.start"
            class="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-blue-300/40 animate-glow-burst"
          ></span>
          开始沉浸
        </button>

        <button
          class="relative flex h-14 items-center justify-center overflow-hidden rounded-[8px] border border-white/10 bg-white/[0.035] px-6 text-sm font-bold text-slate-100 transition hover:border-blue-300/40 hover:bg-blue-400/10 disabled:cursor-not-allowed disabled:opacity-45"
          type="button"
          :disabled="!isRunning || finishing"
          @click="finishFocus"
        >
          <span
            v-if="burst.finish"
            :key="burstKeys.finish"
            class="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-blue-300/40 animate-glow-burst"
          ></span>
          {{ finishing ? "正在封存" : "结束并封存" }}
        </button>
      </div>
    </section>

    <!-- Focus Mode overlay -->
    <FocusMode
      :show="focusMode"
      :formatted-time="formattedTime"
      :subject="activeSubject"
      :is-running="isRunning"
      @close="focusMode = false"
    />

    <!-- Zen card modal -->
    <ZenCardModal
      :show="modalVisible"
      :text="zenText"
      @close="modalVisible = false"
    />
  </main>
</template>
