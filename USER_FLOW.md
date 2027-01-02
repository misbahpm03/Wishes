# A Little Note 2027 — User Flow Guide

A lightweight guide to how senders create a sealed 2027 note in just a few clicks and how recipients read and reply privately.

---

## Quick Start: 3-Click Happy Path (Sender)

1. **Tap `Create`** from the home screen or top bar (switches language anytime via `EN | বাংলা` in the header).
2. **Enter the recipient's name** (a ready starter letter is already pre-filled — edit or pick another template if you like).
3. **Tap `Create Link`** → your shareable link (`/?foryou=<name>-<code>`) and private inbox link are ready immediately.

No login required. No multi-step wizard. No forced photo or song upload.

---

## 1. Sender Flow (Single Compact Composer)

```text
  Home Screen (Landing)
         │
         │  Click "Create"
         ▼
  ┌────────────────────────────────────────────────┐
  │  Single Compose Sheet                          │
  │                                                │
  │  • Mood switcher:  New Year | Friend | Crush   │
  │  • To (Name) *     &   From / Anonymous clue   │
  │  • Envelope Headline (optional)                │
  │  • Quick Starters  +   Letter text *           │
  │                                                │
  │  Optional Extras (collapsed by default)        │
  │  ▸ Memory Photos      0/4 · Defaults           │
  │  ▸ Reply Options      On · 3 defaults          │
  │  ▸ Background Song    Default piano            │
  │                                                │
  │  [ ← Back ]                [ Create Link → ]   │
  └────────────────────────────────────────────────┘
         │
         │  Saves note + encrypted inbox keypair
         ▼
  ┌────────────────────────────────────────────────┐
  │  Share Ready Screen                            │
  │                                                │
  │  • Copy Share Link (/?foryou=<name>-<code>)    │
  │  • Share via Device / WhatsApp / Messenger     │
  │  • Download 9:16 Story PNG                     │
  │  • Preview as Recipient (non-destructive)      │
  │  • Private Inbox Link + "Open My Secret Inbox" │
  │  • Edit Note / Make Another Note               │
  └────────────────────────────────────────────────┘
```

### Collapsible Optional Extras

| Section | Default State | Summary Badge | What Opens Inline |
| :--- | :--- | :--- | :--- |
| **Memory Photos** | Collapsed | `0/4 · Defaults` → `N/4 added` | 4 keepsake cards with photo upload (auto-compressed JPEG), quick memory title presets, caption, and back-of-card secret note |
| **Reply Options** | Collapsed | `On · 3 defaults` / `Off` | On/off toggle plus 3 customizable choice cards shown before the reply screen |
| **Background Song** | Collapsed | `Default piano` → filename | Optional MP3/M4A/WAV/OGG/WebM upload (≤ 1.5 MB) with built-in audio preview player — plays for recipient only |

### Editing After Saving
- Tapping **Edit Note** on the Share Ready screen returns to the populated composer so you can tweak text, photos, or song and generate a fresh link without retyping everything.
- Tapping **Make Another Note** clears the draft for a new recipient.

---

## 2. Recipient Flow (Unchanged Reading Experience)

```text
  Opens Shared Link (/?foryou=<name>-<code>)
         │
         ▼
  Sealed Envelope  ──(Tap to break wax seal)──►  Starts background music (custom MP3 or piano)
         │
         ▼
  Personal Letter  ──(Next)──►  4 Flip-able Memory Cards
                                      │
                        ┌─────────────┴──────────────┐
                   (If options ON)             (If options OFF)
                        │                            │
                        ▼                            │
                 Pick 1 of 3 Options                 │
                        │                            │
                        └─────────────┬──────────────┘
                                      ▼
                            Reply Stationery Card
                            (Encrypted before saving)
                                      │
                                      ▼
                           Calm Confirmation Screen
```

- Recipients never see step counters, creator tools, or ticket clutter.
- Music controls appear **only** on the recipient reading screens when audio is available.
- Custom photos and uploaded songs load automatically in the background while reading.

---

## 3. URL Formats & Privacy Model

| Link Type | Format | Who Sees It | Where It Works |
| :--- | :--- | :--- | :--- |
| **Share Link** | `https://<domain>/?foryou=<name>-<code>` | Recipient (public link) | Always serves the app root (`200 OK`) across AI Studio previews, Vercel, Netlify, WhatsApp, and Messenger |
| **Legacy Links** | `/foryou/<id>`, `/#/foryou/<id>`, `/#open/<id>`, `/#note=...` | Recipient | Still supported automatically for backwards compatibility |
| **Private Inbox** | `https://<domain>/#inbox/<inboxKey>.<privateKey>` | Sender only | Decryption key stays strictly inside the URL fragment (`#`) and device `localStorage` — never stored in the cloud |

- **End-to-End Encrypted Replies**: Replies are encrypted in the recipient's browser using the note's public key before being saved. Only someone holding the Private Inbox link (or the original sender browser via **My Notes**) can read them.
- **Anonymous Mode**: When enabled, the sender's name is omitted completely and only the optional clue is shown on the envelope.

---

## 4. Mobile & Error-State UX Standards

- **Low vertical clutter**: No multi-step progress strip on the creator screen; `To` and `From / Anonymous` sit side-by-side on desktop and stack tightly on mobile.
- **Touch targets**: Controls meet `>= 44px` minimum height (`48px` for the primary `Create Link` CTA).
- **Single-line controls**: Mood tabs, buttons, and header actions never awkwardly wrap into two lines.
- **Clear validation & recovery**:
  - Missing recipient name or letter displays an inline alert right above `Create Link` and focuses the missing input.
  - Network/save failures stay on the same composer screen with one-tap retry — no typed text is lost.
  - Broken or incomplete links fall back to a calm **Incomplete Link** screen with options to preview a sample or create a new note.
- **Bilingual sync**: Switching `EN | বাংলা` in the top header keeps starter letters, unedited choice options, drawer titles, and live summaries in sync without losing custom edits.
