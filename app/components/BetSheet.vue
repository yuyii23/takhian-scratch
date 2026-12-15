<script setup lang="ts">
import {
  amountKey,
  buildBets,
  groupByDigits,
  typeLabel,
  type Amounts,
} from "~/utils/host";

const emit = defineEmits<{ close: [] }>();

const { picks, remove } = usePicks();
const { lotteries, pendingId, result, placeBet } = useEmbed();

const selectedKey = ref("");
const amounts = ref<Amounts>({});
const bulk = ref<Amounts>({});

const keyOf = (l: { typeId: number; roundId: number }) =>
  `${l.typeId}:${l.roundId}`;

// หวยปิดรับระหว่างใส่ราคา เว็บแม่จะส่งรายการใหม่ที่ไม่มีหวยนี้แล้วเด้งกลับไปหน้าเลือกเอง
const lottery = computed(() =>
  lotteries.value.find((l) => keyOf(l) === selectedKey.value),
);
const groups = computed(() =>
  lottery.value ? groupByDigits(picks.value, lottery.value) : [],
);
const bets = computed(() =>
  lottery.value ? buildBets(picks.value, lottery.value, amounts.value) : [],
);
const total = computed(() => bets.value.reduce((sum, b) => sum + b.amount, 0));
const waiting = computed(() => pendingId.value !== "");
const done = computed(() => result.value?.status === "done");
const failed = computed(() => result.value?.items.filter((i) => !i.ok) ?? []);
const passed = computed(() => result.value?.items.filter((i) => i.ok) ?? []);

result.value = null;

// เอาเลขที่แทงผ่านครบแล้วออก เหลือไว้เฉพาะเลขที่ยังมีรายการไม่ผ่าน
watch(result, (r) => {
  if (r?.status !== "done") return;
  const bad = new Set(failed.value.map((i) => i.number));
  for (const i of r.items) if (!bad.has(i.number)) remove(i.number);
  amounts.value = {};
  bulk.value = {};
});

function choose(key: string) {
  selectedKey.value = key;
  amounts.value = {};
  bulk.value = {};
  result.value = null;
}

function digitsOnly(e: Event) {
  const el = e.target as HTMLInputElement;
  const clean = cleanDigits(el.value, 7).replace(/^0+/, "");
  if (el.value !== clean) el.value = clean;
  return clean;
}

function onAmount(e: Event, number: string, code: string) {
  amounts.value[amountKey(number, code)] = digitsOnly(e);
}

function onBulk(e: Event, numbers: string[], code: string) {
  const value = digitsOnly(e);
  bulk.value[code] = value;
  for (const n of numbers) amounts.value[amountKey(n, code)] = value;
}

function submit() {
  if (lottery.value) placeBet(lottery.value, bets.value);
}

function back() {
  if (waiting.value) return;
  if (lottery.value && !done.value) choose("");
  else emit("close");
}

const closeLabel = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("th-TH", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Bangkok",
      });
};
const money = (n: number) => n.toLocaleString("th-TH");
</script>

<template>
  <section class="sheet" role="dialog" aria-modal="true" aria-label="แทงหวย">
    <header class="sheet__head">
      <button
        type="button"
        class="icon-btn"
        aria-label="ย้อนกลับ"
        :disabled="waiting"
        @click="back"
      >
        ‹
      </button>
      <h1>
        {{ done ? "ผลการแทง" : lottery ? lottery.nameTh : "เลือกหวย" }}
        <small v-if="lottery?.optionRound && !done"
          >รอบที่ {{ lottery.optionRound }}</small
        >
      </h1>
    </header>

    <div v-if="done" class="sheet__body">
      <p class="note">
        สำเร็จ {{ passed.length }} รายการ
        <template v-if="failed.length">
          · ไม่สำเร็จ {{ failed.length }} รายการ</template
        >
      </p>
      <ul class="lines">
        <li
          v-for="i in [...failed, ...passed]"
          :key="amountKey(i.number, i.code)"
          :class="{ 'is-bad': !i.ok }"
        >
          <b>{{ i.number }}</b>
          <span>{{ typeLabel(i.code) }}</span>
          <span>{{ money(i.amount) }} บาท</span>
          <em>{{ i.ok ? "สำเร็จ" : i.message || "ไม่สำเร็จ" }}</em>
        </li>
      </ul>
    </div>

    <div v-else-if="!lottery" class="sheet__body">
      <p v-if="!lotteries.length" class="note">ตอนนี้ไม่มีหวยที่เปิดรับ</p>
      <button
        v-for="l in lotteries"
        :key="keyOf(l)"
        type="button"
        class="lottery"
        @click="choose(keyOf(l))"
      >
        <b
          >{{ l.nameTh
          }}<template v-if="l.optionRound">
            รอบที่ {{ l.optionRound }}</template
          ></b
        >
        <small>ปิดรับ {{ closeLabel(l.closeTime) }}</small>
      </button>
    </div>

    <div v-else class="sheet__body">
      <p v-if="result?.status === 'error'" class="note is-bad" role="alert">
        {{ result.message }}
      </p>
      <section v-for="g in groups" :key="g.digits" class="group">
        <h2>เลข {{ g.digits }} ตัว</h2>
        <p v-if="!g.codes.length" class="note">
          หวยนี้ไม่รับเลข {{ g.digits }} ตัว: {{ g.numbers.join(", ") }}
        </p>
        <table v-else>
          <thead>
            <tr>
              <th scope="col">เลข</th>
              <th v-for="c in g.codes" :key="c" scope="col">
                {{ typeLabel(c) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="g.numbers.length > 1" class="bulk">
              <th scope="row">ทุกเลข</th>
              <td v-for="c in g.codes" :key="c">
                <input
                  :value="bulk[c]"
                  inputmode="numeric"
                  :disabled="waiting"
                  :aria-label="`ราคา${typeLabel(c)}ทุกเลข ${g.digits} ตัว`"
                  @input="onBulk($event, g.numbers, c)"
                />
              </td>
            </tr>
            <tr v-for="n in g.numbers" :key="n">
              <th scope="row">{{ n }}</th>
              <td v-for="c in g.codes" :key="c">
                <input
                  :value="amounts[amountKey(n, c)]"
                  inputmode="numeric"
                  placeholder="0"
                  :disabled="waiting"
                  :aria-label="`ราคา${typeLabel(c)} เลข ${n}`"
                  @input="onAmount($event, n, c)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>

    <footer v-if="done || lottery" class="sheet__foot">
      <button
        v-if="done"
        type="button"
        class="btn btn--gold"
        @click="emit('close')"
      >
        กลับไปเล่นต่อ
      </button>
      <button
        v-else
        type="button"
        class="btn btn--gold"
        :disabled="!bets.length || waiting"
        @click="submit"
      >
        {{
          waiting
            ? "รอยืนยัน…"
            : bets.length
              ? `แทง ${bets.length} รายการ รวม ${money(total)} บาท`
              : "ใส่ราคาก่อนแทง"
        }}
      </button>
    </footer>
  </section>
</template>

<style scoped>
.sheet {
  position: absolute;
  inset: 0;
  z-index: 5;
  width: min(100%, var(--frame));
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  background: var(--brown-900);
}
.sheet__head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-bottom: 1px solid var(--gold-dim);
}
.sheet__head h1 {
  margin: 0;
  font-size: 1.15rem;
  color: var(--gold);
}
.sheet__head small {
  color: var(--beige-dim);
  font-size: 0.85rem;
}
.sheet__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.sheet__foot {
  padding: 12px 12px calc(env(safe-area-inset-bottom) + 12px);
  border-top: 1px solid var(--gold-dim);
}
.sheet__foot .btn {
  width: 100%;
}
.btn:disabled {
  cursor: not-allowed;
  filter: grayscale(0.6) brightness(0.7);
}
.note {
  margin: 0;
  color: var(--beige-dim);
}
.is-bad,
.is-bad em {
  color: #ffab91;
}
.lottery {
  flex: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 10px 14px;
  border-radius: 14px;
  border: 1px solid var(--gold-dim);
  background: var(--brown-700);
  color: var(--beige);
  text-align: left;
  cursor: pointer;
}
.lottery small {
  flex: none;
  color: var(--beige-dim);
}
.group h2 {
  margin: 0 0 6px;
  font-size: 1rem;
  color: var(--gold);
}
table {
  width: 100%;
  table-layout: fixed;
  border-spacing: 0 6px;
}
th {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
td {
  padding-left: 6px;
}
td input {
  width: 100%;
  height: 44px;
  border-radius: 10px;
  border: 1px solid var(--gold-dim);
  background: var(--brown-900);
  color: var(--beige);
  font: 700 16px var(--font-body);
  text-align: center;
}
td input:focus-visible {
  outline: 2px solid var(--gold);
}
.bulk th {
  color: var(--gold);
  font-size: 0.85rem;
}
.bulk input {
  border-style: dashed;
}
.lines {
  margin: 0;
  padding: 0;
  list-style: none;
}
.lines li {
  display: grid;
  grid-template-columns: 4.5em 3em 1fr auto;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid rgb(201 162 90 / 0.2);
}
.lines em {
  font-style: normal;
  max-width: 12em;
  text-align: right;
}
</style>
