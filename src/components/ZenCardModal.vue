<script setup>
import { computed, onBeforeUnmount, ref, watch, nextTick } from "vue";

const props = defineProps({
  show: { type: Boolean, default: false },
  text: { type: String, default: "" },
  intention: { type: String, default: "" },
  subject: { type: String, default: "" },
  duration: { type: Number, default: 0 }
});

const emit = defineEmits(["close", "share"]);

const typedText = ref("");
const closeBtnRef = ref(null);
let timer = null;

const isComplete = computed(() => typedText.value.length >= props.text.length);

const stopTyping = () => {
  if (timer) {
    window.clearInterval(timer);
    timer = null;
  }
};

const startTyping = () => {
  stopTyping();
  typedText.value = "";

  let index = 0;
  timer = window.setInterval(() => {
    typedText.value += props.text[index] || "";
    index += 1;

    if (index >= props.text.length) {
      stopTyping();
    }
  }, 42);
};

const onKeydown = (event) => {
  if (event.key === "Escape") {
    emit("close");
  }
};

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      startTyping();
      document.addEventListener("keydown", onKeydown);
      nextTick(() => {
        closeBtnRef.value?.focus();
      });
    } else {
      stopTyping();
      typedText.value = "";
      document.removeEventListener("keydown", onKeydown);
    }
  }
);

onBeforeUnmount(() => {
  stopTyping();
  document.removeEventListener("keydown", onKeydown);
});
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
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="禅语启示"
      @click.self="emit('close')"
    >
      <div class="relative w-full max-w-xl overflow-hidden rounded-[8px] border border-white/10 bg-white/[0.035] p-8 shadow-[0_0_80px_rgba(59,130,246,0.14)]">
        <div class="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent"></div>
        <!-- Intention -->
        <p v-if="intention" class="mb-3 text-xs text-slate-500 italic">「{{ intention }}」</p>
        <p class="min-h-32 text-xl font-semibold leading-loose text-slate-100 md:text-2xl">
          {{ typedText }}<span v-if="!isComplete" class="ml-1 animate-pulse text-blue-300">|</span>
        </p>
        <div class="mt-8 flex justify-between">
          <button
            class="rounded-[8px] border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-medium text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
            type="button"
            @click="emit('share')"
          >
            生成分享卡
          </button>
          <button
            ref="closeBtnRef"
            class="rounded-[8px] border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-medium text-slate-200 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white"
            type="button"
            aria-label="关闭禅语卡片"
            @click="emit('close')"
          >
            收下此念
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
