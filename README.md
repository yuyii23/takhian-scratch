# ขูดเลขต้นตะเคียน — วิธีฝังเกมในเว็บ

ผู้เล่นลูบต้นไม้หาเลข กรอกเลขสะสมเป็นชุด แล้วกด **แทง** เกมจะส่งเลขทั้งชุดให้เว็บที่ฝังเกม ส่วนการเลือกหวย ประเภท ราคา และการแทงจริงเป็นหน้าที่ของเว็บนั้น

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

เป็นการส่งทางเดียว เกมไม่รับข้อความจากเว็บที่ฝัง และไม่ส่งราคา ชนิดหวย token หรือข้อมูลผู้ใช้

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

## ทดสอบ

เปิด `https://game.example.com/host-demo.html` ซึ่งเป็นเว็บจำลองที่ฝังเกมไว้ กดแทงแล้วจะเห็นข้อมูลที่เกมส่งมา
