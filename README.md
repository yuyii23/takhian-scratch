# ขูดเลขต้นตะเคียน — วิธีฝังเกมในเว็บ

ผู้เล่นลูบต้นไม้หาเลข กรอกเลขสะสมเป็นชุด แล้วกด **แทง** เกมจะส่งเลขทั้งชุดให้เว็บที่ฝังเกม ส่วนการแทงจริงเป็นหน้าที่ของเว็บนั้น

มี 2 แบบ:

- **แบบส่งเลข** (ข้อ 2–3): เกมส่งแค่เลข เว็บที่ฝังทำหน้าเลือกหวยและหน้าแทงเอง
- **แบบแทงในเกม** (ข้อ 4): เว็บที่ฝังส่งรายการหวยเข้ามา ผู้เล่นเลือกหวยและใส่ราคาในเกม

ฝังได้จากทุกเว็บ ไม่ต้องลงทะเบียนหรือตั้งค่าโดเมน

## 1. แปะ iframe

เปลี่ยน `https://game.example.com` เป็นโดเมนที่วางเกม

```html
<iframe
  id="game"
  src="https://game.example.com/"
  title="เกมขูดเลขต้นตะเคียน"
  style="display:block; width:100%; max-width:480px; height:100dvh; margin:0 auto; border:0"
></iframe>
```

- ถ้าเว็บมี header หรือเมนูล่าง ให้ลดความสูง เช่น `height: calc(100dvh - 120px)`
- ช่องกรอกเลขและปุ่ม **แทง** แสดงเฉพาะตอนอยู่ใน iframe ถ้าเปิดลิงก์เกมตรง ๆ จะไม่มี

## 2. ข้อมูลที่เกมส่ง

เกมส่ง object ผ่าน `window.postMessage` (ไม่ต้อง `JSON.parse`)

**`ready`** ส่งเมื่อเกมโหลดเสร็จ ไม่ใช้ก็ข้ามได้

```json
{ "source": "takhian-scratch", "type": "ready" }
```

**`bet`** ส่งทุกครั้งที่ผู้เล่นกด **แทง**

```json
{
  "source": "takhian-scratch",
  "type": "bet",
  "placements": [
    { "number": "007142", "codes": [] },
    { "number": "12", "codes": [] }
  ]
}
```

| field | ชนิด | ความหมาย |
| --- | --- | --- |
| `source` | string | `"takhian-scratch"` เสมอ |
| `type` | string | `"ready"` หรือ `"bet"` |
| `placements` | array | เลข 1–60 รายการ ไม่ซ้ำกัน เลขที่เพิ่มล่าสุดอยู่หน้า |
| `placements[].number` | string | เลข 1–6 หลัก |
| `placements[].codes` | array | ว่างเสมอ ให้ผู้เล่นเลือกประเภทการแทงในเว็บของคุณ |

แบบนี้เกมไม่ส่งราคาหรือชนิดหวย และไม่ว่าแบบไหนเกมก็ไม่รับหรือส่ง token และข้อมูลผู้ใช้

## 3. รับข้อมูลในเว็บของคุณ

### HTML / JavaScript

วางหลัง `<iframe>`

```html
<script>
  const GAME_ORIGIN = 'https://game.example.com' // ไม่มี / ปิดท้าย
  const frame = document.getElementById('game')

  window.addEventListener('message', (e) => {
    if (e.origin !== GAME_ORIGIN || e.source !== frame.contentWindow) return
    const m = e.data
    if (m?.source !== 'takhian-scratch' || m.type !== 'bet' || !Array.isArray(m.placements)) return

    const numbers = m.placements
      .map(p => p?.number)
      .filter(n => typeof n === 'string' && /^\d{1,6}$/.test(n))
    if (!numbers.length) return

    console.log(numbers) // ["007142", "12"] → นำไปเปิดหน้าแทงต่อ
  })
</script>
```

### Vue / Nuxt

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const GAME_ORIGIN = 'https://game.example.com' // ไม่มี / ปิดท้าย
const frame = ref<HTMLIFrameElement>()

function onMessage(e: MessageEvent) {
  if (e.origin !== GAME_ORIGIN || e.source !== frame.value?.contentWindow) return
  const m = e.data
  if (m?.source !== 'takhian-scratch' || m.type !== 'bet' || !Array.isArray(m.placements)) return

  const numbers: string[] = m.placements
    .map((p: { number?: unknown } | null) => p?.number)
    .filter((n: unknown) => typeof n === 'string' && /^\d{1,6}$/.test(n))
  if (!numbers.length) return

  console.log(numbers) // ["007142", "12"] → นำไปเปิดหน้าแทงต่อ
}

onMounted(() => window.addEventListener('message', onMessage))
onBeforeUnmount(() => window.removeEventListener('message', onMessage))
</script>

<template>
  <iframe
    ref="frame"
    :src="`${GAME_ORIGIN}/`"
    title="เกมขูดเลขต้นตะเคียน"
    style="display:block; width:100%; max-width:480px; height:100dvh; margin:0 auto; border:0"
  />
</template>
```

### ข้อควรระวัง

- **ต้องเช็ก `e.origin` และ `e.source` เสมอ** เพื่อกันหน้าอื่นปลอมเป็นเกมแล้วส่งเลขเข้ามา
- **เก็บ `number` เป็น string** ถ้าแปลงเป็นตัวเลข `"007142"` จะเหลือ `7142`
- **กดแทงซ้ำจะได้เลขชุดเดิมอีกครั้ง** ให้แทนที่ชุดเก่า ไม่ใช่ต่อท้าย

## 4. แทงในเกม

ใช้เมื่อเว็บส่ง `lotteries` ที่มีหวยอย่างน้อย 1 รายการ ถ้าไม่ส่งหรือส่งรายการว่าง เกมจะใช้แบบส่งเลขตามข้อ 2

**เว็บ → เกม: `lotteries`** ส่งหลังได้ `ready` และทุกครั้งที่รายการเปลี่ยน ใส่เฉพาะหวยที่เปิดรับ

```json
{
  "source": "mylotto99",
  "type": "lotteries",
  "lotteries": [{
    "typeId": 3, "roundId": 300, "nameTh": "ฮานอย", "optionRound": 0,
    "roundDate": "2026-12-16", "closeTime": "2026-12-16T11:00:00.000Z",
    "types": [{ "digits": 2, "code": "up2" }, { "digits": 2, "code": "down2" }]
  }]
}
```

**เกม → เว็บ: `place-bet`** ส่งเมื่อผู้เล่นใส่ราคาแล้วกดแทง

```json
{
  "source": "takhian-scratch",
  "type": "place-bet",
  "requestId": "1765800000000-ab12cd34",
  "typeId": 3,
  "roundId": 300,
  "bets": [{ "number": "12", "code": "up2", "amount": 10 }]
}
```

**เว็บ → เกม: `bet-result`** ต้องตอบทุก `place-bet` ด้วย `requestId` เดิม ไม่อย่างนั้นเกมจะค้างที่ "รอยืนยัน"

```json
{
  "source": "mylotto99",
  "type": "bet-result",
  "requestId": "1765800000000-ab12cd34",
  "status": "done",
  "items": [{ "number": "12", "code": "up2", "amount": 10, "ok": true, "message": "" }]
}
```

`status` เป็น `done`, `cancelled` (ผู้เล่นยกเลิก) หรือ `error` (ใส่ `message` บอกสาเหตุ)

- **เว็บต้องตรวจคำสั่งเองและให้ผู้เล่นยืนยันก่อนแทงจริงทุกครั้ง** อย่าเชื่อค่าจาก iframe
- **อย่าส่ง token เข้ามาในเกม** ให้เว็บเรียก API แทงเอง

## ทดสอบ

เปิด `https://game.example.com/host-demo.html` ซึ่งเป็นเว็บจำลองที่ฝังเกมไว้ กดแทงแล้วจะเห็นข้อมูลที่เกมส่งมา ถ้าจะลองแบบแทงในเกมให้เติม `?mode=ingame`
