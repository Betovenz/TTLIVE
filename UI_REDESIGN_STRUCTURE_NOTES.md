# Rerun Studio 0.7.6 UI Redesign Notes

## เป้าหมายของไฟล์นี้
ไฟล์นี้จดโครงสร้างเบื้องต้นก่อนแก้ UI ของตัว `Rerun Studio 0.7.6` เพื่อให้เปลี่ยนหน้าตาได้เยอะโดยไม่ทำให้ระบบเดิมพัง เช่น login, license, TikTok session, start live, FFmpeg, คลังวิดีโอ, ประวัติไลฟ์ และ updater.

## โฟลเดอร์สำคัญ
- `04-updated-packaged-app/` คือแอป Electron ที่เปิดใช้งานจริงจาก `START_UPDATER_CLONE.bat`
- `04-updated-packaged-app/resources/app.asar` คือแพ็กแอปจริงที่ Electron โหลด
- `04-updated-packaged-app/resources/app.asar.original-0.7.6` คือ backup ของ asar เดิม
- `05-updated-source-from-asar/` คือไฟล์ที่แกะจาก `app.asar` เพื่ออ่าน/แก้ build
- `05-updated-source-from-asar/dist/index.html` โหลด frontend จาก:
  - `dist/assets/index-BLJkgDnq.js`
  - `dist/assets/index-CfzZVKyl.css`
- `05-updated-source-from-asar/dist-electron/main.js` คือ Electron main process และ logic ระบบจริง
- `05-updated-source-from-asar/dist-electron/preload.js` คือสะพาน API จาก UI ไป main process
- `06-adminweb-backoffice/` คือเซิร์ฟเวอร์จำลอง/หลังบ้าน license ที่รัน `http://localhost:4140`

## สถานะ source
ใน `05-updated-source-from-asar` ไม่มี React source แบบ `src/` แล้ว เหลือเป็น production build/minified bundle เท่านั้น ดังนั้นการแก้ UI มี 2 ระดับ:

1. แก้ CSS bundle: เหมาะกับสี, ระยะห่าง, layout, responsive, card, sidebar, typography
2. แก้ JS bundle: ใช้เมื่อจำเป็นต้องย้าย block, ลบ block, เปลี่ยนโครงหน้าหรือข้อความที่ CSS ทำไม่ได้

หลังแก้ไฟล์ใน `05-updated-source-from-asar` ต้องแพ็กกลับเป็น `resources/app.asar` หรือใช้ workflow ที่เทียบเท่า ไม่อย่างนั้นแอปที่เปิดจาก `.exe` จะไม่เห็นการเปลี่ยนแปลง

## สิ่งที่ UI เรียกใช้จริง
UI ไม่ควรเรียก filesystem หรือ backend เองโดยตรง งานจริงออกผ่าน `window.rerun` ใน `preload.js` แล้วไป `ipcMain.handle(...)` ใน `main.js`.

API สำคัญจาก `preload.js`:
- License: `licenseLogin`, `getLicenseStatus`, `licenseLogout`
- Updater: `getUpdateStatus`, `installUpdate`, `checkForUpdate`, `getUpdateConfig`, `setUpdateConfig`, `onUpdateStatus`
- TikTok: `loginTikTok`, `getTikTokStatus`, `logoutTikTok`, `openTikTok`, `openTikTokShop`, `scanLiveConsole`
- Stream: `startStream`, `applyStreamConfig`, `stopStream`, `getStreamStatus`, `onStreamStatus`, `onStreamHealth`
- Media: `chooseVideo`, `probeClips`, `chooseOverlay`
- Pin/Shop: `getPinConfig`, `setPinConfig`, `listPinProducts`, `pinProductNow`, `couponAction`, `getLiveStats`
- Chat/LINE: `getChatConfig`, `setChatConfig`, `getLineConfig`, `setLineConfig`, `testLine`, `pushLineStatus`, `onChatEvent`
- History/Sales/Library: `listHistory`, `clearHistory`, `chooseSalesFile`, `previewSales`, `commitSales`, `listSales`, `removeSalesBatch`, `listLibrary`, `addLibrary`, `removeLibrary`, `onHistoryChanged`

ห้ามเปลี่ยนชื่อ API หรือ payload เหล่านี้ถ้าไม่ได้แก้ `preload.js` และ `main.js` คู่กัน

## หน้าหลักใน frontend bundle
จาก bundle พบ navigation/page id หลัก:
- `dashboard` = แดชบอร์ด
- `accounts` = คอนโทรล
- `accountManager` = บัญชี
- `library` = คลังวิดีโอ
- `history` = สรุปไลฟ์ย้อนหลัง
- `settings` = ระบบ & ตั้งค่า
- `admin` = จัดการ License Key

เมนูใน screenshot ตอนนี้มาจาก React bundle และ state ภายใน component หลัก ไม่ใช่ router แบบ Next/React Router

## Class CSS ที่เกี่ยวกับโครงใหญ่
ใช้แก้ธีม/เลย์เอาต์เป็นหลัก:
- Shell/layout: `app-shell`, `sidebar`, `sidebar-bottom`, `main-area`, `topbar`, `titlebar-drag`
- Brand/menu: `brand`, `brand-logo`, `active`, `license-chip`, `license-signout`, `version`
- Dashboard: `dashboard`, `dash-grid`, `dash-hero`, `dash-panel`, `dash-panel-head`, `dash-stats`, `dash-status-list`, `dash-quick`, `metric-card`
- Control/live wizard: `page-intro`, `accounts-bar`, `account-chip`, `wizard-area`, `step-content`, `wizard-footer`
- Account manager: `accounts-manager-page`, `accounts-manager-hero`, `accounts-overview`, `accounts-table-panel`, `accounts-table`, `accounts-row`
- Library/history: `library-grid`, `library-card`, `library-thumb`, `history-list`, `history-item`, `history-summary`
- License/login: `license-gate`, `license-card`, `license-field`, `license-submit`, `login-error`
- Buttons/common: `primary-button`, `ghost-button`, `outline-button`, `icon-button`, `danger`, `green`, `red`, `blue`

## ข้อมูล runtime ที่ main process เก็บไว้
ข้อมูล local ของผู้ใช้เก็บใต้ `app.getPath('userData')` ไม่ควรลบหรือเปลี่ยน path โดยไม่จำเป็น:
- TikTok session: `tiktok-auth/<accountId>.json`
- Chat config: `chat-config/<accountId>.json`
- Pin config: `pin-config/<accountId>.json`
- LINE config: `line-config.json`
- History: `live-history.json`
- Sales: `sales.json`
- Video library: `video-library.json`
- License state: `license.bin`
- Machine id: `machine-id`
- Update config: `update-config.json`
- Normalized clips: `normalized-clips/`

## License/backend จำลอง
- ตัวแอป login ผ่าน `LICENSE_API_BASE = http://localhost:4140`
- Endpoint login ลูกค้า: `POST /api/login`
- AdminWEB อยู่ใน `06-adminweb-backoffice/`
- ฐานใน `.env` ใช้ `MONGODB_DB=livebmkode`
- ลูกค้า login ด้วย `customerCode + username + password`
- Password ถูกเก็บเป็น hash อ่านกลับไม่ได้ ต้อง reset ถ้าลืม

## สิ่งที่ต้องระวังมากก่อนแก้ UI
- แก้ `05-updated-source-from-asar/dist/assets/index-CfzZVKyl.css` อย่างเดียวจะยังไม่เปลี่ยนแอปจริงจนกว่าแพ็กกลับ `app.asar`
- Screenshot ปัจจุบันเป็นธีมมืด แต่ไฟล์ CSS ที่แกะไว้มี token ธีมสว่างช่วงต้น จึงต้องยืนยันทุกครั้งว่า app.asar ปัจจุบันตรงกับ source folder หรือไม่ก่อนแก้จริง
- ถ้าแก้ JS bundle ต้องทำแบบจำกัดจุด เพราะไฟล์ minified และไม่มี source map/source React เต็ม
- ห้ามแก้ชื่อ IPC channel เช่น `stream:start`, `tiktok:login`, `license:login`, `library:list` ถ้าไม่ได้แก้ทั้ง preload/main/UI พร้อมกัน
- ห้ามยุ่งกับ logic TikTok pin/product scanning ใน `main.js` ระหว่างแก้สี/หน้าตา เพราะเป็น automation ที่เสี่ยงพังง่าย
- ห้ามลบ local data ใน userData เพราะมี session TikTok, history, library, license state

## แนวทางแก้ UI ที่ปลอดภัย
1. เริ่มจากทำ backup `resources/app.asar` ก่อนทุกครั้ง
2. แก้ CSS ก่อน: palette, spacing, sidebar, card, grid, button, table/card layout
3. ถ้าต้องย้าย/ลบ block ค่อยแก้ JS bundle เป็นจุดเล็กๆ โดยค้นจากข้อความไทยหรือ class name
4. เปิดแอปทดสอบ flow สำคัญหลังแก้:
   - login license
   - dashboard โหลดข้อมูล
   - เพิ่ม/เลือกคลังวิดีโอ
   - เปิดบัญชี/TikTok status
   - start/stop stream ถ้าพร้อมทดสอบ
   - history/library ยังอ่านข้อมูลเดิมได้
5. แพ็กกลับ `app.asar` แล้วเปิดจาก `START_UPDATER_CLONE.bat` เพื่อทดสอบของจริง

## Quick map: ถ้าผู้ใช้สั่งแก้หน้าตา
- เปลี่ยนธีมขาว/ดำ/แดง/ทอง: เริ่มที่ `:root`, `.app-shell`, `.sidebar`, `.main-area`, `.card`, `.dash-panel`, `.primary-button`
- เปลี่ยน sidebar/menu: `.sidebar`, `.brand`, `.sidebar nav`, `.sidebar button`, `.sidebar-bottom`
- เปลี่ยน dashboard: `dashboard`, `dash-*`, `metric-card`, `chart-*`, `dash-status-*`
- เปลี่ยนหน้า control/live: `accounts-bar`, `account-chip`, `wizard-area`, `step-*`, `live-*`
- เปลี่ยนหน้า library: `library-grid`, `library-card`, `library-thumb`
- เปลี่ยน login/license: `license-*`

## สถานะล่าสุดที่ตรวจ
- clone path: `C:\BMK\Rerun_shopee-main\Rerun-Studio-Updater-0.7.6-clone`
- packaged app path: `04-updated-packaged-app\Rerun Studio.exe`
- current app asar: `04-updated-packaged-app\resources\app.asar`
- frontend asset names: `index-BLJkgDnq.js`, `index-CfzZVKyl.css`
- backend license server: `http://localhost:4140`
- main menu ids: `dashboard`, `accounts`, `accountManager`, `library`, `history`, `settings`, `admin`

## Control menu UI map - 2026-09-16

The Control screen is rendered from the minified React bundle in `05-updated-source-from-asar/dist/assets/index-BLJkgDnq.js`, inside the main app component that switches on `o === "accounts"`.

Current structural hooks for redesign:

- `control-toolbar`: compact summary/header row for the Control page. Keep only operational summary here: account quota, live count, selected account, and reset when available.
- `control-summary`: the pill summary group inside `control-toolbar`.
- `control-accounts-bar`: left account selector column. It should stay equal height with the main work area.
- `control-workspace`: right setup/live work area.
- `control-step-content`: current setup card content. The original step components still render here; UI changes should stay visual unless the flow changes intentionally.
- `wizard-footer`: bottom navigation for the current setup flow. It must remain inside `control-workspace`, not fixed to the app shell.

CSS ownership:

- `05-updated-source-from-asar/dist/assets/index-CfzZVKyl.css`
- The current active override is appended at `BMK_CONTROL_TABLE_HEADER_V2_START`. It is scoped with `.main-area:has(.control-accounts-bar)` so it should not affect Dashboard, Account Manager, Library, History, Settings, or License screens.

Design direction for Control:

- Use dark navy base with blue/purple/pink accents, matching the newer BMKODE admin visual language.
- Avoid the old page-title block and long descriptions.
- The top area should behave like a table summary header: compact, single line where possible, showing only useful live operation data.
- Do not remove or rename IPC calls, stream state names, or setup step data unless the streaming flow is being redesigned too.

## Theme system - 2026-09-16

A lightweight app-level theme system has been added without changing stream logic or Electron IPC.

Files:

- `05-updated-source-from-asar/dist/assets/index-BLJkgDnq.js`: appends a small DOM enhancer that injects `.theme-toggle-button` into every `.topbar`, stores the selection in `localStorage` key `rerun.theme`, and applies `html[data-theme="dark|light"]`.
- `05-updated-source-from-asar/dist/assets/index-CfzZVKyl.css`: `BMK_THEME_SYSTEM_START` defines shared BMKODE-style design tokens for dark and light themes.

Design direction:

- Dark: navy base with pink/purple/blue accents.
- Light: bright blue-tinted surface using the same accent family, not a separate unrelated palette.
- Interactions: sidebar active state, summary pills, topbar pills, and buttons should use the same gradient/hover language.
- Keep feature logic unchanged. For later UI changes, prefer adding scoped CSS under these tokens instead of hard-coding one-off colors.

## Control video + overlay merge - 2026-09-16

The Control setup flow now merges the former video selection step and overlay step into one screen.

Behavior changes:

- Step 2 renders both `kp` (video list/select/loop/shuffle) and `Lp` (overlay layout) when at least one video exists.
- The Next button skips from step 2 directly to step 4, so users do not see a separate overlay-only page.
- The Back button from step 4 returns to step 2.

UI hooks:

- `BMK_CONTROL_VIDEO_OVERLAY_MERGE_START` in `index-CfzZVKyl.css` makes the video selector compact and styles the file picker as a button.
- The video list, loop, and shuffle options remain in the top compact card.
- Overlay preview and controls render underneath on the same page.

Do not remove `kp` or `Lp`; they still own the real video and overlay data flow.

## Control summary bar removal - 2026-09-16

The compact Control summary bar (`control-toolbar`) is hidden because it duplicated information and added an unnecessary second header row.

CSS marker: `BMK_CONTROL_REMOVE_SUMMARY_BAR_START` in `index-CfzZVKyl.css`.

Layout now uses two rows only on the Control screen:

- Row 1: topbar/workspace/status controls.
- Row 2: account selector column and main work area.

## Control video panel cleanup - 2026-09-16

The merged Control screen keeps video selection and overlay on one page, but the top video panel is now compact:

- Clip filename/details are hidden from the top video row.
- Loop and shuffle options sit beside the add-video button.
- Descriptive helper text in the video panel is hidden.
- The overlay preview stage is locked back to the original `315px` wide `9:16` sizing so the preview block is not resized by the merged layout.

CSS marker: `BMK_CONTROL_VIDEO_PANEL_CLEANUP_START`.

## Control always-visible preview - 2026-09-16

The overlay preview now renders on the merged Control screen even before a video is selected.

Changes:

- `Lp` receives a blank fallback video object when `videoList[0]` is missing.
- The video panel heading is hidden; the video area is treated as a compact add-video control.
- Loop and shuffle remain beside the add-video control.

CSS marker: `BMK_CONTROL_ALWAYS_SHOW_PREVIEW_START`.

## Control preview frame trim - 2026-09-16

The outer preview card frame/header is hidden to save space. The actual 9:16 `portrait-stage` remains unchanged.

CSS marker: `BMK_CONTROL_PREVIEW_FRAME_TRIM_START`.

## Control preview alignment - 2026-09-16

After trimming the outer preview frame, the merged Control layout pins the real 9:16 preview to the left edge of the work area and moves overlay controls closer.

CSS marker: `BMK_CONTROL_PREVIEW_ALIGN_START`.

## Control preview fixed size - 2026-09-16

Preview sizing is locked so adding a video cannot resize the preview block.

CSS marker: `BMK_CONTROL_PREVIEW_FIXED_SIZE_START`.

Rules:

- Desktop preview wrapper and `portrait-stage`: fixed `315px x 560px`.
- Short-height viewport fallback: fixed `270px x 480px`.
- Video inside the stage uses `object-fit: contain` and cannot expand the stage.

## Control Preview Stability - 2026-09-16
- Marker: `BMK_CONTROL_STABLE_VIDEO_STRIP_START` in `dist/assets/index-CfzZVKyl.css`.
- Cause fixed: the top video strip grew when `video-list` appeared after adding a clip, which pushed the preview/overlay row and made the preview look like it was resizing.
- Contract: preview size stays fixed; clip list must live inside the same 66px toolbar row. Keep video thumbnails compact and hide nonessential clip metadata here.

## Control video list bottom dock - 2026-09-16
- Marker: `BMK_CONTROL_VIDEO_LIST_BOTTOM_DOCK_START` in `dist/assets/index-CfzZVKyl.css`.
- Clip list is visually docked to the lower empty work area instead of the top action strip.
- Top action strip remains stable with only add-video, loop, and shuffle controls; video list must not resize or push the preview/overlay section.

## Control video chips without blocking layer - 2026-09-16
- Marker: `BMK_CONTROL_VIDEO_CHIPS_NO_SHIELD_START` in `dist/assets/index-CfzZVKyl.css`.
- The bottom video list is no longer a full-width dock/shield. It only renders compact clip chips, so it cannot cover the full Control work area.
- Video thumbnails are forced visible with fixed chip dimensions.

## Control video chips on next row - 2026-09-16
- Marker: `BMK_CONTROL_VIDEO_CHIPS_NEXT_ROW_START` in `dist/assets/index-CfzZVKyl.css`.
- Clip chips are pinned to the same bottom action row as the Next button, so they do not create a separate visual row.

## Control queue add button - 2026-09-16
- Marker: `BMK_CONTROL_QUEUE_ADD_BUTTON_START` in both JS and CSS bundles.
- Adds a compact `+` button at the end of the bottom video queue. The button triggers the existing add-video dropzone click handler, so queue additions keep the original file-selection behavior.

## Control queue timing UI - 2026-09-16
- Marker: `BMK_CONTROL_QUEUE_TIMING_UI_START` in renderer JS/CSS and backend validation.
- Adds compact queue timing controls in the bottom video queue row: run hours, run minutes, and wait minutes before the next live/clip cycle.
- Values persist in localStorage and are attached to `startStream` / `applyStreamConfig` as `queueTiming`; backend `validateConfig` normalizes the object.

## Control queue timing removed - 2026-09-16
- Decision: use the original playlist model. Multiple clips stay queued inside the same live, controlled by loop and shuffle.
- Removed the temporary queue timing UI/config because stopping the live and opening a new live is not needed for the current workflow.

## Control first video button in preview - 2026-09-16
- Marker: `BMK_CONTROL_FIRST_VIDEO_IN_PREVIEW_START` in renderer JS/CSS.
- The original top add-video dropzone remains as the file-picker trigger but is visually hidden.
- When the selected account has no clips, a compact `+ เพิ่มวิดีโอแรก` button appears inside the preview stage and triggers the same picker. After the first clip exists, the preview button disappears and the bottom queue `+` handles additional clips.

## Control first video button corner - 2026-09-16
- Marker: `BMK_CONTROL_FIRST_VIDEO_BUTTON_CORNER_START` in renderer CSS.
- Moves the first-video button from the center of the preview to the preview corner so it does not cover the empty-state text inside the 9:16 stage.

## Control first video button safe inset - 2026-09-16
- Marker: `BMK_CONTROL_FIRST_VIDEO_BUTTON_SAFE_INSET_START` in renderer CSS.
- Corrects the first-video button position using the real 9:16 stage/safe-zone geometry: the button is inset from the dashed safe-zone border and has a smaller shadow so it does not visually overflow the preview frame.

2026-09-16 - Added compact control tool tabs after shuffle (live manager, auto pin, rerun chat). Tabs open the existing real components inside a below-toolbar panel without covering account list or control toggles.

2026-09-16 - Compact live manager panel: removed redundant RTMP ready/warning copy and disabled internal scrolling for the inline live panel.

2026-09-16 - Merged auto pin into the live manager panel, removed the separate pin tab, removed RTMP flow note, moved LIVE Manager button near AUTO RTMP, and tightened bitrate controls.

2026-09-16 - Moved the compact auto-pin panel from the right column to the lower empty area inside the live manager workspace.

2026-09-16 - Changed auto-pin interval to inline short numeric input: 'เปลี่ยนสินค้าทุกๆ [n] นาที'.

2026-09-16 - Increased contrast for TikTok Shop LIVE Manager destination strip in live manager panel.

2026-09-16 - Removed the old TikTok Shop LIVE Manager destination strip from the live manager body and kept the button only in the heading next to AUTO RTMP.

2026-09-16 - Added right-side settings summary to the overlay workspace and moved the LIVE start action into the top control row.

2026-09-16 - Removed the old Next wizard footer from the merged control workspace because LIVE is now the primary action in the top row.

2026-09-16 - Matched the Overlay management card and settings summary card heights so their bottoms align visually.
