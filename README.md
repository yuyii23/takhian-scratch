# ขูดเลขต้นตะเคียน — วิธีฝังเกมในเว็บ

ผู้เล่นลูบต้นไม้หาเลข กรอกเลขสะสมเป็นชุด แล้วกด **แทง** เกมจะส่งเลขทั้งชุดให้เว็บที่ฝังเกม ส่วนการเลือกหวย ประเภท ราคา และการแทงจริงทำในเว็บนั้นทั้งหมด

ฝังได้จากทุกเว็บ ไม่ต้องลงทะเบียนหรือตั้งค่าโดเมน

เลือกวิธีรับเลขได้ 2 แบบ

| | แบบ A: ไปหน้าแทงทันที | แบบ B: รับเลขในหน้าเดิม |
| --- | --- | --- |
| เหมาะกับ | เว็บทั่วไป เชื่อมง่ายที่สุด | เว็บที่อยากเปิดกล่องเลือกหวยเองโดยไม่โหลดหน้าใหม่ |
| หน้าที่แปะเกม | ใส่ลิงก์หน้าแทงใน `betUrl` | เขียน JavaScript รับข้อความ |
| หน้าแทง | อ่านเลขจากลิงก์ | ส่งเลขต่อเอง |

เกมอยู่ที่ https://takhian-scratch.pages.dev/ ก๊อปตัวอย่างด้านล่างไปใช้ได้เลย

## แบบ A: ไปหน้าแทงทันที

### 1. แปะ iframe

เปลี่ยน `https://your-site.com/bet` เป็นลิงก์หน้าแทง (หรือหน้าเลือกหวย) ของคุณ

```html
<iframe
  src="https://takhian-scratch.pages.dev/?betUrl=https://your-site.com/bet"
  title="เกมขูดเลขต้นตะเคียน"
  style="display:block; width:100%; max-width:480px; height:100dvh; margin:0 auto; border:0"
></iframe>
```

- `betUrl` ต้องเป็นลิงก์เต็มที่ขึ้นต้นด้วย `https://` หรือ `http://` ถ้าไม่ใช่ เกมจะส่งเลขแบบ B แทน
- ถ้าลิงก์มี `?`, `&` หรือ `#` ให้แปลงด้วย `encodeURIComponent()` ก่อน เช่น `?betUrl=https%3A%2F%2Fyour-site.com%2Fbet%3Fref%3Dabc`
- ถ้าใส่ `sandbox` ให้ iframe ต้องมี `allow-scripts allow-same-origin allow-forms allow-top-navigation-by-user-activation`

### 2. รับเลขที่หน้าแทง

เมื่อผู้เล่นกด **แทง** ทั้งหน้าจะไปที่ลิงก์ของคุณพร้อมเลขใน `numbers` คั่นด้วย `,`

```
https://your-site.com/bet?numbers=007142%2C12
```

```html
<script>
  const numbers = (new URLSearchParams(location.search).get('numbers') ?? '')
    .split(',')
    .filter(n => /^\d{1,6}$/.test(n))

  console.log(numbers) // ["007142", "12"] → นำไปใส่โพย
</script>
```

ใครก็สร้างลิงก์ที่มีเลขได้ จึงใช้แค่เติมเลขลงโพย และให้ผู้เล่นเลือกประเภท ใส่ราคา และกดยืนยันเองทุกครั้ง

## แบบ B: รับเลขในหน้าเดิม

### 1. แปะ iframe

```html
<iframe
  id="game"
  src="https://takhian-scratch.pages.dev/"
  title="เกมขูดเลขต้นตะเคียน"
  style="display:block; width:100%; max-width:480px; height:100dvh; margin:0 auto; border:0"
></iframe>
```

### 2. ข้อมูลที่เกมส่ง

เกมส่ง object ผ่าน `window.postMessage` (ไม่ต้อง `JSON.parse`)

**`ready`** ส่งเมื่อเกมโหลดเสร็จ ไม่ใช้ก็ข้ามได้

```json
{ "source": "takhian-scratch", "type": "ready" }
```

**`bet`** ส่งทุกครั้งที่ผู้เล่นกด **แทง** (ไม่ส่งถ้าใช้ `betUrl`)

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

### 3. รับข้อมูลในเว็บของคุณ

#### HTML / JavaScript

วางหลัง `<iframe>`

```html
<script>
  const GAME_ORIGIN = 'https://takhian-scratch.pages.dev' // ไม่มี / ปิดท้าย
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

#### Vue / Nuxt

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const GAME_ORIGIN = 'https://takhian-scratch.pages.dev' // ไม่มี / ปิดท้าย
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

#### ข้อควรระวังของแบบ B

- **ต้องเช็ก `e.origin` และ `e.source` เสมอ** เพื่อกันหน้าอื่นปลอมเป็นเกมแล้วส่งเลขเข้ามา
- **กดแทงซ้ำจะได้เลขชุดเดิมอีกครั้ง** ให้แทนที่ชุดเก่า ไม่ใช่ต่อท้าย

## เรื่องที่ใช้กับทั้งสองแบบ

- ถ้าเว็บมี header หรือเมนูล่าง ให้ลดความสูง iframe เช่น `height: calc(100dvh - 120px)`
- ช่องกรอกเลขและปุ่ม **แทง** แสดงเฉพาะตอนอยู่ใน iframe ถ้าเปิดลิงก์เกมตรง ๆ จะไม่มี
- เก็บเลขเป็น string เสมอ ถ้าแปลงเป็นตัวเลข `"007142"` จะเหลือ `7142`

## ทดสอบ

เปิด `https://takhian-scratch.pages.dev/host-demo.html` ซึ่งเป็นเว็บจำลองที่ฝังเกมแบบ B ไว้ กดแทงแล้วจะเห็นข้อมูลที่เกมส่งมา
