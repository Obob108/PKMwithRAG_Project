// Máy khách HTTP cho backend (đăng nhập, ghi chú, đồng bộ, hỏi đáp, SSE).
import { ApiError, NetworkError } from "./types.ts";
import type { Api, Folder, NoteStatus, RemoteEvent, RemoteNote, UpdateResult } from "./types.ts";
import type { GraphData } from "./graphModel.ts";

export interface Session {
  token: string;
  username: string;
  userId: number;
  /** "admin" → sau khi đăng nhập vào trang quản trị. Phiên cũ lưu trước khi có trường này coi như "user". */
  role?: "user" | "admin";
}
export interface PublicConfig {
  allow_registration: boolean;
  invite_required: boolean;
  /** Khác null = máy chủ bắt buộc giải hCaptcha khi đăng nhập/đăng ký. */
  hcaptcha_sitekey?: string | null;
}
export type LinkStatus = "suggested" | "accepted" | "rejected";
export interface RelatedItem {
  note_id: number;
  title: string;
  semantic_score: number | null;
  wiki: boolean;
  status: LinkStatus | null; // trạng thái phần gợi ý ngữ nghĩa; null nếu chỉ có [[wiki-link]]
}
export interface ExplainSide {
  chunk_id: number;
  heading: string;
  text: string;
}
export interface LinkExplanation {
  note_id: number;
  other_id: number;
  other_title: string;
  score: number; // cosine cao nhất giữa hai ghi chú
  n_pairs: number; // tổng số cặp đoạn vượt ngưỡng
  status: LinkStatus;
  pairs: { score: number; this: ExplainSide; other: ExplainSide }[];
}
export interface ChatSource {
  n: number;
  note_id: number;
  chunk_id: number;
  title: string;
  heading: string;
  via: string;
  score: number;
  vector_score: number;
  snippet: string;
}
export interface ChatReply {
  answer: string;
  sources: ChatSource[];
  session_id: string;
}
/** Một cuộc trò chuyện đã lưu (tiêu đề = câu hỏi đầu tiên). */
export interface ChatSessionInfo {
  session_id: string;
  title: string;
  messages: number;
  updated_at: string;
}
export interface StoredChatMsg {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources: ChatSource[];
  created_at: string;
}
export interface SearchHit {
  note_id: number;
  chunk_id: number;
  title: string;
  heading: string;
  snippet: string;
  score: number;
}

function isAbort(e: unknown): boolean {
  return (e as { name?: string } | null)?.name === "AbortError";
}

export function detailOf(body: unknown): string {
  const d = (body as { detail?: unknown } | null)?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => (x as { msg?: string }).msg ?? "").filter(Boolean).join("; ");
  return "";
}

async function safeJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function readError(res: Response): Promise<ApiError> {
  return new ApiError(res.status, detailOf(await safeJson(res)) || res.statusText || `HTTP ${res.status}`);
}

async function doFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (e) {
    if (isAbort(e)) throw e;
    throw new NetworkError(e instanceof Error ? e.message : String(e));
  }
}

// ---------------------------------------------------------------- xác thực (không cần token)
export async function getConfig(base = ""): Promise<PublicConfig> {
  const res = await doFetch(`${base}/api/config`, {});
  if (!res.ok) throw await readError(res);
  return (await res.json()) as PublicConfig;
}

async function sessionFromToken(base: string, token: string): Promise<Session> {
  const res = await doFetch(`${base}/api/me`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw await readError(res);
  const me = (await res.json()) as { id: number; username: string; role?: "user" | "admin" };
  return { token, username: me.username, userId: me.id, role: me.role === "admin" ? "admin" : "user" };
}

export async function login(base: string, username: string, password: string, captchaToken?: string): Promise<Session> {
  const form = new URLSearchParams({ username, password });
  if (captchaToken) form.set("captcha_token", captchaToken);
  const res = await doFetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  if (!res.ok) throw await readError(res);
  const { access_token } = (await res.json()) as { access_token: string };
  return sessionFromToken(base, access_token);
}

export async function register(base: string, username: string, email: string, password: string, inviteCode?: string,
                               captchaToken?: string): Promise<Session> {
  const res = await doFetch(`${base}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password, invite_code: inviteCode || null, captcha_token: captchaToken || null }),
  });
  if (!res.ok) throw await readError(res);
  const { access_token } = (await res.json()) as { access_token: string };
  return sessionFromToken(base, access_token);
}

/** Quên mật khẩu, bước 1: xin mã OTP gửi về email. Máy chủ luôn trả cùng một thông báo (không lộ email nào có tài khoản). */
export async function forgotPassword(base: string, email: string, captchaToken?: string): Promise<string> {
  const res = await doFetch(`${base}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, captcha_token: captchaToken || null }),
  });
  if (!res.ok) throw await readError(res);
  return ((await res.json()) as { detail: string }).detail;
}

/** Quên mật khẩu, bước 2: email + mã OTP + mật khẩu mới. Không tự đăng nhập; trả về tên đăng nhập để điền sẵn. */
export async function resetPassword(base: string, email: string, code: string, newPassword: string,
                                    captchaToken?: string): Promise<{ username: string }> {
  const res = await doFetch(`${base}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code, new_password: newPassword, captcha_token: captchaToken || null }),
  });
  if (!res.ok) throw await readError(res);
  return (await res.json()) as { username: string };
}

/** Chỉ nhận Gmail (khớp kiểm tra ở backend). */
export function isGmail(raw: string): boolean {
  const e = raw.trim().toLowerCase();
  return /^[a-z0-9](?:[a-z0-9._+-]{0,62}[a-z0-9])?@gmail\.com$/.test(e) && !e.includes("..");
}

// ---------------------------------------------------------------- quản trị (chỉ tài khoản admin)
export interface AdminUser {
  id: number;
  username: string;
  email: string | null;
  role: "user" | "admin";
  is_active: boolean;
  created_at: string;
  note_count: number;
  failed_count: number;
}
/** Ghi chú lập chỉ mục lỗi: máy chủ chỉ trả tiêu đề + thông báo lỗi, không trả nội dung. */
export interface FailedNote {
  id: number;
  title: string;
  error: string;
  source: string;
  updated_at: string;
  user_id: number;
  username: string;
}

async function adminCall<T>(base: string, token: string, method: string, path: string): Promise<T> {
  const res = await doFetch(`${base}/api/admin${path}`, { method, headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw await readError(res);
  return (await res.json()) as T;
}

export const adminApi = {
  users: (base: string, token: string) => adminCall<AdminUser[]>(base, token, "GET", "/users"),
  failedNotes: (base: string, token: string) => adminCall<FailedNote[]>(base, token, "GET", "/failed-notes"),
  setActive: (base: string, token: string, userId: number, active: boolean) =>
    adminCall<{ id: number; username: string; is_active: boolean }>(
      base, token, "POST", `/users/${userId}/${active ? "unlock" : "lock"}`),
};

// ---------------------------------------------------------------- SSE
export function parseSseBlock(block: string): { event: string; data: string } | null {
  let event = "message";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (!line || line.startsWith(":")) continue;
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
  }
  return data.length ? { event, data: data.join("\n") } : null;
}

// ---------------------------------------------------------------- API đã xác thực
export class HttpApi implements Api {
  base: string;
  deviceId: string;
  getToken: () => string | null;

  constructor(opts: { base?: string; deviceId: string; getToken: () => string | null }) {
    this.base = opts.base ?? "";
    this.deviceId = opts.deviceId;
    this.getToken = opts.getToken;
  }

  private request(method: string, path: string,
                  opts: { json?: unknown; form?: FormData; signal?: AbortSignal; accept?: string } = {}): Promise<Response> {
    const headers: Record<string, string> = { "X-Device-Id": this.deviceId };
    const token = this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (opts.accept) headers.Accept = opts.accept;
    let body: BodyInit | undefined;
    if (opts.json !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(opts.json);
    } else if (opts.form) body = opts.form;
    return doFetch(`${this.base}${path}`, { method, headers, body, signal: opts.signal });
  }

  private async json<T>(method: string, path: string, opts: { json?: unknown; form?: FormData } = {}): Promise<T> {
    const res = await this.request(method, path, opts);
    if (!res.ok) throw await readError(res);
    return (await res.json()) as T;
  }

  // --- giao diện Api của engine
  listNotes(): Promise<RemoteNote[]> {
    return this.json<RemoteNote[]>("GET", "/api/notes?full=true");
  }
  noteStatuses(): Promise<NoteStatus[]> {
    return this.json<NoteStatus[]>("GET", "/api/notes"); // không kèm nội dung: nhẹ hơn nhiều khi có hàng trăm ghi chú
  }
  async cursor(): Promise<number> {
    return (await this.json<{ cursor: number }>("GET", "/api/sync/changes")).cursor;
  }
  changes(since: number): Promise<{ cursor: number; events: RemoteEvent[] }> {
    return this.json("GET", `/api/sync/changes?since=${since}`);
  }
  async getNote(id: number): Promise<RemoteNote | null> {
    const res = await this.request("GET", `/api/notes/${id}`);
    if (res.status === 404) return null;
    if (!res.ok) throw await readError(res);
    return (await res.json()) as RemoteNote;
  }
  createNote(input: { title: string; content: string; client_id: string; folder_id?: number | null }): Promise<RemoteNote> {
    return this.json<RemoteNote>("POST", "/api/notes", { json: input });
  }
  async updateNote(id: number, input: { content: string; base_version: number; title?: string; folder_id?: number | null }): Promise<UpdateResult> {
    const res = await this.request("PUT", `/api/notes/${id}`, { json: input });
    if (res.ok) {
      const b = (await res.json()) as { result: "ok" | "merged" | "conflict"; note: RemoteNote };
      return { kind: "ok", result: b.result, note: b.note };
    }
    if (res.status === 404) return { kind: "notfound" };
    if (res.status === 409) return /tiêu đề/i.test(detailOf(await safeJson(res))) ? { kind: "title_taken" } : { kind: "bad_version" };
    throw await readError(res);
  }
  async deleteNote(id: number): Promise<void> {
    const res = await this.request("DELETE", `/api/notes/${id}`);
    if (!res.ok && res.status !== 404) throw await readError(res);
  }

  // --- thư mục
  listFolders(): Promise<Folder[]> {
    return this.json("GET", "/api/folders");
  }
  createFolder(name: string): Promise<Folder> {
    return this.json("POST", "/api/folders", { json: { name } });
  }
  renameFolder(id: number, name: string): Promise<Folder> {
    return this.json("PATCH", `/api/folders/${id}`, { json: { name } });
  }
  async deleteFolder(id: number): Promise<void> {
    const res = await this.request("DELETE", `/api/folders/${id}`);
    if (!res.ok && res.status !== 404) throw await readError(res);
  }

  // --- tính năng khác
  related(id: number, includeRejected = false): Promise<RelatedItem[]> {
    return this.json("GET", `/api/notes/${id}/related${includeRejected ? "?include_rejected=true" : ""}`);
  }
  /** Vì sao hai ghi chú được gợi ý: các cặp đoạn giống nhau nhất kèm điểm cosine. */
  explainLink(id: number, otherId: number, limit = 3): Promise<LinkExplanation> {
    return this.json("GET", `/api/notes/${id}/links/${otherId}/explain?limit=${limit}`);
  }
  /** Chấp nhận / bỏ qua gợi ý liên kết giữa hai ghi chú; "suggested" = hoàn tác. */
  setLinkStatus(id: number, otherId: number, status: LinkStatus): Promise<{ status: LinkStatus; score: number }> {
    return this.json("PUT", `/api/notes/${id}/links/${otherId}`, { json: { status } });
  }
  graph(minScore = 0): Promise<GraphData> {
    return this.json("GET", `/api/graph?min_score=${minScore}`);
  }
  search(q: string, limit = 10): Promise<SearchHit[]> {
    return this.json("GET", `/api/search?q=${encodeURIComponent(q)}&limit=${limit}`);
  }
  /** sessionId null = bắt đầu cuộc trò chuyện mới; máy chủ trả về session_id để hỏi tiếp. */
  chat(question: string, useGraph?: boolean, sessionId?: string | null): Promise<ChatReply> {
    return this.json("POST", "/api/chat", { json: { question, use_graph: useGraph ?? null, session_id: sessionId ?? null } });
  }
  chatSessions(): Promise<ChatSessionInfo[]> {
    return this.json("GET", "/api/chat/sessions");
  }
  chatSession(sessionId: string): Promise<StoredChatMsg[]> {
    return this.json("GET", `/api/chat/sessions/${encodeURIComponent(sessionId)}`);
  }
  async deleteChatSession(sessionId: string): Promise<void> {
    const res = await this.request("DELETE", `/api/chat/sessions/${encodeURIComponent(sessionId)}`);
    if (!res.ok && res.status !== 404) throw await readError(res);
  }
  upload(file: File, folderId: number | null = null): Promise<RemoteNote> {
    const form = new FormData();
    form.append("file", file);
    if (folderId !== null) form.append("folder_id", String(folderId));
    return this.json("POST", "/api/notes/upload", { form });
  }
  /** Ảnh đính kèm (dán/kéo thả vào ghi chú). Máy chủ có thể đổi tên nếu trùng; trả về tên cuối cùng. */
  uploadAttachment(file: Blob, name: string): Promise<{ name: string; mime: string; size: number }> {
    const form = new FormData();
    form.append("file", file, name);
    form.append("name", name);
    return this.json("POST", "/api/attachments", { form });
  }
  /** Ảnh đính kèm theo tên (kèm token; thẻ <img> không tự gửi header). */
  async fetchAttachment(name: string): Promise<Blob> {
    const res = await this.request("GET", `/api/attachments/file?name=${encodeURIComponent(name)}`);
    if (!res.ok) throw await readError(res);
    return await res.blob();
  }
  /** PDF gốc, tải bằng fetch có token rồi hiển thị bằng blob URL (iframe không gửi được header). */
  /** PDF đọc từ link: máy chủ tải hộ (trang gốc chặn nhúng/CORS), không lưu. */
  async fetchPdfLink(url: string): Promise<Blob> {
    const res = await this.request("GET", `/api/pdf-proxy?url=${encodeURIComponent(url)}`);
    if (!res.ok) throw await readError(res);
    try {
      return await res.blob();
    } catch (e) {
      if (isAbort(e)) throw e;
      // Đã có phản hồi nhưng luồng bị cắt giữa chừng (mạng chập chờn, proxy/VPN, phần mềm bắt tải file như IDM…)
      throw new NetworkError("Kết nối bị ngắt khi đang nhận file PDF" + (e instanceof Error && e.message ? ` (${e.message})` : ""));
    }
  }

  async fetchFile(id: number): Promise<Blob> {
    const res = await this.request("GET", `/api/notes/${id}/file`);
    if (!res.ok) throw await readError(res);
    return await res.blob();
  }

  /** Server-Sent Events qua fetch (EventSource không gửi được header Authorization). Trả về khi luồng đóng. */
  async streamEvents(since: number, onEvent: (ev: RemoteEvent) => Promise<void> | void, signal: AbortSignal): Promise<void> {
    const res = await this.request("GET", `/api/events?since=${since}`, { signal, accept: "text/event-stream" });
    if (!res.ok) throw await readError(res);
    if (!res.body) throw new NetworkError("Trình duyệt không hỗ trợ đọc luồng sự kiện");
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (;;) {
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch (e) {
        if (isAbort(e) || signal.aborted) return;
        throw new NetworkError(e instanceof Error ? e.message : String(e));
      }
      if (chunk.done) return;
      buf += dec.decode(chunk.value, { stream: true }).replace(/\r\n/g, "\n");
      let idx: number;
      while ((idx = buf.indexOf("\n\n")) >= 0) {
        const parsed = parseSseBlock(buf.slice(0, idx));
        buf = buf.slice(idx + 2);
        if (parsed && parsed.event === "note") await onEvent(JSON.parse(parsed.data) as RemoteEvent);
      }
    }
  }
}
