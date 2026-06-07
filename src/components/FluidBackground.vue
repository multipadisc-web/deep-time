<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = defineProps({
  particleParams: { type: Object, default: () => ({ density: 0.5, speed: 0.5, glowIntensity: 0.5, hue: 217 }) }
});

const canvasRef = ref(null);
let animationFrameId = 0;
let particles = [];
let width = 0;
let height = 0;
let context;
let resizeTimer = null;

const hslToRgba = (h, s, l, a) => {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a2 = s * Math.min(l, 1 - l);
  const f = n => l - a2 * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `rgba(${Math.round(f(0) * 255)}, ${Math.round(f(8) * 255)}, ${Math.round(f(4) * 255)}, ${a})`;
};

const createParticle = () => ({
  x: Math.random() * width,
  y: Math.random() * height,
  radius: 1.2 + Math.random() * 4.0,
  phase: Math.random() * Math.PI * 2,
  drift: 0.08 + Math.random() * 0.40
});

const resize = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;

  const ratio = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  const density = props.particleParams.density || 0.5;
  const baseCount = Math.max(50, Math.min(200, Math.floor((width * height) / 8000)));
  const targetCount = Math.floor(baseCount * (0.5 + density));
  particles = Array.from({ length: targetCount }, createParticle);
};

const draw = (time = 0) => {
  if (!context) return;

  const { hue = 217, glowIntensity = 0.5 } = props.particleParams;

  context.clearRect(0, 0, width, height);
  context.globalCompositeOperation = "source-over";

  const ambient = context.createRadialGradient(width * 0.5, height * 0.35, 0, width * 0.5, height * 0.35, Math.max(width, height) * 0.75);
  ambient.addColorStop(0, hslToRgba(hue, 70, 65, 0.12));
  ambient.addColorStop(0.38, hslToRgba((hue + 20) % 360, 65, 55, 0.07));
  ambient.addColorStop(1, "rgba(2, 4, 10, 0)");
  context.fillStyle = ambient;
  context.fillRect(0, 0, width, height);

  context.globalCompositeOperation = "lighter";

  const speedMul = 0.6 + (props.particleParams.speed || 0.5) * 1.2;
  const seconds = time * 0.00022 * speedMul;

  particles.forEach((particle) => {
    const waveA = Math.sin(seconds + particle.phase + particle.y * 0.003);
    const waveB = Math.cos(seconds * 0.78 + particle.phase + particle.x * 0.002);
    const flowX = waveA * particle.drift * speedMul + Math.sin(particle.y * 0.006 + seconds) * 0.18;
    const flowY = waveB * particle.drift * speedMul + Math.cos(particle.x * 0.005 + seconds) * 0.14;

    particle.x += flowX;
    particle.y += flowY;

    if (particle.x < -20) particle.x = width + 20;
    if (particle.x > width + 20) particle.x = -20;
    if (particle.y < -20) particle.y = height + 20;
    if (particle.y > height + 20) particle.y = -20;

    const glowAlpha1 = 0.2 + glowIntensity * 0.25;
    const glowAlpha2 = 0.08 + glowIntensity * 0.15;

    const glow = context.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, particle.radius * 9);
    glow.addColorStop(0, hslToRgba((hue + 30) % 360, 60, 68, glowAlpha1));
    glow.addColorStop(0.42, hslToRgba(hue, 60, 55, glowAlpha2));
    glow.addColorStop(1, hslToRgba(hue, 60, 55, 0));

    context.fillStyle = glow;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.radius * 9, 0, Math.PI * 2);
    context.fill();
  });

  animationFrameId = window.requestAnimationFrame(draw);
};

const debouncedResize = () => {
  if (resizeTimer) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(resize, 150);
};

// Watch for param changes — rebuild particles on density change
watch(() => props.particleParams.density, () => { if (context) resize(); });
watch(() => props.particleParams.hue, () => {}); // just trigger re-render via draw loop

onMounted(() => {
  resize();
  window.addEventListener("resize", debouncedResize);
  animationFrameId = window.requestAnimationFrame(draw);
});

onBeforeUnmount(() => {
  window.cancelAnimationFrame(animationFrameId);
  if (resizeTimer) window.clearTimeout(resizeTimer);
  window.removeEventListener("resize", debouncedResize);
});
</script>

<template>
  <canvas
    ref="canvasRef"
    class="pointer-events-none fixed inset-0 z-0 bg-[#02040a]"
    aria-hidden="true"
  />
</template>
