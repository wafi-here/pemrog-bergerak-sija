# Belajar LocalStorage — Student Data Ledger

A vanilla HTML, CSS, and JavaScript learning project demonstrating client-side data persistence with the browser `localStorage` API. It contains two versions of a student data ledger: a foundational **SIJA** dashboard at the root and an expanded **XI TOI A** edition in [`ra/`](./ra/).

## Project Structure

```text
belajar-localstorage/
├── index.html      # SIJA Kelas XI Data Ledger (inline script + dark UI)
├── app.js          # Standalone JS module with HTML-escaping & input trimming
└── ra/
    ├── index.html  # XI TOI A Data Ledger (dark/light themes, modals, command palette)
    └── app.js      # Full CRUD, search, JSON import/export, validation, & Ctrl+K palette
```

---

## Versions Included

### 1. Root — SIJA Data Ledger ([`index.html`](./index.html), [`app.js`](./app.js))

A clean two-panel dashboard for managing student records (`nama` and `kelas`) persisted under `localStorage["sija_students"]`.

- **Features:**
  - Add student entries (`Nama Lengkap` and `Kelas`).
  - Display saved records in a table with live entry count (`0 Entri`).
  - Delete individual entries or clear all stored data with a confirmation prompt.
  - [`app.js`](./app.js) provides an externalized version of the script with `escapeHtml()` sanitization and whitespace trimming (while [`index.html`](./index.html) currently runs an inline `<script>`).

### 2. `ra/` — XI TOI A Data Ledger ([`ra/index.html`](./ra/index.html), [`ra/app.js`](./ra/app.js))

An expanded, keyboard-friendly edition built for **XI TOI A (Teknik Otomasi Industri)**, persisted under `localStorage["xi_toi_a_students"]` with theme preference stored in `localStorage["xi_toi_a_theme"]`.

- **Features:**
  - **Full CRUD & Detail Modal:** Add, search, edit (via a FLIP-animated detail modal), and delete student records (`nama`, `kelas`, optional `absen`, `catatan`, and `updatedAt`).
  - **Inline Form Validation:** Checks required fields, minimum name length (2 characters), and duplicate student names.
  - **Real-Time Search:** Filters rows by name, class, attendance number (`absen`), or notes (`catatan`).
  - **JSON Backup & Sample Data:** Seed 3 sample XI TOI A records, export data to `xi-toi-a-ledger-YYYY-MM-DD.json`, and import records from a `.json` file.
  - **Command Palette (`Ctrl+K` / `Cmd+K`):** Quick keyboard navigation for adding entries, searching, toggling themes, seeding/exporting data, and jumping to any student's edit modal.
  - **Theming & Accessibility:** Dark/light theme switch, skeleton loading rows, toast notifications, `aria-live` announcements, skip-to-content link, and `prefers-reduced-motion` support.

---

## Running Locally

No build tools or package manager are required—open either [`index.html`](./index.html) or [`ra/index.html`](./ra/index.html) directly in a browser, or serve the folder with any static server:

```bash
# Python
python3 -m http.server 8080

# Node.js
npx serve .
```

Then visit `http://localhost:8080/` for the SIJA version or `http://localhost:8080/ra/` for the XI TOI A version.

---

## LocalStorage Keys

| App | Key | Format |
| --- | --- | --- |
| Root (`index.html`) | `sija_students` | JSON array of `{ nama, kelas }` |
| `ra/` (`ra/index.html`) | `xi_toi_a_students` | JSON array of `{ nama, kelas, absen, catatan, updatedAt }` |
| `ra/` (`ra/index.html`) | `xi_toi_a_theme` | `"dark"` or `"light"` |
