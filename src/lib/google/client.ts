"use client";

/**
 * Acesso ao Google Drive pelo navegador, só com a permissão drive.file:
 * a Baruque enxerga apenas os documentos que o autor escolher no seletor do Google.
 */

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
export const GOOGLE_PICKER_KEY = process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY ?? "";
export const GOOGLE_APP_ID = process.env.NEXT_PUBLIC_GOOGLE_APP_ID ?? "";
export const googleDocsEnabled = () => Boolean(GOOGLE_CLIENT_ID && GOOGLE_PICKER_KEY && GOOGLE_APP_ID);

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const TOKEN_KEY = "baruque.google.token";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type TokenResponse = { access_token?: string; expires_in?: number; error?: string; error_description?: string };
type TokenClient = { requestAccessToken: (o?: { prompt?: string }) => void };
type PickerDoc = { id: string; name: string };
type PickerData = { action: string; docs?: PickerDoc[] };
type PickerBuilder = {
  addView(v: unknown): PickerBuilder;
  setOAuthToken(t: string): PickerBuilder;
  setDeveloperKey(k: string): PickerBuilder;
  setAppId(id: string): PickerBuilder;
  setLocale(l: string): PickerBuilder;
  setTitle(t: string): PickerBuilder;
  setCallback(cb: (d: PickerData) => void): PickerBuilder;
  build(): { setVisible(v: boolean): void };
};
type GoogleNS = {
  accounts: {
    oauth2: {
      initTokenClient(c: {
        client_id: string;
        scope: string;
        callback: (r: TokenResponse) => void;
        error_callback?: (e: { type: string }) => void;
      }): TokenClient;
    };
  };
  picker: {
    DocsView: new (viewId: string) => { setMode(m: string): unknown };
    ViewId: { DOCUMENTS: string };
    DocsViewMode: { LIST: string };
    PickerBuilder: new () => PickerBuilder;
    Action: { PICKED: string; CANCEL: string };
  };
};
type Win = Window & { google?: GoogleNS; gapi?: { load(name: string, cb: () => void): void } };

const loaded = new Map<string, Promise<void>>();
function loadScript(src: string) {
  if (!loaded.has(src)) {
    loaded.set(
      src,
      new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = src;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => {
          loaded.delete(src);
          reject(new Error("Não foi possível carregar o Google. Verifique a conexão."));
        };
        document.head.appendChild(s);
      }),
    );
  }
  return loaded.get(src)!;
}

export function cachedToken(): string | null {
  try {
    const raw = sessionStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const { token, exp } = JSON.parse(raw) as { token: string; exp: number };
    return Date.now() < exp - 60_000 ? token : null;
  } catch {
    return null;
  }
}

/** Pede um token ao Google. Precisa partir de um clique, porque abre uma janelinha do Google. */
export async function requestToken(): Promise<string> {
  await loadScript("https://accounts.google.com/gsi/client");
  const g = (window as Win).google!;
  return new Promise((resolve, reject) => {
    const client = g.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: SCOPE,
      callback: (r) => {
        if (!r.access_token) return reject(new Error(r.error_description ?? "O Google não autorizou o acesso."));
        sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token: r.access_token, exp: Date.now() + (r.expires_in ?? 3600) * 1000 }));
        resolve(r.access_token);
      },
      error_callback: (e) =>
        reject(
          new Error(
            e.type === "popup_closed"
              ? "A janela do Google foi fechada antes de autorizar."
              : "A janela do Google foi bloqueada. Permita pop-ups para este site e tente de novo.",
          ),
        ),
    });
    client.requestAccessToken({ prompt: "" });
  });
}

/** Abre o seletor de arquivos do Google para o autor escolher o documento do manuscrito. */
export async function pickDocument(token: string): Promise<PickerDoc | null> {
  await loadScript("https://apis.google.com/js/api.js");
  const w = window as Win;
  await new Promise<void>((r) => w.gapi!.load("picker", r));
  const p = w.google!.picker;
  return new Promise((resolve) => {
    const view = new p.DocsView(p.ViewId.DOCUMENTS);
    view.setMode(p.DocsViewMode.LIST);
    new p.PickerBuilder()
      .addView(view)
      .setOAuthToken(token)
      .setDeveloperKey(GOOGLE_PICKER_KEY)
      .setAppId(GOOGLE_APP_ID)
      .setLocale("pt-BR")
      .setTitle("Escolha o documento do manuscrito")
      .setCallback((d) => {
        if (d.action === p.Action.PICKED && d.docs?.[0]) resolve({ id: d.docs[0].id, name: d.docs[0].name });
        else if (d.action === p.Action.CANCEL) resolve(null);
      })
      .build()
      .setVisible(true);
  });
}

export class GoogleAuthError extends Error {}

async function drive(token: string, path: string) {
  // no-store: nunca reaproveitar uma exportação antiga guardada pelo navegador
  const r = await fetch(`https://www.googleapis.com/drive/v3/${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (r.status === 401 || r.status === 403) {
    sessionStorage.removeItem(TOKEN_KEY);
    throw new GoogleAuthError("O Google pediu para autorizar de novo.");
  }
  if (r.status === 404) throw new Error("Documento não encontrado. Ele pode ter sido apagado ou você perdeu o acesso.");
  if (!r.ok) throw new Error(`O Google Drive respondeu ${r.status}.`);
  return r;
}

export async function getDocMeta(token: string, id: string) {
  const r = await drive(token, `files/${encodeURIComponent(id)}?fields=id,name,modifiedTime,mimeType`);
  return (await r.json()) as { id: string; name: string; modifiedTime: string; mimeType: string };
}

export async function exportDocx(token: string, id: string) {
  const r = await drive(token, `files/${encodeURIComponent(id)}/export?mimeType=${encodeURIComponent(DOCX)}`);
  return new File([await r.blob()], "manuscrito.docx", { type: DOCX });
}
