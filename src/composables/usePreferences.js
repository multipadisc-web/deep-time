import { ref, watch } from "vue";
import request from "../utils/request";

const CACHE_KEY = "deep_time_prefs";

const DEFAULTS = {
  theme: "deep-time",
  font: "mono",
  particles: { density: 0.5, speed: 0.5, glowIntensity: 0.5, hue: 217 },
  weekStart: 1,
  zenStyle: "zen",
  zenTemplate: "",
  pomodoro: { focusMinutes: 25, breakMinutes: 5, longBreakMinutes: 15, cyclesBeforeLongBreak: 4 },
  breakReminder: 0
};

const THEMES = [
  { id: "deep-time", label: "深时",    gradient: "from-blue-900/40 via-indigo-950/60 to-[#02040a]", accent: "#60a5fa", hue: 217 },
  { id: "bamboo",    label: "竹影",    gradient: "from-emerald-900/30 via-green-950/50 to-[#020a04]", accent: "#34d399", hue: 160 },
  { id: "tide",      label: "潮汐",    gradient: "from-cyan-900/30 via-teal-950/50 to-[#020a0a]",  accent: "#22d3ee", hue: 190 },
  { id: "starfield", label: "星野",    gradient: "from-violet-900/40 via-purple-950/60 to-[#04020a]", accent: "#a78bfa", hue: 260 },
  { id: "ember",     label: "烬火",    gradient: "from-orange-900/25 via-amber-950/45 to-[#0a0602]", accent: "#fb923c", hue: 30 }
];

const FONTS = [
  { id: "mono",  label: "等宽",     css: "'JetBrains Mono', 'Fira Code', monospace" },
  { id: "serif", label: "衬线",     css: "'Noto Serif SC', 'Source Han Serif SC', Georgia, serif" },
  { id: "thin",  label: "极细",     css: "'Inter', 'PingFang SC', system-ui, sans-serif" }
];

const ZEN_STYLES = [
  { id: "zen",     label: "禅意哲思", desc: "王家卫式的意识流" },
  { id: "inspire", label: "励志热血", desc: "如电影台词般有力" },
  { id: "heal",    label: "温柔治愈", desc: "深夜电台般的陪伴" },
  { id: "minimal", label: "极简白描", desc: "不加修饰的纯粹记录" },
  { id: "humor",   label: "幽默调侃", desc: "毒舌但善意的吐槽" }
];

// Singleton pattern — shared across components
const prefs = ref(null); // null = not loaded yet
const loaded = ref(false);
const saving = ref(false);
let saveTimer = null;

const load = async () => {
  if (loaded.value) return;
  try {
    const res = await request.get("/settings/preferences");
    prefs.value = { ...DEFAULTS, ...res.data };
  } catch {
    // Fallback: localStorage or defaults
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      prefs.value = cached ? { ...DEFAULTS, ...JSON.parse(cached) } : { ...DEFAULTS };
    } catch {
      prefs.value = { ...DEFAULTS };
    }
  }
  loaded.value = true;
};

const save = async () => {
  if (!prefs.value) return;
  // Debounce writes
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    saving.value = true;
    try {
      await request.put("/settings/preferences", prefs.value);
      localStorage.setItem(CACHE_KEY, JSON.stringify(prefs.value));
    } catch {
      // Silent fail — next load will retry
    } finally {
      saving.value = false;
    }
  }, 600);
};

// Apply CSS variables to document root
const applyTheme = (themeId) => {
  const theme = THEMES.find(t => t.id === themeId) || THEMES[0];
  const root = document.documentElement;
  root.style.setProperty("--theme-accent", theme.accent);
  root.style.setProperty("--theme-hue", theme.hue);
  root.style.setProperty("--theme-gradient-from", theme.gradient.split(" ")[0].replace("from-", "#"));
  root.dataset.theme = themeId;
};

const applyFont = (fontId) => {
  const font = FONTS.find(f => f.id === fontId) || FONTS[0];
  document.documentElement.style.setProperty("--timer-font", font.css);
};

// Apply all visual preferences
const applyVisual = () => {
  if (!prefs.value) return;
  applyTheme(prefs.value.theme);
  applyFont(prefs.value.font);
};

// Auto-save on changes
watch(prefs, () => { if (loaded.value) save(); }, { deep: true });
watch(() => prefs.value?.theme, (v) => { if (v) applyTheme(v); });
watch(() => prefs.value?.font, (v) => { if (v) applyFont(v); });

export default function usePreferences() {
  // Initialize on first call
  if (!loaded.value) load().then(applyVisual);

  return {
    prefs,
    loaded,
    saving,
    load,
    save,
    applyTheme,
    applyFont,
    applyVisual,
    THEMES,
    FONTS,
    ZEN_STYLES,
    DEFAULTS
  };
}
