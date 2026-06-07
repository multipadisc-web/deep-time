<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink, useRouter } from "vue-router";
import FluidBackground from "../components/FluidBackground.vue";
import AmbientOverlay from "../components/AmbientOverlay.vue";
import AmbientSound from "../components/AmbientSound.vue";
import FocusMode from "../components/FocusMode.vue";
import GoalRing from "../components/GoalRing.vue";
import ZenCardModal from "../components/ZenCardModal.vue";
import ThemePicker from "../components/ThemePicker.vue";
import ParticleSettings from "../components/ParticleSettings.vue";
import FontSwitcher from "../components/FontSwitcher.vue";
import PomodoroSettings from "../components/PomodoroSettings.vue";
import SubjectManager from "../components/SubjectManager.vue";
import AchievementPanel from "../components/AchievementPanel.vue";
import ShareCard from "../components/ShareCard.vue";
import OnlineCounter from "../components/OnlineCounter.vue";
import request from "../utils/request";
import { clearAuth } from "../utils/auth";
import usePreferences from "../composables/usePreferences";

const router = useRouter();
const { prefs, loaded: prefsLoaded, ZEN_STYLES } = usePreferences();

// ── Subjects ──
const defaultPresets = ["高等数学", "英语阅读", "算法刷题", "专业课", "论文写作"];
const customSubjects = ref([]);
const selectedSubject = ref(defaultPresets[0]);
const customSubject = ref("");
const showSubjectManager = ref(false);

const allSubjects = computed(() => {
  const customs = customSubjects.value.map(s => s.name);
  return [...defaultPresets, ...customs];
});

const isCustomSubject = computed(() => !allSubjects.value.includes(selectedSubject.value) && selectedSubject.value !== "自定义...");

const activeSubject = computed(() => {
  if (selectedSubject.value === "自定义...") return customSubject.value.trim();
  return selectedSubject.value;
});

const loadSubjects = async () => {
  try {
    const res = await request.get("/settings/subjects");
    customSubjects.value = res.data || [];
  } catch { customSubjects.value = []; }
};

// ── Subject color lookup ──
const subjectColorMap = computed(() => {
  const map = {};
  customSubjects.value.forEach(s => { map[s.name] = s.color; });
  return map;
});

// ── Timer state ──
const timerMode = ref("countup"); // "countup" | "countdown"
const countdownTarget = ref(25); // minutes
const countdownRemaining = ref(0); // seconds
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

// ── Pomodoro ──
const pomodoroPhase = ref("focus"); // "focus" | "break" | "longBreak"
const pomodoroCycle = ref(0);

// ── Intention ──
const intention = ref("");
const showIntentionInput = ref(false);

// ── Break reminder ──
const breakReminderShown = ref(false);
let breakReminderTimer = null;

// ── Share card ──
const showShareCard = ref(false);
const lastDuration = ref(0);

// ── Stats ──
const todayMinutes = ref(0);
const streak = ref(0);
const dailyGoalMinutes = ref(240);
const editingGoal = ref(false);
const goalInput = ref(4);

// ── Settings panel ──
const showSettings = ref(false);
const showAchievements = ref(false);

// ── Achievement notification ──
const achievementToast = ref(null); // { icon, title }

const isRunning = computed(() => timerId.value !== null);

const formattedTime = computed(() => {
  const total = timerMode.value === "countdown" ? countdownRemaining.value : elapsedSeconds.value;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, "0")).join(":");
});

const isPomodoroActive = computed(() => prefs.value?.pomodoro?.focusMinutes > 0);

const pageStyle = computed(() => ({
  "--mouse-x": mouseX.value,
  "--mouse-y": mouseY.value,
  fontFamily: prefs.value?.font === "serif" ? "'Noto Serif SC', Georgia, serif"
    : prefs.value?.font === "thin" ? "'Inter', 'PingFang SC', system-ui, sans-serif"
    : undefined
}));

const timerFontStyle = computed(() => {
  if (!prefs.value) return {};
  const f = prefs.value.font;
  if (f === "serif") return { fontFamily: "'Noto Serif SC', 'Source Han Serif SC', Georgia, serif" };
  if (f === "thin") return { fontFamily: "'Inter', 'PingFang SC', system-ui, sans-serif", fontWeight: "200" };
  return {};
});

const updateMouse = (event) => {
  mouseX.value = `${event.clientX}px`;
  mouseY.value = `${event.clientY}px`;
};

const triggerBurst = (name) => {
  burstKeys.value[name] += 1;
  burst.value[name] = true;
  window.setTimeout(() => { burst.value[name] = false; }, 620);
};

// ── Data fetching ──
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
  } catch { /* silent */ }
};

// ── Achievements ──
const checkAchievements = async () => {
  try {
    const res = await request.post("/achievements/check");
    const newly = res.data?.newlyUnlocked || [];
    if (newly.length > 0) {
      achievementToast.value = newly[0];
      setTimeout(() => { achievementToast.value = null; }, 4000);
    }
  } catch { /* silent */ }
};

// ── Goal editing ──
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
  } catch { /* keep old */ }
  editingGoal.value = false;
};

// ── Timer ──
const startFocus = () => {
  errorMessage.value = "";
  if (!activeSubject.value) {
    errorMessage.value = "请先为这段时间刻下一个科目";
    return;
  }
  if (isRunning.value) return;

  // Show intention input if not yet
  if (!showIntentionInput.value) {
    showIntentionInput.value = true;
    // auto-start after intention
    return;
  }

  triggerBurst("start");
  startedAt.value = Date.now();

  if (timerMode.value === "countdown") {
    countdownRemaining.value = countdownTarget.value * 60;
    elapsedSeconds.value = 0;
  } else {
    elapsedSeconds.value = 0;
  }

  timerId.value = window.setInterval(() => {
    const delta = Math.floor((Date.now() - startedAt.value) / 1000);

    if (timerMode.value === "countdown") {
      const remaining = countdownTarget.value * 60 - delta;
      countdownRemaining.value = Math.max(0, remaining);
      if (remaining <= 0) {
        // Countdown finished — auto transition
        if (isPomodoroActive.value && pomodoroPhase.value === "focus") {
          startBreak();
        } else {
          finishFocus();
        }
      }
    } else {
      elapsedSeconds.value = delta;
    }

    // Break reminder
    if (prefs.value?.breakReminder > 0 && delta > 0 && delta % (prefs.value.breakReminder * 60) === 0) {
      breakReminderShown.value = true;
      setTimeout(() => { breakReminderShown.value = false; }, 5000);
    }
  }, 1000);

  showIntentionInput.value = false;
};

const startBreak = () => {
  stopTimer();
  if (!prefs.value) return;
  const p = prefs.value.pomodoro;
  pomodoroCycle.value++;
  const isLong = pomodoroCycle.value % p.cyclesBeforeLongBreak === 0;
  pomodoroPhase.value = isLong ? "longBreak" : "break";
  countdownTarget.value = isLong ? p.longBreakMinutes : p.breakMinutes;
  timerMode.value = "countdown";
  countdownRemaining.value = countdownTarget.value * 60;
  timerId.value = window.setInterval(() => {
    const remaining = countdownRemaining.value - 1;
    countdownRemaining.value = Math.max(0, remaining);
    if (remaining <= 0) {
      pomodoroPhase.value = "focus";
      countdownTarget.value = p.focusMinutes;
      countdownRemaining.value = countdownTarget.value * 60;
      // Don't auto-start, let user manually start
      stopTimer();
    }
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
      subject_name: activeSubject.value,
      intention: intention.value,
      zen_style: prefs.value?.zenStyle || "zen"
    });
    zenText.value = result?.data?.zen_text || `${activeSubject.value}，${duration} 分钟。时光已封存。`;
    lastDuration.value = duration;
    modalVisible.value = true;
    elapsedSeconds.value = 0;
    countdownRemaining.value = 0;
    startedAt.value = null;
    intention.value = "";
    loadStats().catch(() => {});
    checkAchievements();
  } catch {
    zenText.value = `${activeSubject.value}，${duration} 分钟。封存途中颠簸了一下，但时间没有丢。`;
    lastDuration.value = duration;
    modalVisible.value = true;
    elapsedSeconds.value = 0;
    countdownRemaining.value = 0;
    startedAt.value = null;
  } finally {
    finishing.value = false;
  }
};

const onSubjectSelect = (name) => {
  selectedSubject.value = name;
};

// ── Focus mode keyboard ──
const onKeydown = (e) => {
  if (e.key === "Escape" && focusMode.value) {
    focusMode.value = false;
  }
};

// ── Lifecycle ──
onMounted(() => {
  loadStats();
  loadSubjects();
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  stopTimer();
  if (breakReminderTimer) clearInterval(breakReminderTimer);
  window.removeEventListener("keydown", onKeydown);
});

// When prefs load, sync timer mode settings
watch(prefsLoaded, (loaded) => {
  if (loaded && prefs.value) {
    if (prefs.value.pomodoro?.focusMinutes) {
      countdownTarget.value = prefs.value.pomodoro.focusMinutes;
    }
  }
});
</script>

<template>
  <main
    class="relative min-h-screen overflow-hidden bg-[#02040a] px-5 py-6 text-slate-100"
    :style="pageStyle"
    @mousemove="updateMouse"
  >
    <FluidBackground :particle-params="prefs?.particles || {}" />
    <AmbientOverlay :mouse-follow="true" />

    <!-- Achievement Toast -->
    <Transition enter-active-class="duration-300 ease-out" enter-from-class="opacity-0 -translate-y-4" enter-to-class="opacity-100 translate-y-0"
      leave-active-class="duration-300 ease-in" leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="achievementToast"
        class="fixed top-6 left-1/2 z-50 -translate-x-1/2 rounded-[8px] border border-amber-400/30 bg-amber-400/10 px-6 py-3 shadow-[0_0_32px_rgba(251,191,36,0.15)] backdrop-blur-xl">
        <span class="text-lg mr-2">{{ achievementToast.icon }}</span>
        <span class="text-sm font-bold text-amber-200">成就解锁：{{ achievementToast.title }}</span>
      </div>
    </Transition>

    <!-- Header -->
    <header class="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
      <div class="flex items-center gap-4">
        <p class="text-xs tracking-[0.21em] text-blue-200/50">禅室</p>
        <OnlineCounter />
      </div>
      <div class="flex items-center gap-3">
        <span v-if="streak > 0" class="hidden text-xs text-slate-500 sm:inline">
          连续&nbsp;<span class="font-bold text-blue-200/80">{{ streak }}</span>&nbsp;天
        </span>
        <button
          type="button"
          class="rounded-[8px] border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
          @click="showSettings = true"
          title="设置"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12a7.5 7.5 0 0 0 14.3 3.5M6 9a3 3 0 0 0 3-3m0 0a7.5 7.5 0 0 1 9 2.5M15 6a3 3 0 1 0-6 0m6 0a3 3 0 0 1 3 3m0 0a7.5 7.5 0 0 1-5 7M3 12a9 9 0 1 0 18 0" />
          </svg>
        </button>
        <AmbientSound />
        <RouterLink class="rounded-[8px] border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white" to="/history">碑林</RouterLink>
        <button class="rounded-[8px] border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white" type="button" @click="logout">退出</button>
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
          <button type="button" class="text-[10px] text-slate-600 hover:text-blue-300 transition" @click="openGoalEditor">调整目标</button>
        </div>
      </div>

      <!-- Goal editor popover -->
      <Transition enter-active-class="duration-200 ease-out" enter-from-class="opacity-0 scale-95" enter-to-class="opacity-100 scale-100"
        leave-active-class="duration-150" leave-from-class="opacity-100" leave-to-class="opacity-0">
        <div v-if="editingGoal" class="fixed inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="editingGoal = false">
          <div class="rounded-[8px] border border-white/10 bg-[#060b16] p-6 shadow-[0_0_48px_rgba(59,130,246,0.12)]">
            <p class="mb-4 text-sm text-slate-300">每日专注目标</p>
            <div class="flex items-center gap-2">
              <input v-model.number="goalInput" type="number" min="1" max="16"
                class="w-20 rounded-[6px] border border-white/10 bg-white/[0.05] px-3 py-2 text-center text-sm text-white outline-none focus:border-blue-300/50"
                @keydown.enter="saveGoal" />
              <span class="text-sm text-slate-400">小时</span>
            </div>
            <div class="mt-4 flex justify-end gap-2">
              <button class="rounded-[6px] border border-white/10 px-4 py-2 text-xs text-slate-400 hover:text-white" type="button" @click="editingGoal = false">取消</button>
              <button class="rounded-[6px] border border-blue-300/30 bg-blue-400/10 px-4 py-2 text-xs font-bold text-blue-200 hover:bg-blue-400/20" type="button" @click="saveGoal">确定</button>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Timer mode toggle -->
      <div class="mb-6 flex gap-2">
        <button
          type="button"
          class="rounded-[6px] border px-3 py-1.5 text-xs transition"
          :class="timerMode === 'countup' ? 'border-blue-300/40 bg-blue-400/10 text-blue-200' : 'border-white/10 bg-white/[0.02] text-slate-500 hover:text-slate-300'"
          @click="timerMode = 'countup'"
        >正计时</button>
        <button
          type="button"
          class="rounded-[6px] border px-3 py-1.5 text-xs transition"
          :class="timerMode === 'countdown' ? 'border-blue-300/40 bg-blue-400/10 text-blue-200' : 'border-white/10 bg-white/[0.02] text-slate-500 hover:text-slate-300'"
          @click="timerMode = 'countdown'"
        >倒计时</button>
        <!-- Countdown target (only in countdown mode) -->
        <div v-if="timerMode === 'countdown' && prefs" class="flex items-center gap-1.5 ml-2">
          <input
            v-model.number="countdownTarget"
            type="number" min="1" max="480"
            class="w-14 rounded-[6px] border border-white/10 bg-white/[0.05] px-2 py-1 text-center text-xs text-white outline-none focus:border-blue-300/50"
            :disabled="isRunning"
          />
          <span class="text-[10px] text-slate-600">分钟</span>
        </div>
      </div>

      <!-- Pomodoro phase indicator -->
      <div v-if="isPomodoroActive && pomodoroCycle > 0" class="mb-4 flex items-center gap-3">
        <span class="text-xs px-2 py-0.5 rounded-full" :class="pomodoroPhase === 'focus' ? 'bg-blue-400/15 text-blue-300' : 'bg-emerald-400/15 text-emerald-300'">
          {{ pomodoroPhase === 'focus' ? '专注中' : pomodoroPhase === 'break' ? '短休息' : '长休息' }}
        </span>
        <span class="text-[10px] text-slate-600">第 {{ pomodoroCycle }} 轮</span>
      </div>

      <!-- Timer hero -->
      <div class="w-full max-w-3xl text-center">
        <p class="mb-5 text-sm text-slate-500">把时间放进黑暗，等它自己发光</p>
        <div
          class="cursor-pointer text-7xl font-black leading-none tracking-normal text-white tabular-nums drop-shadow-[0_0_34px_rgba(59,130,246,0.16)] transition hover:drop-shadow-[0_0_48px_rgba(59,130,246,0.28)] md:text-9xl"
          :style="timerFontStyle"
          @click="focusMode = true"
        >
          {{ formattedTime }}
        </div>
      </div>

      <!-- Break reminder -->
      <Transition enter-active-class="duration-300 ease-out" enter-from-class="opacity-0 translate-y-2" enter-to-class="opacity-100 translate-y-0"
        leave-active-class="duration-300 ease-in" leave-from-class="opacity-100" leave-to-class="opacity-0">
        <p v-if="breakReminderShown" class="mt-4 text-xs text-amber-300/80 animate-pulse">已经专注了一段时间，记得抬头看看窗外 🌿</p>
      </Transition>

      <!-- Subject selector — chip buttons -->
      <div class="mt-12 w-full max-w-xl">
        <div class="flex flex-wrap gap-2 justify-center">
          <button
            v-for="subject in allSubjects"
            :key="subject"
            type="button"
            class="rounded-[8px] border px-3 py-2 text-sm transition disabled:opacity-40"
            :class="selectedSubject === subject
              ? 'border-blue-300/50 bg-blue-400/15 text-blue-200'
              : 'border-white/10 bg-white/[0.025] text-slate-400 hover:border-white/20 hover:text-slate-200'"
            :style="selectedSubject === subject && subjectColorMap[subject] ? { borderColor: subjectColorMap[subject] + '88', backgroundColor: subjectColorMap[subject] + '18' } : {}"
            :disabled="isRunning"
            @click="onSubjectSelect(subject)"
          >
            <span v-if="customSubjects.find(s => s.name === subject)?.emoji" class="mr-1">{{ customSubjects.find(s => s.name === subject).emoji }}</span>
            {{ subject }}
          </button>
          <button
            type="button"
            class="rounded-[8px] border border-dashed border-white/10 bg-white/[0.01] px-3 py-2 text-sm text-slate-500 hover:border-blue-300/30 hover:text-blue-300 transition disabled:opacity-40"
            :class="{ 'border-blue-300/50 bg-blue-400/10 text-blue-200': selectedSubject === '自定义...' }"
            :disabled="isRunning"
            @click="selectedSubject = '自定义...'; customSubject = ''"
          >
            + 自定义
          </button>
          <button
            type="button"
            class="rounded-[8px] border border-white/10 bg-white/[0.02] px-3 py-2 text-sm text-slate-500 hover:text-blue-300 transition"
            @click="showSubjectManager = true"
          >
            管理科目
          </button>
        </div>

        <Transition enter-active-class="duration-300 ease-out" enter-from-class="-translate-y-2 opacity-0" enter-to-class="translate-y-0 opacity-100"
          leave-active-class="duration-200 ease-in" leave-from-class="translate-y-0 opacity-100" leave-to-class="-translate-y-2 opacity-0">
          <input
            v-if="selectedSubject === '自定义...'"
            v-model="customSubject"
            class="mt-3 w-full rounded-[8px] border border-white/10 bg-white/[0.035] px-4 py-4 text-slate-100 outline-none backdrop-blur-xl transition placeholder:text-slate-600 focus:border-blue-300/50 focus:bg-blue-400/[0.06] focus:shadow-[0_0_34px_rgba(59,130,246,0.14)]"
            placeholder="写下你的独特科目"
            :disabled="isRunning"
            type="text"
          />
        </Transition>
      </div>

      <!-- Intention input -->
      <div class="mt-6 w-full max-w-lg">
        <input
          v-model="intention"
          class="w-full rounded-[8px] border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-slate-300 outline-none backdrop-blur-xl transition placeholder:text-slate-600 focus:border-blue-300/50 focus:bg-blue-400/[0.04]"
          placeholder="今日意图（可选）：比如'把动态规划彻底搞懂'"
          :disabled="isRunning"
          type="text"
          @keydown.enter="startFocus"
        />
      </div>

      <p v-if="errorMessage" class="mt-6 text-sm text-amber-200/85">{{ errorMessage }}</p>

      <!-- Buttons -->
      <div class="mt-8 grid w-full max-w-lg grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          class="relative flex h-14 items-center justify-center overflow-hidden rounded-[8px] border border-blue-300/30 bg-blue-400/10 px-6 text-sm font-bold text-blue-50 shadow-[0_0_34px_rgba(59,130,246,0.15)] transition hover:border-blue-200/50 hover:bg-blue-400/20 disabled:cursor-not-allowed disabled:opacity-45"
          type="button"
          :disabled="isRunning"
          @click="startFocus"
        >
          <span v-if="burst.start" :key="burstKeys.start" class="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-blue-300/40 animate-glow-burst"></span>
          开始沉浸
        </button>

        <button
          class="relative flex h-14 items-center justify-center overflow-hidden rounded-[8px] border border-white/10 bg-white/[0.035] px-6 text-sm font-bold text-slate-100 transition hover:border-blue-300/40 hover:bg-blue-400/10 disabled:cursor-not-allowed disabled:opacity-45"
          type="button"
          :disabled="!isRunning || finishing"
          @click="finishFocus"
        >
          <span v-if="burst.finish" :key="burstKeys.finish" class="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-blue-300/40 animate-glow-burst"></span>
          {{ finishing ? "正在封存" : "结束并封存" }}
        </button>
      </div>
    </section>

    <!-- Settings slide-over -->
    <Transition enter-active-class="duration-300 ease-out" enter-from-class="opacity-0" enter-to-class="opacity-100"
      leave-active-class="duration-200 ease-in" leave-from-class="opacity-100" leave-to-class="opacity-0">
      <div v-if="showSettings" class="fixed inset-0 z-40 flex justify-end bg-black/40 backdrop-blur-sm" @click.self="showSettings = false">
        <div class="w-full max-w-sm h-full overflow-y-auto border-l border-white/10 bg-[#060b16] p-6 shadow-[0_0_80px_rgba(59,130,246,0.1)]">
          <div class="flex items-center justify-between mb-8">
            <p class="text-sm font-bold text-slate-200">设置</p>
            <button class="text-slate-500 hover:text-white text-lg leading-none" type="button" @click="showSettings = false">&times;</button>
          </div>

          <div class="space-y-8">
            <ThemePicker />
            <ParticleSettings />
            <FontSwitcher />
            <PomodoroSettings />

            <!-- Break reminder -->
            <div>
              <p class="mb-3 text-xs tracking-wider text-slate-500">休息提醒</p>
              <div class="flex items-center gap-2">
                <select
                  v-model="prefs.breakReminder"
                  class="flex-1 rounded-[6px] border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white outline-none focus:border-blue-300/50"
                >
                  <option :value="0" class="bg-[#060b16]">关闭</option>
                  <option :value="30" class="bg-[#060b16]">每 30 分钟</option>
                  <option :value="45" class="bg-[#060b16]">每 45 分钟</option>
                  <option :value="60" class="bg-[#060b16]">每 60 分钟</option>
                </select>
              </div>
            </div>

            <!-- Zen style -->
            <div>
              <p class="mb-3 text-xs tracking-wider text-slate-500">禅语文风</p>
              <div class="space-y-2">
                <button
                  v-for="s in ZEN_STYLES" :key="s.id"
                  type="button"
                  class="w-full rounded-[6px] border px-3 py-2 text-left text-xs transition"
                  :class="prefs.zenStyle === s.id ? 'border-blue-300/40 bg-blue-400/10 text-blue-200' : 'border-white/5 bg-white/[0.01] text-slate-400 hover:border-white/15'"
                  @click="prefs.zenStyle = s.id"
                >
                  <span class="font-bold">{{ s.label }}</span>
                  <span class="ml-2 text-slate-600">{{ s.desc }}</span>
                </button>
              </div>
            </div>

            <!-- Zen template -->
            <div>
              <p class="mb-3 text-xs tracking-wider text-slate-500">自定义禅语模板（可选）</p>
              <textarea
                v-model="prefs.zenTemplate"
                class="w-full rounded-[6px] border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white outline-none focus:border-blue-300/50 placeholder:text-slate-600 h-16 resize-none"
                placeholder="{subject}，{duration}分钟。{time}的灯光下，你与{subject}对坐无言。"
              ></textarea>
            </div>

            <!-- Week start -->
            <div>
              <p class="mb-3 text-xs tracking-wider text-slate-500">周起始日</p>
              <div class="flex gap-2">
                <button
                  v-for="(label, idx) in ['周日', '周一']" :key="idx"
                  type="button"
                  class="flex-1 rounded-[6px] border px-3 py-2 text-xs transition"
                  :class="prefs.weekStart === idx ? 'border-blue-300/40 bg-blue-400/10 text-blue-200' : 'border-white/10 bg-white/[0.02] text-slate-400 hover:text-slate-200'"
                  @click="prefs.weekStart = idx"
                >{{ label }}</button>
              </div>
            </div>

            <!-- Subject management -->
            <div>
              <p class="mb-3 text-xs tracking-wider text-slate-500">科目管理</p>
              <button
                class="w-full rounded-[6px] border border-white/10 bg-white/[0.02] px-3 py-2 text-xs text-slate-400 hover:text-blue-300 transition"
                type="button"
                @click="showSubjectManager = true"
              >打开科目管理器</button>
            </div>

            <!-- Achievements -->
            <div>
              <button
                class="w-full rounded-[6px] border border-amber-400/20 bg-amber-400/[0.04] px-3 py-2 text-xs text-amber-300/80 hover:bg-amber-400/10 transition"
                type="button"
                @click="showAchievements = true"
              >🏆 查看成就</button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Subject Manager modal -->
    <SubjectManager :show="showSubjectManager" :selected-subject="selectedSubject" @close="showSubjectManager = false; loadSubjects()" @select="onSubjectSelect" />

    <!-- Achievement Panel modal -->
    <AchievementPanel :show="showAchievements" @close="showAchievements = false" />

    <!-- Focus Mode overlay -->
    <FocusMode :show="focusMode" :formatted-time="formattedTime" :subject="activeSubject" :is-running="isRunning" @close="focusMode = false" />

    <!-- Zen card modal -->
    <ZenCardModal
      :show="modalVisible"
      :text="zenText"
      :intention="intention"
      :subject="activeSubject"
      :duration="lastDuration"
      @close="modalVisible = false"
      @share="showShareCard = true"
    />

    <!-- Share card modal -->
    <ShareCard
      :show="showShareCard"
      :subject="activeSubject"
      :duration="lastDuration"
      :zen-text="zenText"
      :intention="intention"
      @close="showShareCard = false"
    />
  </main>
</template>
