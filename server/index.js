// Minimal Node/Express backend: lists, serves and saves PDFs from ../sample-docs.
const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const PORT = process.env.PORT || 4000;
const DOCS_DIR = path.resolve(__dirname, '..', 'sample-docs');
const BACKUP_DIR = path.join(DOCS_DIR, '.originals');

const app = express();

// Only allow plain "*.pdf" file names that live directly in DOCS_DIR (blocks ../ path tricks).
function resolveDoc(name) {
  if (!/^[\w.\- ]+\.pdf$/i.test(name) || path.basename(name) !== name) return null;
  return path.join(DOCS_DIR, name);
}

// List documents
app.get('/api/docs', async (_req, res) => {
  const entries = await fs.readdir(DOCS_DIR, { withFileTypes: true });
  const docs = await Promise.all(
    entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.pdf'))
      .map(async (e) => {
        const stat = await fs.stat(path.join(DOCS_DIR, e.name));
        return { name: e.name, size: stat.size, modified: stat.mtime };
      })
  );
  docs.sort((a, b) => a.name.localeCompare(b.name));
  res.json(docs);
});

// Read one document (raw bytes)
app.get('/api/docs/:name', async (req, res) => {
  const file = resolveDoc(req.params.name);
  if (!file) return res.status(400).json({ error: 'Invalid file name' });
  try {
    const data = await fs.readFile(file);
    res.type('application/pdf').set('Cache-Control', 'no-store').send(data);
  } catch {
    res.status(404).json({ error: 'Not found' });
  }
});

// Save edited document (raw bytes in body). Keeps a one-time backup of the original.
app.put(
  '/api/docs/:name',
  express.raw({ type: 'application/pdf', limit: '100mb' }),
  async (req, res) => {
    const file = resolveDoc(req.params.name);
    if (!file) return res.status(400).json({ error: 'Invalid file name' });
    const body = req.body;
    if (!Buffer.isBuffer(body) || body.subarray(0, 5).toString() !== '%PDF-') {
      return res.status(400).json({ error: 'Body is not a PDF' });
    }
    try {
      await fs.mkdir(BACKUP_DIR, { recursive: true });
      const backup = path.join(BACKUP_DIR, req.params.name);
      await fs.copyFile(file, backup, fs.constants.COPYFILE_EXCL).catch(() => {}); // only first time
      await fs.writeFile(file, body);
      res.json({ ok: true, size: body.length });
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  }
);

// Restore the original version of a document
app.post('/api/docs/:name/restore', async (req, res) => {
  const file = resolveDoc(req.params.name);
  if (!file) return res.status(400).json({ error: 'Invalid file name' });
  try {
    await fs.copyFile(path.join(BACKUP_DIR, req.params.name), file);
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'No backup for this file' });
  }
});

app.listen(PORT, () => {
  console.log(`PDF API listening on http://localhost:${PORT}  (docs: ${DOCS_DIR})`);
});
