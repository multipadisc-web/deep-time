<script setup>
import { ref, watch, nextTick } from "vue";

const props = defineProps({
  show: { type: Boolean, default: false },
  subject: { type: String, default: "" },
  duration: { type: Number, default: 0 },
  zenText: { type: String, default: "" },
  intention: { type: String, default: "" }
});
const emit = defineEmits(["close"]);

const canvasRef = ref(null);
const imageUrl = ref("");

const formatDuration = (mins) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} 小时 ${m > 0 ? m + ' 分钟' : ''}` : `${m} 分钟`;
};

const draw = async () => {
  await nextTick();
  const canvas = canvasRef.value;
  if (!canvas) return;

  const dpr = 2;
  const w = 600;
  const h = 800;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Dark background
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, w, h);

  // Gradient glow
  const g = ctx.createRadialGradient(w / 2, h * 0.35, 0, w / 2, h * 0.35, w * 0.7);
  g.addColorStop(0, "rgba(59, 130, 246, 0.15)");
  g.addColorStop(1, "rgba(2, 4, 10, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Top line accent
  const lineG = ctx.createLinearGradient(0, 0, w, 0);
  lineG.addColorStop(0, "transparent");
  lineG.addColorStop(0.5, "rgba(59, 130, 246, 0.5)");
  lineG.addColorStop(1, "transparent");
  ctx.strokeStyle = lineG;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(60, 80);
  ctx.lineTo(w - 60, 80);
  ctx.stroke();

  // Subject
  ctx.fillStyle = "#3b82f6";
  ctx.font = "bold 20px 'PingFang SC', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(props.subject, w / 2, 160);

  // Duration big
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 64px 'JetBrains Mono', monospace";
  ctx.fillText(formatDuration(props.duration), w / 2, 260);

  // Intention
  if (props.intention) {
    ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
    ctx.font = "16px 'PingFang SC', system-ui, sans-serif";
    ctx.fillText("「" + props.intention + "」", w / 2, 330);
  }

  // Divider
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, 400);
  ctx.lineTo(w - 80, 400);
  ctx.stroke();

  // Zen text (wrap)
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "20px 'PingFang SC', system-ui, sans-serif";
  const words = props.zenText;
  const maxWidth = w - 120;
  let line = "";
  let y = 460;
  const lineHeight = 36;
  for (const ch of words) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      ctx.fillText(line, w / 2, y);
      line = ch;
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, w / 2, y);

  // Date
  const now = new Date();
  ctx.fillStyle = "rgba(148, 163, 184, 0.4)";
  ctx.font = "12px 'PingFang SC', system-ui, sans-serif";
  ctx.fillText(now.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" }), w / 2, h - 100);

  // Brand
  ctx.fillStyle = "rgba(59, 130, 246, 0.35)";
  ctx.font = "12px 'PingFang SC', system-ui, sans-serif";
  ctx.fillText("深时 · Deep Time", w / 2, h - 70);

  imageUrl.value = canvas.toDataURL("image/png");
};

const download = () => {
  const a = document.createElement("a");
  a.href = imageUrl.value;
  a.download = `深时_${props.subject}_${Date.now()}.png`;
  a.click();
};

watch(() => props.show, (v) => { if (v) draw(); });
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
    <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xl px-5" @click.self="emit('close')">
      <div class="relative flex flex-col items-center gap-4">
        <canvas ref="canvasRef" class="hidden" />
        <img v-if="imageUrl" :src="imageUrl" alt="分享卡片" class="max-h-[70vh] rounded-[8px] shadow-[0_0_80px_rgba(59,130,246,0.18)]" />
        <div class="flex gap-3">
          <button class="rounded-[8px] border border-blue-300/30 bg-blue-400/10 px-6 py-3 text-sm text-blue-200 hover:bg-blue-400/20" type="button" @click="download">
            下载图片
          </button>
          <button class="rounded-[8px] border border-white/10 bg-white/[0.04] px-6 py-3 text-sm text-slate-300 hover:text-white" type="button" @click="emit('close')">
            关闭
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
