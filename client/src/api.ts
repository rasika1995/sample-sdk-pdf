export type DocInfo = { name: string; size: number; modified: string };

export async function listDocs(): Promise<DocInfo[]> {
  const res = await fetch('/api/docs');
  if (!res.ok) throw new Error(`List failed: ${res.status}`);
  return res.json();
}

export async function fetchDoc(name: string): Promise<Uint8Array> {
  const res = await fetch(`/api/docs/${encodeURIComponent(name)}`);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

export async function saveDoc(name: string, bytes: Uint8Array): Promise<void> {
  const res = await fetch(`/api/docs/${encodeURIComponent(name)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/pdf' },
    body: bytes as BodyInit,
  });
  if (!res.ok) throw new Error(`Save failed: ${res.status} ${await res.text()}`);
}

export async function restoreDoc(name: string): Promise<void> {
  const res = await fetch(`/api/docs/${encodeURIComponent(name)}/restore`, { method: 'POST' });
  if (!res.ok) throw new Error((await res.json()).error ?? `Restore failed: ${res.status}`);
}
