# Dokan-Save

**Simple, fast, offline-first stock & supply management for small *dokan* (local shops) and small warehouses.**

Track stock in/out manually, add your own categories and custom fields, understand your shop instantly with **8 live charts & diagrams**, switch between **English, বাংলা, and हिन्दी**, and protect your data with **daily client-encrypted cloud backups**.

[![CI](https://github.com/Ronii-web/dokan-save/actions/workflows/ci.yml/badge.svg)](https://github.com/Ronii-web/dokan-save/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Ronii-web/dokan-save/actions/workflows/codeql.yml/badge.svg)](https://github.com/Ronii-web/dokan-save/actions/workflows/codeql.yml)
[![Release](https://img.shields.io/github/v/release/Ronii-web/dokan-save?label=Download)](https://github.com/Ronii-web/dokan-save/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](LICENSE)

---

## Download & Use

Everyone can download and use **Dokan-Save** for free — no setup required:

| Platform | Download | Notes |
| :--- | :--- | :--- |
| **Use Online (Web App)** | **[Open Live App](https://ronii-web.github.io/dokan-save/)** | Opens directly in Chrome / Edge / Firefox — data stays locally in your browser |
| **Windows PC** | **[Download `.exe` Installer](https://github.com/Ronii-web/dokan-save/releases/latest)** | Desktop app with offline SQLite file & keyboard shortcuts (`Ctrl+I`, `Ctrl+O`, `Ctrl+K`) |
| **Linux PC** | **[Download `.AppImage` / `.deb`](https://github.com/Ronii-web/dokan-save/releases/latest)** | Lightweight desktop build for Ubuntu / Debian / Arch / Fedora |
| **Android Phone** | **[Download `.apk`](https://github.com/Ronii-web/dokan-save/releases/latest)** | Install directly on Android; includes camera barcode scan |
| **Offline Web Bundle** | **[Download `web-offline.zip`](https://github.com/Ronii-web/dokan-save/releases/latest)** | Portable static web bundle |

> **Quick Tip:** After opening the app for the first time, click **Load Demo Data** on the Dashboard to explore all 8 live charts and sample shop records immediately.

---

## UI Preview

### Dashboard — KPIs, Stock Health Donut & Reorder Alerts
![Dokan-Save Dashboard](assets/screenshots/dashboard.png)

### Visual Analytics — Topic Breakdown & Supply Flow Diagram
![Dokan-Save Analytics](assets/screenshots/analytics.png)

### Customization Studio — Add Your Own Topics, Fields & Modules
![Dokan-Save Customization Studio](assets/screenshots/customization.png)

### Multilingual UI — Instant Switch Between English, বাংলা & हिन्दी
![Dokan-Save Bengali UI](assets/screenshots/bengali-ui.png)

---

## Key Features

- **100% Offline-First SQLite Storage** — Instant stock-in, stock-out, adjustments, and auditable reversals with zero internet required. Exact integer math (`paise` & `milli-units`) eliminates rounding bugs.
- **Default System + Customization Studio**
  - Ready to use in 30 seconds with starter categories and units.
  - Add unlimited **Topics / Sub-Topics** with custom colors and soft-archiving.
  - Toggle optional modules anytime: **Batch & Expiry (FEFO)**, **Rack / Shelf Visual Map**, **Barcode / QR Scanning**, and **Pack-to-Unit Conversion**.
  - Build custom fields (`text`, `number`, `dropdown`, `date`, `boolean`) for Items, Movements, and Parties — any `dropdown` marked **Chart Groupable** automatically slices your Analytics charts.
- **8 Live Charts & Diagrams**
  1. Stock Health Donut (Healthy / Low / Out of Stock / Overstock / Expiring Soon)
  2. Stock In vs Stock Out Trends (`Units` & `₹ Value`)
  3. Inventory Valuation Area Chart
  4. Dynamic Topic & Custom-Field Breakdown
  5. Fast Movers vs Dead Stock (ABC Analysis)
  6. Low-Stock Reorder Progress Bars with 1-tap **Restock**
  7. Supply Flow Diagram (`Suppliers → Shop/Godown → Buyers`)
  8. Interactive Rack / Shelf Visual Map
- **Daily Encrypted Backups & Lost-Device Recovery**
  - Compress (`gzip`), hash (`SHA-256`), and encrypt (`AES-256-GCM` via `PBKDF2-SHA256`) **on your device** before upload.
  - Export/restore **offline `.dsbak` files** anytime, or connect a free Supabase account for automatic daily cloud backup with 30-day rollback history.
- **Exports, Barcodes & Shortcuts**
  - Printable **Stock Sheet / PDF** & **Dispatch Challan**, **CSV export**, camera & USB barcode scanner support, and desktop shortcuts (`Ctrl+I` Stock In, `Ctrl+O` Stock Out, `Ctrl+K` Search, `Ctrl+B` Backup).

---

## Security & Privacy

- Your shop records stay **on your device** by default — zero tracking or telemetry.
- Backups are encrypted client-side with **`AES-256-GCM`** before leaving your phone or PC and verified with **`SHA-256` + `PRAGMA integrity_check`** before restore.
- Protected by automated **CodeQL** security scanning, weekly **Dependabot** updates, least-privilege CI permissions, and protected `main` branch reviews.
- See [SECURITY.md](SECURITY.md) for full details and vulnerability reporting.

---

## Optional: Enable Daily Cloud Backup (Free Supabase Setup)

1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/migrations/001_cloud_backups.sql`](supabase/migrations/001_cloud_backups.sql) in the Supabase SQL Editor.
3. Open **Backup & Settings** inside Dokan-Save and enter your Supabase **Project URL** and **Anon Key** (or set them in `.env` based on `.env.example`).
4. Sign up / sign in and set your **AES-256-GCM Recovery Passphrase**.

---

## Run From Source (Developers)

```bash
git clone https://github.com/Ronii-web/dokan-save.git
cd dokan-save
npm install
npm run dev
```

Verify locally before opening a pull request:

```bash
npm run typecheck
npm test
npm run build
npm run electron:check
```

Maintained by [@Ronii-web](https://github.com/Ronii-web) and [@Tamal1124](https://github.com/Tamal1124). See [CONTRIBUTING.md](CONTRIBUTING.md) for branch and PR guidelines.

## License

[MIT](LICENSE)
