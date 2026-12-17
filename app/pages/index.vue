<script setup lang="ts">
const { current, phase, begin, commitStroke, reveal, newRound } = useGame();
const sound = useSound();
const { picks, clear: clearPicks } = usePicks();
const { embedded, start: startEmbed } = useEmbed();
onMounted(startEmbed);

const hint = computed(() =>
  phase.value === "idle"
    ? "ตั้งจิตอธิษฐาน แล้วแตะที่ต้นไม้เพื่อทาแป้ง"
    : phase.value === "scratching"
      ? "ลูบต่อไปจนเห็นเลขครบ"
      : embedded.value
        ? "กรอกเลขที่เห็น กดตกลง แล้วกดแทง"
        : "ได้เลขแล้ว — กดเริ่มใหม่เพื่อขอเลขอีกครั้ง",
);

const hasScratched = ref((current.value?.strokes.length ?? 0) > 0);

function onStageTap() {
  if (phase.value !== "idle") return;
  begin();
  sound.powder();
}

function onStrokeStart() {
  hasScratched.value = true;
}

function onComplete() {
  reveal();
  sound.reveal();
  if (typeof navigator.vibrate === "function") navigator.vibrate([30, 60, 30]);
}

function onRestart() {
  sound.tap();
  clearPicks();
  if (current.value) newRound();
}

watch(
  () => current.value?.id,
  () => {
    hasScratched.value = (current.value?.strokes.length ?? 0) > 0;
  },
);
</script>

<template>
  <div class="app" :class="{ 'is-embedded': embedded }">
    <div class="backdrop" aria-hidden="true">
      <i class="fog fog--far" />
      <i class="fog fog--mid" />
      <i class="fog fog--low" />
    </div>

    <main class="main">
      <div class="stage" :class="`is-${phase}`" @click="onStageTap">
        <div class="sky" aria-hidden="true" />
        <div class="scene">
          <img
            class="scene__img scene__img--tree"
            src="/images/sacred_tree.webp"
            width="1930"
            height="2112"
            alt="ต้นไม้ศักดิ์สิทธิ์ลำต้นสูง ผูกผ้าเจ็ดสีที่โคนต้น"
            draggable="false"
            fetchpriority="high"
          />
          <div class="aura" aria-hidden="true" />

          <div class="trunk-zone">
            <Transition name="powder">
              <ScratchLayer
                v-if="current"
                :key="current.id"
                :seed="current.id"
                :number="current.number"
                :strokes="current.strokes"
                :disabled="phase === 'revealed'"
                @stroke-start="onStrokeStart"
                @stroke-move="sound.scratch()"
                @stroke-end="commitStroke"
                @complete="onComplete"
              />
            </Transition>

            <Transition name="fade">
              <div
                v-if="phase === 'scratching' && !hasScratched"
                class="hint"
                aria-hidden="true"
              >
                <span class="hint__hand">🖐️</span>ใช้มือลูบต้นไม้
              </div>
            </Transition>
          </div>

          <img
            class="scene__img scene__img--offerings"
            src="/images/offerings.webp"
            width="1097"
            height="512"
            alt="โต๊ะเครื่องบูชา ผลไม้ ดอกดาวเรือง ดอกบัว และธูปเทียน"
            draggable="false"
          />
        </div>

        <button
          v-if="phase === 'idle'"
          type="button"
          class="tap-cta"
          @click.stop="onStageTap"
        >
          แตะเพื่อขอเลข
        </button>
      </div>

      <div class="mist" aria-hidden="true">
        <i class="fog fog--front" />
        <i class="fog fog--ground" />
      </div>

      <DustMotes />

      <div class="panel">
        <div v-if="!embedded" class="lite">
          <button
            v-if="phase === 'revealed'"
            type="button"
            class="lite__btn"
            aria-label="เริ่มใหม่"
            title="เริ่มใหม่"
            @click="onRestart"
          >
            <ResetIcon />
          </button>
        </div>
        <NumberBar
          v-else
          :hint="hint"
          :can-restart="phase === 'revealed' || picks.length > 0"
          @shoot="sound.tap()"
          @bet="sound.tap()"
          @restart="onRestart"
        />
      </div>
    </main>
  </div>
</template>

<style scoped>
.app {
  position: fixed;
  inset: 0;
  overflow: hidden;
  container-type: size;
  --frame: 480px;
  --ar: 0.8643;
  --bar-u: min(100vw, var(--frame));
  --btn-h: clamp(44px, calc(var(--bar-u) * 0.125), 56px);
  --bar-fs: clamp(0.875rem, calc(var(--bar-u) * 0.042), 1.125rem);
  --panel-h: calc(env(safe-area-inset-bottom) + 88px);
}
.app.is-embedded {
  --panel-h: calc(env(safe-area-inset-bottom) + var(--btn-h) * 1.82 + 64px);
}
.backdrop,
.mist {
  --bg-ar: 0.56;
  --bg-floor: 0.74;
  --w: max(
    min(100cqw, var(--frame)),
    calc((100cqh - var(--panel-h)) * var(--ar))
  );
  --hy: calc(100cqh - var(--panel-h) - var(--w) * 0.227);
  --bh: max(
    calc(var(--w) / var(--bg-ar)),
    calc(var(--hy) / var(--bg-floor)),
    calc((100cqh - var(--hy)) / (1 - var(--bg-floor)))
  );
  position: absolute;
  height: var(--bh);
  width: calc(var(--bh) * var(--bg-ar));
  top: calc(var(--hy) - var(--bh) * var(--bg-floor));
  left: calc(50% - var(--bh) * var(--bg-ar) / 2);
  pointer-events: none;
  -webkit-mask-image: linear-gradient(
    90deg,
    transparent,
    #000 7%,
    #000 93%,
    transparent
  );
  mask-image: linear-gradient(
    90deg,
    transparent,
    #000 7%,
    #000 93%,
    transparent
  );
}
.backdrop {
  background: #2c3a22 url("/images/bg.webp") center / 100% 100% no-repeat;
}
.fog {
  position: absolute;
  left: 0;
  width: 200%;
  background-repeat: repeat-x;
  background-size: 50% 100%;
  pointer-events: none;
  will-change: transform;
  animation: fog-drift linear infinite;
}
.fog--far {
  top: 26%;
  height: 34%;
  background-image:
    radial-gradient(
      ellipse 24% 42% at 24% 50%,
      rgb(240 248 232 / 0.51),
      transparent 72%
    ),
    radial-gradient(
      ellipse 20% 36% at 60% 38%,
      rgb(240 248 232 / 0.45),
      transparent 72%
    ),
    radial-gradient(
      ellipse 16% 30% at 84% 64%,
      rgb(240 248 232 / 0.39),
      transparent 72%
    ),
    radial-gradient(
      ellipse 14% 26% at 42% 74%,
      rgb(240 248 232 / 0.33),
      transparent 72%
    );
  animation-duration: 120s;
}
.fog--mid {
  top: 44%;
  height: 32%;
  background-image:
    radial-gradient(
      ellipse 23% 40% at 18% 56%,
      rgb(246 250 240 / 0.54),
      transparent 72%
    ),
    radial-gradient(
      ellipse 26% 46% at 52% 44%,
      rgb(246 250 240 / 0.57),
      transparent 72%
    ),
    radial-gradient(
      ellipse 18% 34% at 82% 60%,
      rgb(246 250 240 / 0.48),
      transparent 72%
    ),
    radial-gradient(
      ellipse 15% 28% at 36% 30%,
      rgb(246 250 240 / 0.36),
      transparent 72%
    );
  animation-duration: 80s;
  animation-direction: reverse;
}
.fog--low {
  top: 62%;
  height: 22%;
  background-image:
    radial-gradient(
      ellipse 26% 46% at 28% 50%,
      rgb(255 255 250 / 0.57),
      transparent 72%
    ),
    radial-gradient(
      ellipse 22% 40% at 68% 56%,
      rgb(255 255 250 / 0.51),
      transparent 72%
    ),
    radial-gradient(
      ellipse 14% 30% at 90% 40%,
      rgb(255 255 250 / 0.36),
      transparent 72%
    );
  animation-duration: 55s;
}
.fog--front {
  top: 40%;
  height: 30%;
  background-image:
    radial-gradient(
      ellipse 22% 40% at 22% 54%,
      rgb(250 252 246 / 0.3),
      transparent 72%
    ),
    radial-gradient(
      ellipse 16% 30% at 66% 40%,
      rgb(250 252 246 / 0.24),
      transparent 72%
    );
  animation-duration: 95s;
}
.fog--ground {
  top: 62%;
  height: 22%;
  background-image:
    radial-gradient(
      ellipse 25% 44% at 20% 58%,
      rgb(255 255 252 / 0.36),
      transparent 72%
    ),
    radial-gradient(
      ellipse 20% 38% at 58% 46%,
      rgb(255 255 252 / 0.3),
      transparent 72%
    ),
    radial-gradient(
      ellipse 16% 32% at 86% 62%,
      rgb(255 255 252 / 0.27),
      transparent 72%
    );
  animation-duration: 65s;
  animation-direction: reverse;
}
@keyframes fog-drift {
  to {
    transform: translateX(-50%);
  }
}
.main {
  position: relative;
  z-index: 1;
  width: min(100%, var(--frame));
  height: 100%;
  margin: 0 auto;
}
.stage {
  position: absolute;
  inset: 0;
  container-type: size;
  /* นิ้วมักลูบเลยขอบแป้ง หรือลูบต่อหลังเลขออกครบ ต้องไม่กลายเป็นดึงหน้าเพื่อรีเฟรช */
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
  --cx: 0.5;
  --cy: 0.5;
  --w-idle: max(100cqw, calc((100cqh - var(--panel-h)) * var(--ar)));
  --w-zoom: max(100cqw, min(526cqw, 240cqh));
}
.stage.is-idle {
  cursor: pointer;
}

.scene {
  position: absolute;
  --w: var(--w-idle);
  width: var(--w);
  aspect-ratio: 1000 / 1157;
  left: calc((100cqw - var(--w)) / 2);
  top: calc(100cqh - var(--panel-h) - var(--w) / var(--ar));
  transition:
    width 0.7s cubic-bezier(0.4, 0, 0.2, 1),
    left 0.7s cubic-bezier(0.4, 0, 0.2, 1),
    top 0.7s cubic-bezier(0.4, 0, 0.2, 1);
}
.scene__img {
  position: absolute;
  left: 0;
  width: 100%;
  height: auto;
  display: block;
  user-select: none;
  -webkit-user-drag: none;
  pointer-events: none;
}
.scene__img--tree {
  top: 0;
}
.scene__img--offerings {
  left: 15%;
  width: 70%;
  bottom: 0;
}

.trunk-zone {
  position: absolute;
  left: 40%;
  top: 43.4%;
  width: 20%;
  height: 27.9%;
}

.aura {
  position: absolute;
  left: 38%;
  top: 38.8%;
  width: 22%;
  height: 37.7%;
  border-radius: 50%;
  background: radial-gradient(
    closest-side,
    rgb(255 232 160 / 0.6),
    rgb(255 205 100 / 0.25) 55%,
    transparent
  );
  mix-blend-mode: screen;
  opacity: 0;
  transition: opacity 1.2s ease;
  pointer-events: none;
}
.stage.is-revealed .aura {
  opacity: 1;
  animation: aura 3.2s ease-in-out 1.2s infinite alternate;
}
@keyframes aura {
  from {
    opacity: 1;
  }
  to {
    opacity: 0.6;
  }
}

.hint {
  position: absolute;
  left: 50%;
  top: 42%;
  transform: translate(-50%, -50%);
  white-space: nowrap;
  pointer-events: none;
  padding: 6px 12px;
  border-radius: 99px;
  background: rgb(20 13 8 / 0.78);
  border: 1px solid var(--gold-dim);
  color: var(--gold);
  font-weight: 700;
  font-size: 0.95rem;
  box-shadow: 0 4px 16px rgb(0 0 0 / 0.4);
}
.hint__hand {
  display: inline-block;
  margin-right: 6px;
  animation: rub 1.2s ease-in-out infinite;
}
@keyframes rub {
  0%,
  100% {
    transform: translate(-3px, -3px) rotate(-8deg);
  }
  50% {
    transform: translate(3px, 3px) rotate(8deg);
  }
}

.tap-cta {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  --pulse-x: 1.28;
}
.tap-cta,
.lite__btn {
  isolation: isolate;
  padding: 14px 26px;
  white-space: nowrap;
  border-radius: 99px;
  border: 1px solid transparent;
  background: none;
  color: #231509;
  font: 700 1.05rem var(--font-body);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.45);
  cursor: pointer;
}
.tap-cta::before,
.lite__btn::before,
.tap-cta::after,
.lite__btn::after {
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  pointer-events: none;
}
.tap-cta::after,
.lite__btn::after {
  z-index: -1;
  border: 1px solid #f3d58a;
  background: linear-gradient(180deg, #e8c470, #a8772b);
}
.tap-cta::before,
.lite__btn::before {
  z-index: -2;
  background: rgb(232 196 112 / 0.55);
  animation: pulse 2s ease-out infinite;
}
@keyframes pulse {
  to {
    transform: scale(var(--pulse-x), 1.79);
    opacity: 0;
  }
}

.panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: grid;
  justify-items: center;
  gap: 8px;
  pointer-events: none;
}
.lite {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  height: var(--panel-h);
  padding: 8px 12px calc(env(safe-area-inset-bottom) + 24px);
  font-size: var(--bar-fs);
}
.lite__btn {
  position: relative;
  flex: none;
  padding: 15px;
  --pulse-x: 1.79;
}
.panel > * {
  pointer-events: auto;
  width: min(100%, var(--frame));
}

.powder-leave-active {
  transition:
    opacity 0.9s ease,
    filter 0.9s ease;
  pointer-events: none;
}
.powder-leave-to {
  opacity: 0;
  filter: blur(6px);
}
.powder-enter-active {
  transition:
    opacity 0.6s ease,
    clip-path 0.8s ease;
}
.powder-enter-from {
  opacity: 0;
  clip-path: inset(0 0 100% 0);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .fog,
  .tap-cta::before,
  .lite__btn::before,
  .hint__hand,
  .stage.is-revealed .aura {
    animation: none;
  }
  .scene {
    transition: none;
  }
}
</style>
