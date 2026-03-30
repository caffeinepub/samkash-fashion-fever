# SafeGuard SOS — Bug Fix & Polish Pass

## Current State
Full-featured personal safety PWA with: SOS button, police siren, loud alarm, mic recording, fake call, safe walk timer, family contacts, emergency ride launcher, shake-to-SOS, GPS WhatsApp share. Build passes with no TypeScript or lint errors.

## Requested Changes (Diff)

### Add
- "Send WhatsApp SOS" button directly inside the SOS active overlay (more reliable than auto-popup)
- "Send WhatsApp SOS" sonner toast with an `action` button on SOS activation (replaces silent auto-popup)

### Modify
- **Bug 1 — `window.open` in `setTimeout` blocked by popup blockers**: `handleSOSActivate` currently calls `window.open(whatsappUrl, "_blank")` inside a `setTimeout(2000ms)`. Mobile browsers block `window.open` that is not directly triggered by a user gesture. Fix: replace with a `toast("SOS Activated", { action: { label: "Send WhatsApp SOS", onClick: () => window.open(url) } })` so the user can tap the toast action themselves.
- **Bug 2 — MediaRecorder stream not stopped on unmount**: RecordTab cleanup effect only clears timer intervals but never calls `mediaRef.current?.stop()`. If the user navigates away while recording, the microphone permission indicator stays active. Fix: add `mediaRef.current?.stop()` and `audioRef.current?.pause()` to the cleanup effect.
- **Bug 3 — Blob URL memory leak**: `deleteRec` removes the recording from state but never calls `URL.revokeObjectURL(rec.url)`. Fix: call `URL.revokeObjectURL` on the deleted recording's URL before filtering it out.
- **Bug 4 — SOS button says "PRESS & HOLD" but only requires a tap**: Change the subtext from "PRESS & HOLD" to "TAP TO ACTIVATE".
- **Bug 5 — Bottom nav scrollbar visible on desktop**: The `<nav>` with `overflow-x-auto` shows a scrollbar on desktop. Fix: add `[&::-webkit-scrollbar]:hidden` or equivalent CSS to hide the scrollbar while keeping scroll functionality.
- **Bug 6 — MediaRecorder uses hardcoded `audio/webm` which fails on iOS Safari**: Use `MediaRecorder.isTypeSupported` to pick the best supported MIME type (try `audio/webm;codecs=opus`, `audio/mp4`, `audio/ogg;codecs=opus`, fallback to `""`). Also fix the shared file's type to match the actual blob type.

### Remove
- Nothing

## Implementation Plan
1. In `handleSOSActivate`: remove the `window.open` inside setTimeout; instead build the WhatsApp URL and call `toast("SOS activated — tap to send WhatsApp alert", { action: { label: "Send WhatsApp SOS", onClick: () => window.open(url, "_blank") } })`. Also add a "📲 Send WhatsApp SOS" button in the SOS active overlay (inside the `active === true` branch of SOSTab), using a ref or callback to supply the WhatsApp URL from AppScreen.
2. In `RecordTab` cleanup `useEffect`: add `mediaRef.current?.stop()` and `audioRef.current?.pause()` calls.
3. In `deleteRec`: look up the recording by id before filtering, then call `URL.revokeObjectURL` on its `.url`.
4. In SOSTab SOS button: change `"PRESS & HOLD"` to `"TAP TO ACTIVATE"`.
5. In bottom nav `<nav>`: add inline style or Tailwind class to hide the scrollbar — `style={{ scrollbarWidth: 'none' }}` plus `className="... [&::-webkit-scrollbar]:hidden"`.
6. In `startRec`: replace `new MediaRecorder(stream)` with MIME type detection: try `audio/webm;codecs=opus`, `audio/mp4`, `audio/ogg;codecs=opus` in order; use the first supported type. Update the File constructor in `shareRecording` to use the actual blob type and correct extension.

For the WhatsApp button in SOS overlay, the cleanest approach: lift the WhatsApp URL building into `AppScreen` and pass it down as a prop `onSendWhatsApp` to `SOSTab`. When the SOS overlay is active, show a green "📲 Send WhatsApp SOS" button below the CALL 112 button.
