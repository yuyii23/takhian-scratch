<script setup lang="ts">
import { cleanDigits, PICK_MAX_DIGITS } from "~/utils/picks";

const props = defineProps<{
  canRestart: boolean;
  hint: string;
}>();
const emit = defineEmits<{ shoot: []; restart: []; bet: []; open: [] }>();

const { picks, load, shoot, remove } = usePicks();
const { embedded, lotteries, bet } = useEmbed();
const digits = ref("");
const reverse = ref(false);

onMounted(load);

function onInput(e: Event) {
  const el = e.target as HTMLInputElement;
  digits.value = cleanDigits(el.value);
  if (el.value !== digits.value) el.value = digits.value;
}

function onShoot() {
  if (!digits.value) return;
  shoot(digits.value, reverse.value);
  digits.value = "";
  emit("shoot");
}

function onBet() {
  // เว็บแม่ส่งหวยที่เปิดรับมาแล้ว ให้เลือกหวยและใส่ราคาในเกมต่อเลย
  if (lotteries.value.length) {
    emit("bet");
    emit("open");
  } else if (bet(picks.value)) emit("bet");
}
</script>

<template>
  <section class="bar" aria-label="กรอกเลขและยิงเลข">
    <div class="bar__top">
      <ul
        v-if="picks.length"
        class="picks"
        aria-label="เลขที่ยิงแล้ว แตะเพื่อลบ"
      >
        <li v-for="n in picks" :key="n">
          <button
            type="button"
            class="pick"
            :aria-label="`ลบเลข ${n}`"
            @click="remove(n)"
          >
            {{ n }}
          </button>
        </li>
      </ul>
      <p v-else class="bar__hint">{{ props.hint }}</p>
    </div>

    <button
      v-if="embedded"
      type="button"
      class="btn btn--gold bar__bet"
      :disabled="!picks.length"
      @click="onBet"
    >
      {{ picks.length ? `แทง ${picks.length} เลข` : "แทง" }}
    </button>

    <form class="bar__row" @submit.prevent="onShoot">
      <input
        :value="digits"
        class="bar__input"
        type="text"
        inputmode="numeric"
        pattern="[0-9]*"
        autocomplete="off"
        enterkeyhint="done"
        :maxlength="PICK_MAX_DIGITS"
        placeholder="กรอกเลข"
        :aria-label="`กรอกตัวเลข 1 ถึง ${PICK_MAX_DIGITS} หลัก`"
        @input="onInput"
      />
      <button
        type="button"
        class="btn btn--ghost bar__btn"
        :class="{ 'is-on': reverse }"
        :aria-pressed="reverse"
        @click="reverse = !reverse"
      >
        กลับเลข
      </button>
      <button type="submit" class="btn btn--gold bar__btn" :disabled="!digits">
        ยิง
      </button>
      <button
        type="button"
        class="btn btn--ghost bar__btn"
        :disabled="!props.canRestart"
        @click="emit('restart')"
      >
        เริ่มใหม่
      </button>
    </form>
  </section>
</template>

<style scoped>
.bar {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 8px;
  padding: 8px 12px calc(env(safe-area-inset-bottom) + 12px);
  background: rgb(0 0 0 / 0.5);
  font-size: var(--bar-fs, 1rem);
  border-radius: 16px;
}
.bar__top {
  height: 28px;
  display: flex;
  align-items: center;
  min-width: 0;
}
.bar__bet {
  width: 100%;
  min-height: 0;
  height: calc(var(--btn-h, 48px) * 0.82);
  padding: 0 12px;
  font-size: 1.05em;
}
.bar__bet:disabled {
  cursor: not-allowed;
  box-shadow: none;
  background: linear-gradient(180deg, #8f7d55, #6b5630);
  border-color: rgb(243 213 138 / 0.35);
  color: rgb(35 21 9 / 0.7);
}
.bar__hint {
  margin: 0 auto;
  max-width: 100%;
  height: 28px;
  padding: 0 14px;
  border-radius: 99px;
  background: rgb(20 13 8 / 0.78);
  line-height: 28px;
  font-size: 0.9em;
  text-align: center;
  color: var(--beige);
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.picks {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  width: 100%;
}
.picks::-webkit-scrollbar {
  display: none;
}
.pick {
  height: 28px;
  min-width: 40px;
  padding: 0 10px;
  border-radius: 99px;
  border: 1px solid var(--gold-dim);
  background: rgb(20 13 8 / 0.85);
  color: var(--gold);
  font-size: 0.95em;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.06em;
  cursor: pointer;
}

.bar__row {
  display: flex;
  gap: clamp(4px, 1.6vw, 8px);
}
.bar__input {
  flex: 1;
  min-width: 0;
  height: var(--btn-h, 48px);
  padding: 0 8px;
  border-radius: 14px;
  border: 1px solid var(--gold-dim);
  background: rgb(20 13 8 / 0.88);
  color: var(--beige);
  font: 700 max(16px, 1.1em) var(--font-body);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.12em;
  text-align: center;
}
.bar__input::placeholder {
  color: var(--beige-dim);
  font-size: 0.8em;
  font-weight: 500;
  letter-spacing: 0;
}
.bar__input:focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 2px;
}
.bar__btn {
  flex: none;
  min-height: 0;
  height: var(--btn-h, 48px);
  padding: 0 calc(var(--btn-h, 48px) * 0.26);
  font-size: 1em;
  white-space: nowrap;
}
.bar__btn.btn--ghost {
  background: rgb(20 13 8 / 0.88);
}
.bar__btn.is-on {
  border-color: #f3d58a;
  background: linear-gradient(180deg, #f0d48c, #c79a45);
  color: #231509;
}
.bar__btn:disabled {
  cursor: not-allowed;
  box-shadow: none;
}
.bar__btn.btn--ghost:disabled {
  color: rgb(239 226 200 / 0.45);
  border-color: rgb(201 162 90 / 0.25);
}
.bar__btn.btn--gold:disabled {
  background: linear-gradient(180deg, #8f7d55, #6b5630);
  border-color: #9c8a60;
  color: rgb(35 21 9 / 0.7);
}
.bar__btn:disabled:active {
  transform: none;
}
</style>
