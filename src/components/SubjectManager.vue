<script setup>
import { onMounted, ref } from "vue";
import request from "../utils/request";

const props = defineProps({
  show: { type: Boolean, default: false },
  selectedSubject: { type: String, default: "" }
});
const emit = defineEmits(["close", "select"]);

const subjects = ref([]);
const loading = ref(false);
const newName = ref("");
const newEmoji = ref("📚");
const newColor = ref("#60a5fa");
const editingId = ref(null);
const editName = ref("");
const editEmoji = ref("");
const editColor = ref("");

const EMOJI_OPTIONS = ["📐", "📖", "💻", "📝", "🔬", "🎨", "🎵", "🌐", "📊", "🧪", "📚", "💡", "🗂️", "✍️", "🎯", "⚡"];

const COLORS = ["#60a5fa", "#34d399", "#a78bfa", "#fb923c", "#f472b6", "#22d3ee", "#fbbf24", "#94a3b8"];

const load = async () => {
  loading.value = true;
  try {
    const res = await request.get("/settings/subjects");
    subjects.value = res.data || [];
  } catch { subjects.value = []; }
  finally { loading.value = false; }
};

const add = async () => {
  const name = newName.value.trim();
  if (!name) return;
  try {
    const res = await request.post("/settings/subjects", { name, emoji: newEmoji.value, color: newColor.value });
    subjects.value.push(res.data);
    newName.value = "";
    newEmoji.value = "📚";
    newColor.value = "#60a5fa";
  } catch { /* duplicate or error */ }
};

const remove = async (id) => {
  try {
    await request.delete(`/settings/subjects/${id}`);
    subjects.value = subjects.value.filter(s => s.id !== id);
  } catch { /* ignore */ }
};

const startEdit = (s) => {
  editingId.value = s.id;
  editName.value = s.name;
  editEmoji.value = s.emoji;
  editColor.value = s.color;
};

const saveEdit = async (s) => {
  try {
    await request.put(`/settings/subjects/${s.id}`, { name: editName.value, emoji: editEmoji.value, color: editColor.value });
    s.name = editName.value;
    s.emoji = editEmoji.value;
    s.color = editColor.value;
    editingId.value = null;
  } catch { /* ignore */ }
};

const select = (s) => {
  emit("select", s.name);
};

const onKeyEnter = (e, fn) => {
  if (e.key === "Enter") fn();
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
      <div class="relative w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-[8px] border border-white/10 bg-[#060b16] p-6 shadow-[0_0_48px_rgba(59,130,246,0.12)]">
        <div class="flex items-center justify-between mb-6">
          <p class="text-sm font-bold text-slate-200">管理科目</p>
          <button class="text-slate-500 hover:text-white text-lg leading-none" type="button" @click="emit('close')">&times;</button>
        </div>

        <!-- Add new -->
        <div class="flex gap-2 mb-5">
          <input v-model="newName" type="text" placeholder="新科目名称"
            class="flex-1 rounded-[6px] border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-white outline-none focus:border-blue-300/50 placeholder:text-slate-600"
            @keydown.enter="add" />
          <select v-model="newEmoji" class="w-12 rounded-[6px] border border-white/10 bg-white/[0.05] text-sm outline-none focus:border-blue-300/50">
            <option v-for="e in EMOJI_OPTIONS" :key="e" :value="e" class="bg-[#060b16]">{{ e }}</option>
          </select>
          <button type="button" class="rounded-[6px] border border-blue-300/30 bg-blue-400/10 px-4 py-2 text-xs text-blue-200 hover:bg-blue-400/20" @click="add">添加</button>
        </div>

        <!-- Subject list -->
        <div v-if="loading" class="text-xs text-slate-500">加载中...</div>
        <div v-else-if="subjects.length === 0" class="text-xs text-slate-500">还没有自定义科目</div>
        <div v-else class="space-y-2">
          <div v-for="s in subjects" :key="s.id"
            class="flex items-center gap-2 rounded-[6px] border border-white/5 bg-white/[0.015] p-2">
            <!-- edit mode -->
            <template v-if="editingId === s.id">
              <select v-model="editEmoji" class="w-10 rounded-[4px] border border-white/10 bg-white/[0.05] text-sm outline-none">
                <option v-for="e in EMOJI_OPTIONS" :key="e" :value="e" class="bg-[#060b16]">{{ e }}</option>
              </select>
              <input v-model="editName" type="text"
                class="flex-1 rounded-[4px] border border-white/10 bg-white/[0.05] px-2 py-1 text-sm text-white outline-none focus:border-blue-300/50"
                @keydown.enter="saveEdit(s)" />
              <div class="flex gap-1">
                <button v-for="c in COLORS" :key="c" type="button"
                  class="h-4 w-4 rounded-full border"
                  :class="editColor === c ? 'border-white/60' : 'border-transparent'"
                  :style="{ background: c }" @click="editColor = c"></button>
              </div>
              <button type="button" class="rounded-[4px] px-2 py-1 text-[10px] text-green-400 hover:bg-white/5" @click="saveEdit(s)">保存</button>
            </template>
            <!-- display mode -->
            <template v-else>
              <span class="text-base">{{ s.emoji }}</span>
              <span class="flex-1 text-sm text-slate-300">{{ s.name }}</span>
              <span class="h-3 w-3 rounded-full" :style="{ background: s.color }"></span>
              <button type="button" class="rounded-[4px] px-2 py-1 text-[10px] text-slate-500 hover:text-blue-300" @click="startEdit(s)">编辑</button>
              <button type="button" class="rounded-[4px] px-2 py-1 text-[10px] text-slate-500 hover:text-red-400" @click="remove(s.id)">删除</button>
            </template>
          </div>
        </div>

        <button class="mt-6 w-full rounded-[6px] border border-white/10 px-4 py-2 text-xs text-slate-400 hover:text-white" type="button" @click="emit('close')">关闭</button>
      </div>
    </div>
  </Transition>
</template>
