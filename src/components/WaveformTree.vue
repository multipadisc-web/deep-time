<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";

const canvasRef = ref(null);
let animationFrameId = 0;
let width = 0;
let height = 0;
let ctx = null;
let resizeTimer = null;

/** HSL → rgba helper (matches FluidBackground palette) */
const hslToRgba = (h, s, l, a) => {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a2 = s * Math.min(l, 1 - l);
  const f = n => l - a2 * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `rgba(${Math.round(f(0) * 255)}, ${Math.round(f(8) * 255)}, ${Math.round(f(4) * 255)}, ${a})`;
};

const branches = [];

/**
 * Recursively build the tree skeleton.
 * Each branch stores its start/end points, depth, and a stable random seed for
 * bar-phase offsets so different branches pulse at different rhythms.
 */
const growBranch = (x, y, angle, length, depth, maxDepth, seed) => {
  if (depth > maxDepth || length < 18) return;

  const sway = Math.sin(seed * 0.73 + depth) * 0.06;
  const endX = x + Math.cos(angle + sway) * length;
  const endY = y - Math.sin(angle + sway) * length;

  branches.push({
    x1: x, y1: y,
    x2: endX, y2: endY,
    depth,
    seed: seed * 7 + depth * 31,
    thickness: Math.max(1.2, 5 - depth * 0.9)
  });

  // Number of child branches: trunk→3, primary→2, rest→2 or 1
  const childCount = depth === 0 ? 3 : (depth < maxDepth - 1 ? 2 : (Math.random() > 0.35 ? 2 : 1));
  const spreadBase = depth === 0 ? 0.38 : 0.32;

  for (let i = 0; i < childCount; i++) {
    const spread = (i - (childCount - 1) / 2) * spreadBase;
    const newAngle = angle + spread + (Math.random() - 0.5) * 0.14;
    const shrink = 0.62 + Math.random() * 0.18;
    growBranch(endX, endY, newAngle, length * shrink, depth + 1, maxDepth, seed + i + 1);
  }
};

/** Build the full tree fresh — called on resize so the tree scales with viewport */
const buildTree = () => {
  branches.length = 0;
  // Trunk starts near bottom-center, just above the card area
  const rootX = width * 0.5;
  const rootY = height * 0.82;
  const trunkLength = Math.min(height * 0.26, 220);
  growBranch(rootX, rootY, Math.PI / 2, trunkLength, 0, 5, 42);
};

const draw = (time = 0) => {
  if (!ctx) return;

  const t = time * 0.001; // seconds
  ctx.clearRect(0, 0, width, height);

  // ── Per-branch audio bars ──────────────────────────────────
  for (const b of branches) {
    const dx = b.x2 - b.x1;
    const dy = b.y2 - b.y1;
    const segLen = Math.sqrt(dx * dx + dy * dy);
    if (segLen < 1) continue;

    // Unit vectors along and perpendicular to the branch
    const ux = dx / segLen;
    const uy = dy / segLen;
    const px = -uy; // perpendicular X
    const py = ux;  // perpendicular Y

    // How many bars along this segment — denser on thinner branches
    const barCount = Math.max(4, Math.floor(segLen / 8));
    const barSpacing = segLen / barCount;

    // Depth-based hue shift: trunk=217 (blue), tips=260 (indigo/violet)
    const hue = 217 + b.depth * 10;

    for (let i = 0; i < barCount; i++) {
      // Position along the branch
      const along = (i + 0.5) * barSpacing;
      const cx = b.x1 + ux * along;
      const cy = b.y1 + uy * along;

      // Each bar has its own phase so the waveform ripples
      const phase = b.seed + i * 0.62;
      const wave = Math.sin(t * 2.4 + phase) * 0.5 + 0.5; // 0…1

      // Bar half-length — deeper branches have shorter bars
      const maxHalf = (16 - b.depth * 2.6) * (0.55 + wave * 0.45);
      const halfLen = Math.max(2, maxHalf);

      // Bar thickness
      const barW = Math.max(0.8, b.thickness * 0.5);

      // ── Draw the twin bars (one on each side of the branch) ──
      for (const side of [-1, 1]) {
        const barStartX = cx + px * side * 2;
        const barStartY = cy + py * side * 2;
        const barEndX = barStartX + px * side * halfLen;
        const barEndY = barStartY + py * side * halfLen;

        // Glow (wider, more transparent)
        const glowAlpha = 0.09 + wave * 0.08;
        const glow = ctx.createLinearGradient(barStartX, barStartY, barEndX, barEndY);
        glow.addColorStop(0, hslToRgba(hue, 70, 60, glowAlpha * 1.4));
        glow.addColorStop(1, hslToRgba(hue + 15, 60, 68, 0));

        ctx.strokeStyle = glow;
        ctx.lineWidth = barW * 3.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(barStartX, barStartY);
        ctx.lineTo(barEndX, barEndY);
        ctx.stroke();

        // Core bar (thinner, more opaque)
        const coreAlpha = 0.25 + wave * 0.28;
        ctx.strokeStyle = hslToRgba(hue + 10, 55, 62 + wave * 10, coreAlpha);
        ctx.lineWidth = barW;
        ctx.beginPath();
        ctx.moveTo(barStartX, barStartY);
        ctx.lineTo(barEndX, barEndY);
        ctx.stroke();

        // Bright tip dot
        const dotAlpha = 0.32 + wave * 0.34;
        ctx.fillStyle = hslToRgba(hue + 20, 50, 72, dotAlpha);
        ctx.beginPath();
        ctx.arc(barEndX, barEndY, barW * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ── Draw the branch skeleton (subtle) ──
    ctx.strokeStyle = hslToRgba(217 + b.depth * 8, 40, 45, 0.13);
    ctx.lineWidth = b.thickness * 0.7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
  }

  // ── Central trunk glow ──
  if (branches.length > 0) {
    const root = branches[0];
    const trunkGlow = ctx.createRadialGradient(root.x1, root.y1, 0, root.x1, root.y1, 180);
    trunkGlow.addColorStop(0, hslToRgba(217, 70, 55, 0.09));
    trunkGlow.addColorStop(1, "rgba(2, 4, 10, 0)");
    ctx.fillStyle = trunkGlow;
    ctx.fillRect(root.x1 - 180, root.y1 - 180, 360, 360);
  }

  animationFrameId = window.requestAnimationFrame(draw);
};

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
  ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  buildTree();
};

const debouncedResize = () => {
  if (resizeTimer) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(resize, 180);
};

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
    class="pointer-events-none fixed inset-0 z-[1]"
    aria-hidden="true"
  />
</template>
