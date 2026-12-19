// Minimal Google Drive v3 client. With the drive.file scope the app only sees files it created.

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

export class AuthError extends Error {}

async function request(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    cache: 'no-store',
    headers: { ...init.headers, Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) throw new AuthError('Token expired');
  if (!res.ok) throw new Error(`Drive error ${res.status}: ${await res.text()}`);
  return res;
}

async function findFileId(token: string, name: string): Promise<string | null> {
  const q = encodeURIComponent(`name='${name}' and trashed=false`);
  const res = await request(token, `${API}?q=${q}&spaces=drive&fields=files(id)`);
  const { files } = (await res.json()) as { files: { id: string }[] };
  return files[0]?.id ?? null;
}

/** Creates the file if missing, otherwise overwrites its content. Returns the file id. */
export async function writeTextFile(token: string, name: string, content: string): Promise<string> {
  let id = await findFileId(token, name);
  if (!id) {
    const res = await request(token, `${API}?fields=id`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: 'text/plain' }),
    });
    id = ((await res.json()) as { id: string }).id;
  }
  await request(token, `${UPLOAD}/${id}?uploadType=media`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'text/plain' },
    body: content,
  });
  return id;
}

export async function readTextFile(token: string, id: string): Promise<string> {
  const res = await request(token, `${API}/${id}?alt=media`);
  return res.text();
}
