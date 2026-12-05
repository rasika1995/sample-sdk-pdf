import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CONTENT_POLICY_PRESET,
  InvalidPasswordError,
  PdfProviders,
  Viewport,
  useDocumentSaving,
  useHotkeys,
  useInteractionTool,
  useLoadPdf,
  useSetInteractionMode,
  useUndoRedo,
  useViewportAutoFitScale,
  useViewportScale,
} from '@sdk-pdf/react';
import type { InteractionTool } from '@sdk-pdf/react';
import { fetchDoc, listDocs, restoreDoc, saveDoc, type DocInfo } from './api';

const LICENSE_KEY = import.meta.env.VITE_PDFSDK_LICENSE_KEY as string | undefined;

// Tool objects must be stable constants: useInteractionTool() returns the same reference we pass in.
const TOOLS = {
  select: { type: 'select' },
  readText: { type: 'textSelect' },
  addText: { type: 'addText' },
  pen: { type: 'draw', borderColor: 'rgba(29,78,216,1)', borderWidth: 2, lineCap: 'round', blendMode: 'Normal' },
  highlighter: { type: 'draw', borderColor: 'rgba(250,204,21,0.45)', borderWidth: 14, lineCap: 'butt', blendMode: 'Multiply' },
  eraser: { type: 'erase', screenDiameter: 24 },
} satisfies Record<string, InteractionTool>;

const EDIT_TOOLS: { key: keyof typeof TOOLS; label: string; hint: string }[] = [
  { key: 'select', label: 'Select / Edit', hint: 'Click text to edit it, fill form fields, select & move annotations' },
  { key: 'addText', label: 'Add text', hint: 'Click on a page to add a new text box' },
  { key: 'pen', label: 'Pen', hint: 'Freehand drawing / signature' },
  { key: 'highlighter', label: 'Highlighter', hint: 'Drag over text to highlight' },
  { key: 'eraser', label: 'Eraser', hint: 'Erase pen / highlighter strokes' },
];

type Mode = 'view' | 'edit';

export function App() {
  // Keep the config referentially stable; changing it reloads the SDK.
  const config = useMemo(() => ({ licenseKey: LICENSE_KEY, theme: { viewportPadding: 16 } }), []);

  if (!LICENSE_KEY) {
    return (
      <div className="setup">
        <h1>License key missing</h1>
        <p>
          Create <code>client/.env.local</code> with:
        </p>
        <pre>VITE_PDFSDK_LICENSE_KEY=your-48-character-key</pre>
        <p>
          Get a key from the <a href="https://sdk.pdf.net/dashboard/">PDFSDK dashboard</a> (free plan) or a watermarked
          trial key — see README.md. Then restart <code>npm run dev</code>.
        </p>
      </div>
    );
  }

  return (
    <PdfProviders {...config}>
      <Workspace />
    </PdfProviders>
  );
}

function Workspace() {
  const [loadState, loadPdf] = useLoadPdf();
  const [docs, setDocs] = useState<DocInfo[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('view');
  const [error, setError] = useState<string | null>(null);
  const [passwordFor, setPasswordFor] = useState<string | null>(null);
  const bytesRef = useRef<Uint8Array | null>(null);

  const refreshDocs = useCallback(() => {
    listDocs().then(setDocs).catch((e) => setError(String(e)));
  }, []);
  useEffect(refreshDocs, [refreshDocs]);

  async function tryLoad(name: string, password?: string) {
    setError(null);
    try {
      // Pass a copy: the SDK keeps (and may detach) the buffer it is given.
      await loadPdf(bytesRef.current!.slice(), password ? { password } : undefined);
      setCurrent(name);
      setPasswordFor(null);
    } catch (e) {
      if (e instanceof InvalidPasswordError) {
        setPasswordFor(name);
        if (password) setError('Wrong password, try again.');
      } else {
        setError(`Could not open ${name}: ${String(e)}`);
      }
    }
  }

  async function open(name: string) {
    try {
      bytesRef.current = await fetchDoc(name);
      setMode('view');
      await tryLoad(name);
    } catch (e) {
      setError(String(e));
    }
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>Documents</h2>
        <p className="muted">From <code>sample-docs/</code> via the Node API</p>
        <ul>
          {docs.map((d) => (
            <li key={d.name}>
              <button className={d.name === current ? 'doc active' : 'doc'} onClick={() => open(d.name)}>
                <span className="doc-name">{d.name}</span>
                <span className="muted small">
                  {(d.size / 1024).toFixed(1)} KB · {new Date(d.modified).toLocaleString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <main className="main">
        {error && <div className="error">{error}</div>}

        {passwordFor && (
          <PasswordPrompt
            name={passwordFor}
            onSubmit={(pw) => tryLoad(passwordFor, pw)}
            onCancel={() => {
              setPasswordFor(null);
              setError(null);
            }}
          />
        )}

        {loadState.status === 'loading' && <div className="placeholder">Loading…</div>}
        {loadState.status === 'initial' && !passwordFor && (
          <div className="placeholder">Select a document on the left to open it.</div>
        )}
        {loadState.status === 'ready' && current && (
          <Editor
            name={current}
            mode={mode}
            onModeChange={setMode}
            onSaved={refreshDocs}
            onRestored={async () => {
              refreshDocs();
              await open(current);
            }}
            onError={setError}
          />
        )}
      </main>
    </div>
  );
}

function PasswordPrompt(props: { name: string; onSubmit: (pw: string) => void; onCancel: () => void }) {
  const [pw, setPw] = useState('');
  return (
    <form
      className="password"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSubmit(pw);
      }}
    >
      <strong>🔒 {props.name} is password protected</strong>
      <input type="password" autoFocus placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} />
      <button type="submit">Open</button>
      <button type="button" onClick={props.onCancel}>
        Cancel
      </button>
    </form>
  );
}

function Editor(props: {
  name: string;
  mode: Mode;
  onModeChange: (m: Mode) => void;
  onSaved: () => void;
  onRestored: () => void;
  onError: (msg: string | null) => void;
}) {
  const { name, mode } = props;
  useViewportAutoFitScale('width');
  const tool = useInteractionTool();
  const setInteraction = useSetInteractionMode();
  const { undo, redo, canUndo, canRedo } = useUndoRedo();
  const { prepareDocument, downloadDocument } = useDocumentSaving();
  const [scale, , animateScale] = useViewportScale();
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  // Apply view/edit mode: view = read-only text, fillable forms; edit = everything editable.
  useEffect(() => {
    if (mode === 'view') setInteraction(TOOLS.readText, CONTENT_POLICY_PRESET.PDF_VIEWER);
    else setInteraction(TOOLS.select, CONTENT_POLICY_PRESET.PDF_EDITOR);
  }, [mode, name, setInteraction]);

  const save = useCallback(async () => {
    setSaving(true);
    props.onError(null);
    try {
      const bytes = await prepareDocument({ returnOriginalIfUnchanged: false });
      await saveDoc(name, bytes);
      setStatus(`Saved ${new Date().toLocaleTimeString()}`);
      props.onSaved();
    } catch (e) {
      props.onError(String(e));
    } finally {
      setSaving(false);
    }
  }, [name, prepareDocument, props]);

  const restore = async () => {
    if (!confirm(`Restore the original version of ${name}? Your saved edits will be lost.`)) return;
    try {
      await restoreDoc(name);
      props.onRestored();
    } catch (e) {
      props.onError(String(e));
    }
  };

  useHotkeys(
    useMemo(() => ({ 'Mod-z': undo, 'Shift-Mod-z': redo, 'Mod-y': redo, 'Mod-s': () => void save() }), [undo, redo, save])
  );

  return (
    <div className="editor">
      <div className="toolbar" role="toolbar">
        <strong className="title" title={name}>
          {name}
        </strong>

        <div className="group segmented">
          <button aria-pressed={mode === 'view'} onClick={() => props.onModeChange('view')}>
            View
          </button>
          <button aria-pressed={mode === 'edit'} onClick={() => props.onModeChange('edit')}>
            Edit
          </button>
        </div>

        {mode === 'edit' && (
          <div className="group">
            {EDIT_TOOLS.map((t) => (
              <button
                key={t.key}
                title={t.hint}
                aria-pressed={tool === TOOLS[t.key]}
                onClick={() => setInteraction(TOOLS[t.key])}
              >
                {t.label}
              </button>
            ))}
            <button disabled={!canUndo} onClick={undo} title="Undo (Ctrl+Z)">
              ↶ Undo
            </button>
            <button disabled={!canRedo} onClick={redo} title="Redo (Ctrl+Shift+Z)">
              ↷ Redo
            </button>
          </div>
        )}

        <div className="group">
          <button onClick={() => void animateScale(Math.max(0.5, scale / 1.25))} title="Zoom out">
            −
          </button>
          <span className="zoom">{Math.round(scale * 100)}%</span>
          <button onClick={() => void animateScale(Math.min(4, scale * 1.25))} title="Zoom in">
            +
          </button>
        </div>

        <div className="group right">
          {status && <span className="muted small">{status}</span>}
          <button className="primary" onClick={save} disabled={saving} title="Save to server (Ctrl+S)">
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button onClick={() => void downloadDocument()}>Download</button>
          <button onClick={restore} title="Restore the original file from the server backup">
            Restore original
          </button>
        </div>
      </div>

      <div className="viewport-host">
        <Viewport />
      </div>
    </div>
  );
}
