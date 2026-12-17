# Seller Dashboard Redesign Plan

## สรุปโจทย์
ผู้ใช้ของระบบคือแม่ค้า 100% ดังนั้นหน้าแดชบอร์ดไม่ควรเน้นข้อมูลเชิงระบบอย่างเดียว แต่ต้องเป็นหน้าสรุปการขายและการไลฟ์ที่ตอบคำถามแม่ค้าได้ทันที:

- วันนี้ขายได้เท่าไหร่
- ไลฟ์ไปกี่นาที/กี่ชั่วโมง
- มีบัญชีไหนพร้อมขึ้นไลฟ์
- คิววิดีโอพร้อมไหม
- มีสินค้าในไลฟ์กี่รายการ
- ตอนนี้ปักสินค้าอะไรอยู่
- แพ็กเกจที่ซื้อใช้ได้กี่บัญชี/กี่คิว/เหลือกี่วัน

## หลักคิดใหม่ของหน้าแดชบอร์ด
เปลี่ยนจาก dashboard แบบ “สถานะเครื่องมือ” เป็น “Seller Command Center”

ของเดิมที่ไม่ควรเป็นพระเอก:
- FFmpeg พร้อมไหม
- จำนวนบัญชีทั้งหมดแบบระบบ
- จำนวนไลฟ์ทั้งหมดผ่านมา
- กราฟเปล่า/ยอดขายที่ยังไม่มีข้อมูล
- ทางลัดทั่วไปที่ซ้ำกับเมนูซ้าย

ของใหม่ที่ควรเป็นพระเอก:
- ยอดขายวันนี้ / ยอดขายจากไลฟ์ล่าสุด
- เวลาทำงาน/เวลาไลฟ์รวมวันนี้
- บัญชีที่พร้อมขาย / กำลังไลฟ์ / ยังไม่เชื่อม
- คิววิดีโอรีรันที่พร้อมใช้
- สินค้าที่ดึงจาก TikTok Live console
- สินค้าที่กำลังปัก / สินค้ารอปัก / คูปอง
- แพ็กเกจและโควต้าที่ซื้อจากหลังบ้าน

## ข้อมูลที่ระบบมีอยู่แล้ว
### จากหลังบ้าน License/AdminWEB
ไฟล์: `06-adminweb-backoffice/admin-server.js`

ตอนนี้ package/customer payload มี:
- `package.id`
- `package.code`
- `package.name`
- `package.channelLimit`
- `package.durationDays`
- `package.price` เฉพาะฝั่ง admin includePrice
- `package.description`
- `customer.customerCode`
- `customer.username`
- `customer.name`
- `customer.packageId`
- `customer.status`
- `customer.startDate`
- `customer.expireDate`

ตอน login ตัวแอปได้รับแค่:
- `displayName`
- `plan`
- `expiresAt`

จุดอ่อนตอนนี้: UI ฝั่งแม่ค้ายังไม่ได้รับรายละเอียด package เต็ม เช่น ราคา, จำนวนบัญชี, จำนวนคิววิดีโอ, รายละเอียดสิทธิ์อื่นๆ

### จากตัวแอปบนเครื่องแม่ค้า
ไฟล์: `05-updated-source-from-asar/dist-electron/main.js`

มีข้อมูล local/runtime:
- บัญชี TikTok ที่เพิ่มใน UI: state ใน renderer + localStorage `rerun.accounts`
- สถานะไลฟ์ต่อบัญชี: `stream:status`
- เวลาการไลฟ์: `live-history.json`
- คลังวิดีโอ: `video-library.json`
- ยอดขายจาก CSV import: `sales.json`
- คิววิดีโอของแต่ละบัญชี: state ใน renderer `account.videoList`
- สินค้าจาก TikTok console: `pin:list-products`
- สถิติสดจาก TikTok console: `pin:live-stats`
- ตั้งค่าการปักสินค้า: `pin-config/<accountId>.json`

### Live stats ที่ดึงจาก TikTok console ได้แล้ว
ฟังก์ชัน `liveStatsScript()` ดึงได้:
- `gmv` = ยอดขายจาก live console ถ้า TikTok แสดง
- `itemsSold` = จำนวนสินค้าที่ขาย
- `viewers` = ผู้ชมขณะนี้
- `productClicks` = คลิกสินค้า

หมายเหตุ: ค่าเหล่านี้มีเฉพาะตอนเปิด live console / มี live room ที่อ่าน DOM ได้ ไม่ควรใช้เป็นแหล่งข้อมูลเดียวสำหรับยอดย้อนหลัง

## ข้อมูลที่ควรเพิ่มในหลังบ้าน
แพ็กเกจตัวอย่างที่ผู้ใช้ต้องการ:

แพ็กเกจ 1 ราคา 300 บาท
- เพิ่มบัญชีขึ้นไลฟ์ได้ 5 บัญชี
- เพิ่มวิดีโอคิวรีรันได้ 3 คิว

ฟิลด์ที่ควรเพิ่มใน package:
- `accountLimit` หรือใช้ `channelLimit` เดิมให้ชัดว่า = จำนวนบัญชีขึ้นไลฟ์
- `videoQueueLimit` = จำนวนวิดีโอในคิวรีรันต่อบัญชีหรือรวมทั้งแพ็กเกจ ต้องตัดสินใจให้ชัด
- `storageLimitMb` ถ้ามีข้อจำกัดคลังวิดีโอ
- `concurrentLiveLimit` ถ้าแยกจากจำนวนบัญชีทั้งหมด
- `featureFlags` เช่น `pinRotation`, `salesImport`, `aiChat`, `lineNotify`
- `supportLevel` ถ้ามีระดับบริการ

ฟิลด์ที่ควรส่งกลับตอน login/validate:
- `package` object เต็ม: `{ id, code, name, price, accountLimit, videoQueueLimit, durationDays, expireDate }`
- `usage` object จากเครื่องหรือ backend: `{ accountsUsed, videoQueueUsed, libraryCount }`
- `sellerProfile` เท่าที่จำเป็น: `{ displayName, shopName }`

## หน้าแดชบอร์ดใหม่ที่แนะนำ
### 1. แถบบน: วันนี้ร้านเป็นยังไง
แทนกล่อง welcome เดิมด้วย seller summary:

- ยอดขายวันนี้: `฿0` หรือยอดจาก CSV/live stats
- ไลฟ์วันนี้: `00:00:00`
- ออเดอร์ / สินค้าที่ขาย: ถ้ามีข้อมูลจาก CSV หรือ live stats
- ผู้ชมตอนนี้: จาก `pin:live-stats.viewers`

ถ้ายังไม่มีข้อมูลให้แสดง empty state แบบมีประโยชน์ เช่น “ยังไม่มีไฟล์ยอดขาย นำเข้า CSV เพื่อดูยอดขายรวม” ไม่ใช่ขีด `—` เฉยๆ

### 2. แพ็กเกจและโควต้าที่ซื้อ
แสดงข้อมูลจากหลังบ้าน:

- ชื่อแพ็กเกจ
- ราคาแพ็กเกจ
- ใช้บัญชี: `1/5`
- คิววิดีโอ: `2/3`
- ไลฟ์พร้อมกัน: `0/1` หรือค่าที่แพ็กเกจให้
- หมดอายุอีกกี่วัน

ส่วนนี้ควรอยู่แถวบนหรือข้างยอดขาย เพราะเกี่ยวกับสิทธิ์ที่แม่ค้าจ่ายเงินซื้อ

### 3. บัญชีไลฟ์ / ช่องขาย
ควรเป็นการ์ดเล็กต่อบัญชี:

- ชื่อช่อง
- สถานะ: พร้อม / ยังไม่เชื่อม / กำลังไลฟ์ / มีปัญหา
- คิววิดีโอในบัญชีนั้น
- เวลาที่ไลฟ์ล่าสุด
- ปุ่มหลัก: “เริ่มไลฟ์”, “จัดคิว”, “เปิด TikTok”

ไม่ควรแสดงข้อมูลเทคนิคเยอะในหน้าแรก

### 4. สินค้าและการปักหมุด
นี่สำคัญกับแม่ค้า:

- สินค้าใน Live console: จำนวนทั้งหมด
- สินค้าที่ปักอยู่ตอนนี้
- คิวปักสินค้าอัตโนมัติ: เปิด/ปิด, รอบละกี่นาที
- คูปอง: มี/ไม่มี/ปักอยู่ไหม
- ปุ่ม “ดึงสินค้าจากไลฟ์” และ “ไปจัดปักสินค้า”

ดึงจาก:
- `pin:list-products`
- `pin:get-config`
- `pin:coupon`

### 5. คลังวิดีโอและคิวรีรัน
ควรแสดงแบบแม่ค้าเข้าใจง่าย:

- วิดีโอในคลังทั้งหมด
- คิวของบัญชีที่เลือก: `2/3`
- วิดีโอพร้อมไลฟ์กี่ไฟล์
- ไฟล์ผิดสเปก/ยังไม่ได้เลือก
- ปุ่ม “เพิ่มวิดีโอ”, “จัดคิวรีรัน”

### 6. รายงานย้อนหลังแบบย่อ
ไม่ควรใช้ตารางใหญ่เป็นหลักในหน้าแดชบอร์ด

ควรใช้:
- กราฟยอดขายรายวัน 7 วัน
- กราฟเวลาไลฟ์รายวัน
- รายการ live ล่าสุด 3 รายการ
- สรุปยอดขายจาก CSV ล่าสุด

ถ้าข้อมูลยังไม่มี ให้ชี้ action ชัดเจน: “นำเข้า CSV ยอดขาย” หรือ “เริ่มไลฟ์ครั้งแรก”

## Layout ที่แนะนำ
### Desktop
- Sidebar ซ้ายเหมือนเดิมได้ แต่ชื่อเมนูควรตรงกับงานแม่ค้า
- Main dashboard ใช้ grid 12 columns
- แถวแรก: KPI 4 กล่อง
- แถวสอง: Package quota + Account status
- แถวสาม: Product pinning + Video queue
- แถวสี่: Charts/history ล่าสุด

### ไม่ควรมี
- กล่อง welcome ใหญ่ที่ไม่ให้ข้อมูล
- กราฟที่ไม่มีข้อมูลแล้วกินพื้นที่
- system status ใหญ่มาก
- ทางลัดซ้ำกับเมนูซ้ายเยอะเกิน
- คำว่า MVP / Local only เป็นพระเอก เพราะลูกค้าไม่ต้องรู้

## เมนูใหม่ที่เหมาะกับแม่ค้า
เมนูปัจจุบัน:
- แดชบอร์ด
- คอนโทรล
- บัญชี
- คลังวิดีโอ
- สรุปไลฟ์ย้อนหลัง

แนะนำปรับเป็น:
- แดชบอร์ดร้าน
- เริ่มไลฟ์ / คอนโทรลไลฟ์
- บัญชีไลฟ์
- วิดีโอรีรัน
- สินค้า & ปักหมุด
- รายงานยอดขาย
- ตั้งค่า

ถ้ายังไม่เพิ่มหน้าใหม่ ให้ dashboard รวมสินค้า/รายงานแบบย่อก่อน แล้วปุ่มค่อยพาไปหน้าที่มีอยู่

## งาน backend ที่ต้องทำเพื่อให้ตอบโจทย์จริง
1. เพิ่มฟิลด์แพ็กเกจ:
   - `videoQueueLimit`
   - `concurrentLiveLimit` ถ้าจำเป็น
   - `storageLimitMb` ถ้าคิดแพ็กเกจตามพื้นที่
   - `featureFlags`
2. ปรับ `/api/login` และ `/api/validate` ให้ส่ง package object เต็มกลับไปให้แอป
3. เพิ่ม endpoint customer dashboard summary ถ้าต้องการให้ backend เป็นแหล่งข้อมูลหลัก:
   - `/api/me/dashboard`
   - ส่ง package, quota, expire, announcement, seller profile
4. ฝั่ง Electron ต้องรวมข้อมูล backend + local runtime เป็น seller dashboard model
5. ถ้าจะให้ยอดขาย “จริง” มากขึ้น ต้องมีวิธี sync/import ยอดขายจาก Shopee/TikTok หรืออย่างน้อย CSV import ที่ใช้ง่าย

## Model ข้อมูลสำหรับหน้า Dashboard
ตัวอย่าง object ที่ UI ควรมีหลังรวมข้อมูล:

```json
{
  "seller": { "displayName": "ky", "shopName": "ร้านหลัก" },
  "package": {
    "name": "แพ็กเกจ 1",
    "price": 300,
    "accountLimit": 5,
    "videoQueueLimit": 3,
    "expiresAt": 1790697599000
  },
  "usage": {
    "accountsUsed": 1,
    "accountsReady": 1,
    "liveNow": 0,
    "videoQueueUsed": 2,
    "libraryCount": 5
  },
  "sales": {
    "todayRevenue": 0,
    "todayOrders": 0,
    "liveGmv": null,
    "itemsSold": null
  },
  "live": {
    "todayDurationMs": 112000,
    "viewers": null,
    "productClicks": null
  },
  "products": {
    "total": 0,
    "pinned": null,
    "pinRotationEnabled": false
  }
}
```

## ลำดับทำงานที่แนะนำ
1. แก้ data contract ก่อน: package ต้องรู้ `videoQueueLimit` และส่ง package details ให้ UI
2. สร้าง dashboard model รวมข้อมูลหลังบ้าน + local state
3. ออกแบบ UI dashboard ใหม่โดยไม่แตะ logic ไลฟ์
4. ทดสอบ login/license/package quota
5. ทดสอบบัญชี/คิววิดีโอ/สินค้า/ยอดขาย import
6. ค่อยแพ็กกลับ `app.asar`

## ข้อสรุป
หน้าปัจจุบันใช้ได้เชิงระบบ แต่ไม่ใช่หน้าแม่ค้า การออกแบบใหม่ควรทำให้แม่ค้าเห็น “เงิน + งานไลฟ์ + สินค้า + โควต้าที่ซื้อ” ในหน้าเดียว และลดข้อมูลเทคนิคลงไปอยู่เป็น status เล็กๆ เท่านั้น
