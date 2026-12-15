<script setup lang="ts">
import { mulberry32 } from '~/utils/rng'

const rnd = mulberry32(7)
const motes = Array.from({ length: 48 }, () => ({
  left: `${rnd() * 100}%`,
  top: `${rnd() * 100}%`,
  size: `${2 + rnd() * 3.5}px`,
  dur: `${9 + rnd() * 10}s`,
  delay: `${-rnd() * 12}s`,
}))
</script>

<template>
  <div class="motes" aria-hidden="true">
    <span
      v-for="(m, i) in motes"
      :key="i"
      :style="{ left: m.left, top: m.top, width: m.size, height: m.size, animationDuration: m.dur, animationDelay: m.delay }"
    />
  </div>
</template>

<style scoped>
.motes { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 0; }
.motes span {
  position: absolute; border-radius: 50%;
  background: #fff3c4;
  box-shadow: 0 0 8px 2px rgb(255 205 90 / 0.95), 0 0 16px 4px rgb(255 190 60 / 0.35);
  opacity: 0;
  animation: float linear infinite;
}
@keyframes float {
  0% { transform: translate(0, 0); opacity: 0; }
  15% { opacity: 0.95; }
  85% { opacity: 0.7; }
  100% { transform: translate(30px, -120px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .motes { display: none; } }
</style>
