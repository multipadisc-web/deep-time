<script setup>
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import request from "../utils/request";
import AmbientOverlay from "../components/AmbientOverlay.vue";
import StatsOverview from "../components/StatsOverview.vue";
import AchievementPanel from "../components/AchievementPanel.vue";
import { clearAuth } from "../utils/auth";
import usePreferences from "../composables/usePreferences";

const router = useRouter();
const { prefs } = usePreferences();
const records = ref([]);
const loading = ref(false);
const errorMessage = ref("");
const copiedId = ref(null);
const mouseX = ref("50%");
const mouseY = ref("50%");
const exporting = ref(false);

// tabs
const activeTab = ref("timeline"); // "timeline" | "stats"
const showAchievements = ref(false);

// stats
const statsWeekly = ref([]);
const statsSubjects = ref([]);
const statsTotal = ref(0);
const statsGoal = ref(240);

// subjects color map
const subjectColors = ref({});

const pageStyle = computed(() => ({
  "--mouse-x": mouseX.value,
  "--mouse-y": mouseY.value
}));

const updateMouse = (event) => {
  mouseX.value = `${event.clientX}px`;
  mouseY.value = `${event.clientY}px`;
};

const loadHistory = async () => {
  loading.value = true;
  errorMessage.value = "";
  try {
    const response = await request.get("/study/history");
    records.value = response.data || [];
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "时间碑林暂时无法显影";
  } finally {
    loading.value = false;
  }
};

const loadSubjects = async () => {
  try {
    const res = await request.get("/settings/subjects");
    const map = {};
    (res.data || []).forEach(s => { map[s.name] = s.color; });
    subjectColors.value = map;
  } catch { subjectColors.value = {}; }
};

const loadStats = async () => {
  try {
    const [weeklyRes, overviewRes, goalRes] = await Promise.all([
      request.get("/stats/weekly").catch(() => ({ data: [] })),
      request.get("/stats/overview").catch(() => ({ data: { total_minutes: 0, subjects: [] } })),
      request.get("/settings/daily-goal").catch(() => ({ data: { daily_goal_minutes: 240 } }))
    ]);
    statsWeekly.value = weeklyRes.data || [];
    statsTotal.value = overviewRes.data.total_minutes;
    statsSubjects.value = overviewRes.data.subjects || [];
    statsGoal.value = goalRes.data.daily_goal_minutes;
  } catch { /* silent */ }
};

const copyRecord = async (record) => {
  const text = `${record.subject_name}，${record.duration} 分钟。\n${record.zen_text}`;
  try {
    await navigator.clipboard.writeText(text);
    copiedId.value = record.id;
    window.setTimeout(() => {
      if (copiedId.value === record.id) copiedId.value = null;
    }, 1600);
  } catch {
    errorMessage.value = "复制失败，请检查浏览器剪贴板权限";
  }
};

const exportData = async (format) => {
  exporting.value = true;
  try {
    if (format === "csv") {
      const url = "/api/study/export?format=csv";
      const token = localStorage.getItem("token");
      const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const blob = await response.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "deep-time-export.csv";
      a.click();
      URL.revokeObjectURL(a.href);
    } else {
      const res = await request.get("/study/export?format=json");
      const blob = new Blob([JSON.stringify(res.data || [], null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "deep-time-export.json";
      a.click();
      URL.revokeObjectURL(a.href);
    }
  } catch { errorMessage.value = "导出失败"; }
  finally { exporting.value = false; }
};

const logout = () => {
  clearAuth();
  router.replace("/login");
};

const switchTab = (tab) => {
  activeTab.value = tab;
  if (tab === "stats") loadStats();
};

const getSubjectColor = (name) => subjectColors.value[name] || null;

onMounted(() => { loadHistory(); loadSubjects(); });
</script>

<template>
  <main
    class="relative min-h-screen overflow-hidden bg-[#02040a] px-5 py-6 text-slate-100"
    :style="pageStyle"
    @mousemove="updateMouse"
  >
    <AmbientOverlay :mouse-follow="true" />

    <!-- Header -->
    <header class="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
      <div class="flex items-center gap-3">
        <RouterLink
          class="rounded-[8px] border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
          to="/workspace"
        >
          ← 返回禅室
        </RouterLink>
        <button
          class="rounded-[8px] border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
          type="button"
          @click="showAchievements = true"
        >
          🏆 成就
        </button>
        <button
          class="rounded-[8px] border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
          type="button"
          @click="logout"
        >
          退出
        </button>
      </div>
    </header>

    <!-- Tab bar -->
    <div class="relative z-10 mx-auto mt-10 flex w-full max-w-5xl items-center gap-6 border-b border-white/10 pb-2">
      <button
        class="text-sm font-bold tracking-wider transition"
        :class="activeTab === 'timeline' ? 'text-blue-200' : 'text-slate-500 hover:text-slate-300'"
        type="button"
        @click="switchTab('timeline')"
      >
        碑林
      </button>
      <button
        class="text-sm font-bold tracking-wider transition"
        :class="activeTab === 'stats' ? 'text-blue-200' : 'text-slate-500 hover:text-slate-300'"
        type="button"
        @click="switchTab('stats')"
      >
        洞见
      </button>
    </div>

    <!-- Tab: Timeline -->
    <section v-if="activeTab === 'timeline'" class="relative z-10 mx-auto w-full max-w-5xl py-12 md:py-16">
      <div class="mb-8 flex items-end justify-between">
        <div>
          <p class="mb-4 text-xs tracking-[0.21em] text-blue-200/50">碑林</p>
          <h1 class="text-5xl font-black tracking-normal text-white md:text-7xl">时间碑林</h1>
        </div>
        <div class="flex gap-2">
          <button class="rounded-[6px] border border-white/10 bg-white/[0.02] px-3 py-1.5 text-[10px] text-slate-400 hover:text-white transition disabled:opacity-40" type="button" :disabled="exporting" @click="exportData('csv')">导出 CSV</button>
          <button class="rounded-[6px] border border-white/10 bg-white/[0.02] px-3 py-1.5 text-[10px] text-slate-400 hover:text-white transition disabled:opacity-40" type="button" :disabled="exporting" @click="exportData('json')">导出 JSON</button>
        </div>
      </div>

      <p v-if="loading" class="text-slate-400">正在从暗处读取记录...</p>
      <div v-else-if="errorMessage" class="space-y-4">
        <p class="text-amber-200/85">{{ errorMessage }}</p>
        <button
          class="rounded-[8px] border border-white/10 bg-white/[0.035] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
          type="button"
          @click="loadHistory"
        >
          重新连接
        </button>
      </div>
      <div
        v-else-if="records.length === 0"
        class="rounded-[8px] border border-white/10 bg-white/[0.025] p-10 text-center text-slate-500 backdrop-blur-xl"
      >
        <p class="text-lg mb-2">这里还没有碑文</p>
        <p class="text-sm">先回禅室点亮第一段时间。</p>
      </div>

      <ol v-else class="relative space-y-8 border-l border-white/10 pl-7 md:pl-10">
        <li
          v-for="record in records"
          :key="record.id"
          class="group relative"
        >
          <div class="absolute -left-[35px] top-2 h-3 w-3 rounded-full border border-blue-200/60 bg-[#02040a] shadow-[0_0_22px_rgba(59,130,246,0.42)] md:-left-[47px]"></div>

          <article class="rounded-[8px] border border-white/10 bg-white/[0.025] p-6 backdrop-blur-xl transition duration-300 hover:border-blue-300/30 hover:bg-blue-400/[0.045] hover:shadow-[0_0_60px_rgba(59,130,246,0.09)]">
            <!-- Color stripe -->
            <div
              v-if="getSubjectColor(record.subject_name)"
              class="absolute left-0 top-0 bottom-0 w-1 rounded-l-[7px]"
              :style="{ background: getSubjectColor(record.subject_name) }"
            ></div>
            <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 class="text-2xl font-black tracking-normal text-white">
                  <span v-if="getSubjectColor(record.subject_name)" class="inline-block w-2.5 h-2.5 rounded-full mr-2" :style="{ background: getSubjectColor(record.subject_name) }"></span>
                  {{ record.subject_name }}
                </h2>
                <p class="mt-1 text-sm text-slate-500">{{ record.created_at }} · {{ record.duration }} 分钟</p>
                <p v-if="record.intention" class="mt-1 text-xs italic text-slate-600">「{{ record.intention }}」</p>
              </div>
              <button
                class="rounded-[8px] border border-white/10 bg-white/[0.035] px-4 py-2 text-sm text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
                type="button"
                @click="copyRecord(record)"
              >
                {{ copiedId === record.id ? "已复制" : "复制" }}
              </button>
            </div>
            <p class="text-lg leading-loose text-slate-200 md:text-xl">
              {{ record.zen_text }}
            </p>
          </article>
        </li>
      </ol>
    </section>

    <!-- Tab: Stats -->
    <section v-else class="relative z-10 mx-auto w-full max-w-5xl py-12 md:py-16">
      <StatsOverview
        :weekly="statsWeekly"
        :subjects="statsSubjects"
        :total-minutes="statsTotal"
        :daily-goal="statsGoal"
        :week-start="prefs?.weekStart || 1"
        :subject-colors="subjectColors"
      />
    </section>

    <!-- Achievement Panel -->
    <AchievementPanel :show="showAchievements" @close="showAchievements = false" />
  </main>
</template>
