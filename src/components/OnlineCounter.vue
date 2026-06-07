<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { getToken } from "../utils/auth";

const online = ref(0);
let eventSource = null;

onMounted(() => {
  const token = getToken();
  if (!token) return;
  // SSE via EventSource — pass token as query param
  const baseUrl = "/api";
  const url = `${baseUrl}/api/presence?token=${encodeURIComponent(token)}`;
  // EventSource doesn't support custom headers, so we use a workaround
  // The auth middleware checks query token as fallback
  eventSource = new EventSource(url);
  eventSource.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data);
      online.value = data.online;
    } catch { /* ignore */ }
  };
  eventSource.onerror = () => {
    eventSource?.close();
    eventSource = null;
  };
});

onBeforeUnmount(() => {
  eventSource?.close();
});
</script>

<template>
  <span v-if="online > 0" class="text-[10px] text-slate-600 flex items-center gap-1">
    <span class="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400/70"></span>
    {{ online }} 人在深时
  </span>
</template>
