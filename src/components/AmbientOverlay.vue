<script setup>
defineProps({
  /** Whether the overlay follows mouse position (via CSS vars --mouse-x / --mouse-y) */
  mouseFollow: {
    type: Boolean,
    default: false
  },
  /** Extra overlay layers: "horizon-line" renders the horizontal accent line */
  layers: {
    type: Array,
    default: () => []
  }
});
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-0">
    <!-- Primary radial glow -->
    <div
      v-if="mouseFollow"
      class="absolute inset-0 bg-[radial-gradient(circle_at_var(--mouse-x)_var(--mouse-y),rgba(99,102,241,0.13)_0%,transparent_58%)]"
    ></div>
    <div
      v-else
      class="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(59,130,246,0.18),transparent_36%),radial-gradient(circle_at_50%_78%,rgba(99,102,241,0.12),transparent_38%)]"
    ></div>

    <!-- Bottom fade -->
    <div class="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(2,4,10,0.04),rgba(2,4,10,0.58))]"></div>

    <!-- Horizon accent line -->
    <div
      v-if="layers.includes('horizon-line')"
      class="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-blue-300/25 to-transparent"
    ></div>
  </div>
</template>
