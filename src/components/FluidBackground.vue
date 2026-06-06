<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";

const canvasRef = ref(null);
let animationFrameId = 0;
let particles = [];
let width = 0;
let height = 0;
let context;
let resizeTimer = null;

const createParticle = () => ({
  x: Math.random() * width,
  y: Math.random() * height,
  radius: 1.6 + Math.random() * 3.2,
  phase: Math.random() * Math.PI * 2,
  drift: 0.12 + Math.random() * 0.32
});

const resize = () => {
  const canvas = canvasRef.value;

  if (!canvas) {
    return;
  }

  const ratio = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);

  const targetCount = Math.max(100, Math.min(150, Math.floor((width * height) / 12000)));
  particles = Array.from({ length: targetCount }, createParticle);
};

const draw = (time = 0) => {
  if (!context) {
    return;
  }

  context.clearRect(0, 0, width, height);
  context.globalCompositeOperation = "source-over";

  const ambient = context.createRadialGradient(width * 0.5, height * 0.35, 0, width * 0.5, height * 0.35, Math.max(width, height) * 0.75);
  ambient.addColorStop(0, "rgba(59, 130, 246, 0.12)");
  ambient.addColorStop(0.38, "rgba(99, 102, 241, 0.07)");
  ambient.addColorStop(1, "rgba(2, 4, 10, 0)");
  context.fillStyle = ambient;
  context.fillRect(0, 0, width, height);

  context.globalCompositeOperation = "lighter";

  const seconds = time * 0.00022;

  particles.forEach((particle) => {
    const waveA = Math.sin(seconds + particle.phase + particle.y * 0.003);
    const waveB = Math.cos(seconds * 0.78 + particle.phase + particle.x * 0.002);
    const flowX = waveA * particle.drift + Math.sin(particle.y * 0.006 + seconds) * 0.18;
    const flowY = waveB * particle.drift + Math.cos(particle.x * 0.005 + seconds) * 0.14;

    particle.x += flowX;
    particle.y += flowY;

    if (particle.x < -20) particle.x = width + 20;
    if (particle.x > width + 20) particle.x = -20;
    if (particle.y < -20) particle.y = height + 20;
    if (particle.y > height + 20) particle.y = -20;

    const glow = context.createRadialGradient(
      particle.x,
      particle.y,
      0,
      particle.x,
      particle.y,
      particle.radius * 9
    );

    glow.addColorStop(0, "rgba(96, 165, 250, 0.35)");
    glow.addColorStop(0.42, "rgba(59, 130, 246, 0.16)");
    glow.addColorStop(1, "rgba(59, 130, 246, 0)");

    context.fillStyle = glow;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.radius * 9, 0, Math.PI * 2);
    context.fill();
  });

  animationFrameId = window.requestAnimationFrame(draw);
};

const debouncedResize = () => {
  if (resizeTimer) {
    window.clearTimeout(resizeTimer);
  }
  resizeTimer = window.setTimeout(resize, 150);
};

onMounted(() => {
  resize();
  window.addEventListener("resize", debouncedResize);
  animationFrameId = window.requestAnimationFrame(draw);
});

onBeforeUnmount(() => {
  window.cancelAnimationFrame(animationFrameId);
  if (resizeTimer) {
    window.clearTimeout(resizeTimer);
  }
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
