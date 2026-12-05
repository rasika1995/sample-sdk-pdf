# PDF viewing & editing POC (React + Node + PDFSDK)

A minimal proof of concept that opens PDFs stored on the server (`sample-docs/`), lets you view and edit them in the
browser with [PDFSDK](https://sdk.pdf.net/) (`@sdk-pdf/react`), and saves the edited file back to the server.

```
pdf-editing/
├── client/        React 19 + Vite + TypeScript UI (PDFSDK)
├── server/        Node.js + Express API (reads/writes sample-docs/)
└── sample-docs/   Test PDFs (dummy data) + generator script
```

## Setup

1. **Node 20+** is required.
2. Install dependencies:
   ```
   npm run install:all
   ```
3. **License key** – PDFSDK needs a key on every plan (it is not a secret; it ships to the browser).
   - Free plan (no watermark, 500 docs/month): sign up at https://sdk.pdf.net/dashboard/ → *License keys*.
   - Or an anonymous trial key (watermark on every page until claimed):
     ```
     curl -X POST https://api.sdk.pdf.net/trial-keys -H "content-type: application/json" -d "{}"
     ```
   Copy `client/.env.example` to `client/.env.local` and set:
   ```
   VITE_PDFSDK_LICENSE_KEY=<your key>
   ```
4. Run both API and UI:
   ```
   npm run dev
   ```
   Open http://localhost:5173 (API runs on http://localhost:4000, proxied under `/api`).

## Features

| Area | What it does |
|---|---|
| Document list | Lists PDFs in `sample-docs/` from the Node API |
| View mode | Read-only text (select/copy), form fields fillable, zoom |
| Edit mode | Edit existing text, add text boxes, pen / highlighter / eraser, move & delete annotations, edit form fields, undo/redo |
| Password PDFs | Prompts for password (`Secret@123` for the samples), retries on wrong password |
| Save | `prepareDocument()` → `PUT /api/docs/:name` → written back to `sample-docs/` (Ctrl+S) |
| Restore original | First save keeps a backup in `sample-docs/.originals/`; *Restore original* copies it back |
| Download | Saves the edited PDF locally |

## API

| Method | Path | Description |
|---|---|---|
| GET | `/api/docs` | List PDFs |
| GET | `/api/docs/:name` | PDF bytes |
| PUT | `/api/docs/:name` | Save edited PDF (body: `application/pdf`) |
| POST | `/api/docs/:name/restore` | Restore the original from backup |

File names are validated (`*.pdf`, no paths) so requests can't escape `sample-docs/`.

## Notes / limitations

- React **Strict Mode is off** on purpose (`client/src/main.tsx`) — required by PDFSDK.
- The free/trial package loads the SDK from `cdn.sdk.pdf.net` at runtime and reports each opened document (count,
  domain, key, SDK version — not content) to `license.sdk.pdf.net`. PDF content is processed in the browser only.
- PDFSDK is in beta; free-plan apps always get the latest 1.x release.
- No authentication — this is a local POC. For private S3/Azure storage, the server would check the user and return a
  short-lived signed URL (or proxy the file) instead of reading the local folder.
