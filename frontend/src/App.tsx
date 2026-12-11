import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "./components/Icons.tsx";
import type { PointerEvent as RPointerEvent, ReactNode } from "react";
import AdminPage from "./components/AdminPage.tsx";
import AuthScreen from "./components/AuthScreen.tsx";
import { StatusBar, TabBar } from "./components/Chrome.tsx";
import Home from "./components/Home.tsx";
import type { TabView } from "./components/Chrome.tsx";
import EditorPane from "./components/EditorPane.tsx";
import GraphView from "./components/GraphView.tsx";
import PdfViewer from "./components/PdfViewer.tsx";
import { LeftSidebar, RightSidebar } from "./components/Sidebars.tsx";
import type { ChatMsg, ChatProps } from "./components/Sidebars.tsx";
import ChatBubble from "./components/ChatBubble.tsx";
import { DesktopIcons, OceanWallpaper, OsWindow, Splash, Taskbar, useSplash } from "./components/Desktop.tsx";
import type { DesktopItem } from "./components/Desktop.tsx";
import { Mascot } from "./components/PixelArt.tsx";
import { HttpApi } from "./lib/api.ts";
import type { ChatSessionInfo, StoredChatMsg } from "./lib/api.ts";
import { DEMO_SESSION, DemoApi, MemoryStore } from "./lib/demo.ts";
import { DEMO_NOTES, START_TITLE } from "./lib/demoData.ts";
import type { Session } from "./lib/api.ts";
import { SyncEngine } from "./lib/engine.ts";
import { deleteIdbStore, openIdbStore } from "./lib/idb.ts";
import { startLive } from "./lib/live.ts";
import type { LiveState } from "./lib/live.ts";
import {
  buildLinkIndex, extractOutline, extractTags, fold, fuzzyFilter, normalizePdfUrl, pdfLinkOf, pdfLinkProblem, renameWikiLinks, pdfTitleFromUrl, setPdfLink, wordCount,
} from "./lib/text.ts";
import { ApiError, NetworkError } from "./lib/types.ts";
import type { Folder, LocalNote } from "./lib/types.ts";
import { applyTheme, loadUi, saveUi } from "./lib/ui.ts";
import type { LeftTab, UiState } from "./lib/ui.ts";
import { uuid } from "./lib/uuid.ts";

const SESSION_KEY = "pkm.session";
const DEVICE_KEY = "pkm.device";

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}
function writeSession(s: Session | null): void {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // trình duyệt chặn bộ nhớ: phiên chỉ sống trong tab này
  }
}
function browserId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = uuid();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return uuid();
  }
}
// Mã thiết bị gửi lên máy chủ (X-Device-Id) để nhận ra sự kiện do CHÍNH MÌNH gây ra. Mỗi TAB một mã (mã trình
// duyệt + phần ngẫu nhiên theo lần mở trang): nếu dùng chung một mã cho mọi tab, tab B bỏ qua thay đổi của tab A
// vì tưởng là của mình, và chỉ thấy sau khi tải lại trang.
const TAB_DEVICE_ID = `${browserId().slice(0, 8)}-${uuid().slice(0, 8)}`;
function deviceId(): string {
  return TAB_DEVICE_ID;
}

/** "user": người dùng bấm Đăng xuất → xóa luôn bản sao ghi chú trên trình duyệt.
 *  "expired": phiên hết hạn / bị thu hồi → GIỮ bản sao (có thể còn thay đổi ngoại tuyến chưa gửi; đăng nhập lại sẽ gửi tiếp). */
type LogoutReason = "user" | "expired";

// ================================================================== vỏ: demo / đăng nhập → khởi động engine
type AuthMode = "login" | "register";

export default function App() {
  const [session, setSession] = useState<Session | null>(readSession);
  // Khách chưa đăng nhập vào thẳng bản demo; chỉ hiện màn đăng nhập khi họ bấm Đăng nhập / Đăng ký.
  const [auth, setAuth] = useState<AuthMode | null>(null);
  const login = (s: Session) => {
    writeSession(s);
    setAuth(null);
    setSession(s);
  };
  const logout = useCallback((reason: LogoutReason = "user") => {
    const uid = session?.userId;
    writeSession(null);
    setSession(null);
    setAuth("login");
    if (reason === "user" && uid != null) void deleteIdbStore(`pkm-${uid}`);
  }, [session]);
  // Tài khoản admin đăng nhập ở cùng màn hình nhưng vào thẳng trang quản trị (máy chủ vẫn tự kiểm tra quyền).
  if (session?.role === "admin") return <AdminPage key={session.userId} session={session} onLogout={logout} />;
  if (session) return <Boot key={session.userId} session={session} onLogout={logout} />;
  if (auth) return <AuthScreen key={auth} initialMode={auth} onLogin={login} onDemo={() => setAuth(null)} />;
  return <DemoBoot onAuth={setAuth} />;
}

/** Bản demo: cùng giao diện thật, dữ liệu mẫu nằm trong bộ nhớ trình duyệt, không gọi máy chủ. */
function DemoBoot({ onAuth }: { onAuth: (m: AuthMode) => void }) {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    const api = new DemoApi();
    const engine = new SyncEngine(api, new MemoryStore(), { deviceId: "demo", debounceMs: 400 });
    let cancelled = false;
    void engine.init().then(() => engine.catchUp()).then(() => {
      if (!cancelled) setLive({ engine, api, state: "live", wake: () => undefined });
    });
    return () => {
      cancelled = true;
      engine.dispose();
      setLive(null);
    };
  }, []);
  const splash = useSplash(live !== null);
  if (!live || splash) return <Splash text="Đang mở bản demo…" />;
  return <Workspace session={DEMO_SESSION} onLogout={() => onAuth("login")} live={live} demo={{ onAuth }} />;
}

function DemoBanner({ onAuth, onGuide, compact }: { onAuth: (m: AuthMode) => void; onGuide: () => void; compact: boolean }) {
  return (
    <div className="demo-banner" role="region" aria-label="Bản demo">
      <span className="demo-badge">Bản demo</span>
      <span className="demo-text">
        {compact
          ? `${DEMO_NOTES.length} ghi chú mẫu · thay đổi mất khi tải lại trang`
          : `Bạn đang dùng thử với ${DEMO_NOTES.length} ghi chú mẫu: thử Graph, gợi ý liên kết và hỏi đáp. Mọi thay đổi chỉ nằm trên trình duyệt này và mất khi tải lại trang.`}
      </span>
      <span className="demo-actions">
        {!compact && <button className="auth-link" onClick={onGuide}>Hướng dẫn</button>}
        <button onClick={() => onAuth("login")}>Đăng nhập</button>
        <button className="primary" onClick={() => onAuth("register")}>Đăng ký miễn phí</button>
      </span>
    </div>
  );
}

interface Live {
  engine: SyncEngine;
  api: HttpApi;
  state: LiveState;
  wake: () => void;
}

function Boot({ session, onLogout }: { session: Session; onLogout: (reason?: LogoutReason) => void }) {
  const [live, setLive] = useState<Live | null>(null);
  const [state, setState] = useState<LiveState>("connecting");
  const logoutRef = useRef(onLogout);
  logoutRef.current = onLogout;

  useEffect(() => {
    const dev = deviceId();
    const api = new HttpApi({ deviceId: dev, getToken: () => session.token });
    const store = openIdbStore(`pkm-${session.userId}`);
    const engine = new SyncEngine(api, store, { deviceId: dev });
    engine.onUnauthorized = () => logoutRef.current("expired");
    let handle: { stop(): void; wake(): void } | null = null;
    let cancelled = false;
    void engine.init().then(() => {
      if (cancelled) return;
      handle = startLive(engine, api, setState);
      setLive({ engine, api, state: "connecting", wake: () => handle?.wake() });
    });
    const onOnline = () => handle?.wake();
    window.addEventListener("online", onOnline);
    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      handle?.stop();
      engine.dispose();
      void engine.writes.finally(() => store.close?.()); // ghi nốt rồi đóng (để đăng xuất xóa được kho)
      setLive(null);
    };
  }, [session]);

  const splash = useSplash(live !== null);
  if (!live || splash) return <Splash text="Đang mở kho ghi chú…" />;
  return <Workspace session={session} onLogout={onLogout} live={{ ...live, state }} />;
}

// ================================================================== không gian làm việc
type Tab = { id: string; kind: "note" | "pdf" | "graph"; key?: string };
type Dialog = null | "switcher" | "palette" | "settings" | "upload" | "pdflink";

function uniqueTitle(notes: LocalNote[], base: string): string {
  const taken = new Set(notes.map((n) => fold(n.title)));
  if (!taken.has(fold(base))) return base;
  for (let i = 2; ; i++) if (!taken.has(fold(`${base} ${i}`))) return `${base} ${i}`;
}


function Workspace({ session, onLogout, live, demo }: {
  session: Session; onLogout: () => void; live: Live; demo?: { onAuth: (m: AuthMode) => void };
}) {
  const { engine, api } = live;
  const online = live.state === "live";
  const notes = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
  const folders = useSyncExternalStore(engine.subscribe, engine.getFolders);
  // Thanh bên phải luôn đóng khi vừa đăng nhập / mở ứng dụng; chỉ mở khi người dùng bấm, và giữ mở đến khi họ tự đóng.
  // Cửa sổ ghi chú luôn mở phóng to kín màn hình; người dùng vẫn bấm "Thu về" / "Thu nhỏ" được trong lúc dùng.
  const [ui, setUiState] = useState<UiState>(() => ({ ...loadUi(), rightOpen: false, winMax: true }));
  const setUi = useCallback((patch: Partial<UiState>) => setUiState((u) => ({ ...u, ...patch })), []);
  useEffect(() => {
    saveUi(ui);
    applyTheme(ui.theme);
  }, [ui]);

  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 799px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 799px)");
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const [tabs, setTabs] = useState<Tab[]>([]);
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const [activeId, setActiveId] = useState<string | null>(null); // tab ở khung trái (khung duy nhất khi không chia đôi)
  // Chia 2 màn hình: khung phải hiện tab rightId; focusPane = khung đang chọn (tab bar, thanh bên, phím tắt theo khung này).
  // Điện thoại không chia: chỉ hiện khung trái.
  const [split, setSplit] = useState(false);
  const [rightId, setRightId] = useState<string | null>(null);
  const [focusPane, setFocusPane] = useState<"left" | "right">("left");
  const splitOn = split && !narrow;
  const focusedId = splitOn && focusPane === "right" ? rightId : activeId;
  const paneRef = useRef({ splitOn, focusPane, activeId, rightId });
  paneRef.current = { splitOn, focusPane, activeId, rightId };
  const [dialog, setDialog] = useState<Dialog>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [jump, setJump] = useState<{ line: number; nonce: number } | null>(null);
  // Khung PDF-từ-link: các ghi chú người dùng đã ẩn khung, và lệnh từ nút PDF trên thanh công cụ chung
  const [pdfHidden, setPdfHidden] = useState<ReadonlySet<string>>(() => new Set());
  const [pdfCmd, setPdfCmd] = useState<{ key: string; n: number }>({ key: "", n: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatSessions, setChatSessions] = useState<ChatSessionInfo[]>([]);
  const chatId = useRef(1);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadFolder = useRef<number | null>(null); // thư mục đích của lần tải lên kế tiếp
  const [uploadChoice, setUploadChoice] = useState<number | null>(null);

  const byKey = useMemo(() => new Map(notes.map((n) => [n.key, n])), [notes]);
  const linkIndex = useMemo(() => buildLinkIndex(notes), [notes]);
  const noteTags = useMemo(() => new Map(notes.map((n) => [n.key, extractTags(n.content)])), [notes]);
  const tagCounts = useMemo(() => {
    const c = new Map<string, number>();
    for (const tags of noteTags.values()) for (const t of tags) c.set(t, (c.get(t) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [noteTags]);

  const [linkRev, setLinkRev] = useState(0); // tăng khi người dùng ✓/✗ gợi ý → graph tải lại
  const toastTimer = useRef<number | undefined>(undefined);
  const flash = useCallback((msg: string, ms = 4000) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }, []);

  // Đóng tab của ghi chú đã bị xóa (kể cả xóa từ thiết bị khác).
  useEffect(() => {
    setTabs((ts) => {
      const kept = ts.filter((t) => !t.key || byKey.has(t.key));
      return kept.length === ts.length ? ts : kept;
    });
  }, [byKey]);
  useEffect(() => {
    const ids = new Set(tabs.map((t) => t.id));
    const rightOk = rightId !== null && ids.has(rightId);
    if (rightId !== null && !rightOk) setRightId(null); // tab bên phải bị đóng: khung phải trống, chờ chọn ghi chú khác
    if (activeId && !ids.has(activeId)) {
      const cand = [...tabs].reverse().find((t) => t.id !== rightId);
      if (cand) setActiveId(cand.id);
      else if (rightOk) { setActiveId(rightId); setRightId(null); setFocusPane("left"); } // dồn tab bên phải sang trái
      else setActiveId(null);
    }
  }, [tabs, activeId, rightId]);

  // Theo dõi trạng thái lập chỉ mục của các ghi chú vừa lưu.
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const activeKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!online) return;
    // tab đang ẩn (mở nhiều tab) thì không hỏi: mỗi tab hỏi riêng sẽ nhân số request lên
    const t = window.setInterval(() => { if (!document.hidden) void engine.refreshStatuses(); }, 4000);
    return () => window.clearInterval(t);
  }, [engine, online]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (!demo && engine.pendingCount() > 0) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [engine, demo]);

  // ---------------------------------------------------------------- mở / tạo
  /** Hiện một tab đã mở: đang chia đôi thì vào khung đang chọn; tab đã nằm ở khung kia thì chỉ chuyển sang khung đó. */
  const showTab = useCallback((id: string) => {
    const s = paneRef.current;
    if (!s.splitOn) return setActiveId(id);
    if (id === s.activeId) return setFocusPane("left");
    if (id === s.rightId) return setFocusPane("right");
    if (s.focusPane === "right" || !s.activeId) {
      if (!s.activeId) { setActiveId(id); setFocusPane("left"); } // khung trái đang trống thì lấp khung trái trước
      else setRightId(id);
    } else setActiveId(id);
  }, []);
  const activate = useCallback((tab: Tab) => {
    setTabs((ts) => (ts.some((t) => t.id === tab.id) ? ts : [...ts, tab]));
    showTab(tab.id);
    if (window.matchMedia("(max-width: 799px)").matches) setUiState((u) => ({ ...u, leftOpen: false, rightOpen: false }));
  }, [showTab]);
  /** Chuyển sang tab kế tiếp (dir = 1) / trước đó (dir = -1) trong khung đang chọn; bỏ qua tab đang hiện ở khung kia. */
  const cycleTab = useCallback((dir: 1 | -1) => {
    const s = paneRef.current;
    const inRight = s.splitOn && s.focusPane === "right";
    const cur = inRight ? s.rightId : s.activeId;
    const other = s.splitOn ? (inRight ? s.activeId : s.rightId) : null;
    const pool = tabsRef.current.filter((t) => t.id !== other);
    if (pool.length === 0) return;
    const i = pool.findIndex((t) => t.id === cur);
    const next = i < 0 ? pool[dir > 0 ? 0 : pool.length - 1] : pool[(i + dir + pool.length) % pool.length];
    if (next.id === cur) return;
    if (inRight) setRightId(next.id);
    else setActiveId(next.id);
  }, []);
  /** Mở ghi chú ở khung bên cạnh (bật chia đôi nếu đang tắt). */
  const openBeside = useCallback((key: string) => {
    const id = `note:${key}`;
    setTabs((ts) => (ts.some((t) => t.id === id) ? ts : [...ts, { id, kind: "note", key }]));
    const s = paneRef.current;
    setSplit(true);
    setFocusPane("right");
    if (id !== s.activeId) return setRightId(id);
    // ghi chú đang ở khung trái: chuyển nó sang phải, khung trái lấy tab mở gần nhất khác (không có thì giữ nguyên)
    const cand = [...tabsRef.current].reverse().find((t) => t.id !== id && t.id !== s.rightId) ?? tabsRef.current.find((t) => t.id === s.rightId);
    if (cand) { setActiveId(cand.id); setRightId(id); }
    else setRightId(null);
  }, []);
  const toggleSplit = useCallback(() => {
    const s = paneRef.current;
    if (split) {
      setActiveId(s.splitOn && s.focusPane === "right" && s.rightId ? s.rightId : s.activeId);
      setRightId(null);
      setFocusPane("left");
      setSplit(false);
      return;
    }
    // bật: khung phải lấy tab mở gần nhất khác tab hiện tại; không có thì để trống và chọn sẵn khung phải
    const other = [...tabsRef.current].reverse().find((t) => t.id !== s.activeId);
    setRightId(other?.id ?? null);
    setFocusPane(other || !s.activeId ? "left" : "right");
    setSplit(true);
  }, [split]);
  const openKey = useCallback((key: string) => activate({ id: `note:${key}`, kind: "note", key }), [activate]);
  const openPdf = useCallback((key: string) => activate({ id: `pdf:${key}`, kind: "pdf", key }), [activate]);
  const openGraph = useCallback(() => activate({ id: "graph", kind: "graph" }), [activate]);
  const openId = useCallback(async (id: number) => {
    let key = engine.keyById(id);
    if (!key) {
      try {
        key = await engine.adoptRemote(id);
      } catch {
        key = null;
      }
    }
    if (key) openKey(key);
    else flash("Không tìm thấy ghi chú này");
  }, [engine, openKey, flash]);
  const openPdfById = useCallback((id: number) => {
    const key = engine.keyById(id);
    if (key) openPdf(key);
  }, [engine, openPdf]);

  // ---------------------------------------------------------------- ảnh đính kèm
  // Bộ nhớ đệm URL ảnh theo tên: chế độ chia đôi vẽ lại mỗi lần gõ phím, không được tải lại ảnh mỗi lần.
  const imageCache = useRef(new Map<string, Promise<string>>());
  useEffect(() => {
    const cache = imageCache.current;
    return () => {
      for (const pr of cache.values()) pr.then((u) => URL.revokeObjectURL(u)).catch(() => undefined);
      cache.clear();
    };
  }, []);
  const loadImage = useCallback((name: string): Promise<string> => {
    const cache = imageCache.current;
    let pr = cache.get(name);
    if (!pr) {
      pr = api.fetchAttachment(name).then((b) => URL.createObjectURL(b));
      pr.catch(() => cache.delete(name)); // lỗi (mất mạng...): lần sau thử lại
      cache.set(name, pr);
    }
    return pr;
  }, [api]);
  const loadPdfLink = useCallback((url: string) => api.fetchPdfLink(url), [api]);
  const uploadImage = useCallback(async (file: File, suggestedName: string): Promise<string> => {
    try {
      const r = await api.uploadAttachment(file, suggestedName);
      imageCache.current.set(r.name, Promise.resolve(URL.createObjectURL(file))); // hiện ngay, không cần tải lại
      return r.name;
    } catch (e) {
      flash(e instanceof NetworkError ? "Cần kết nối máy chủ để dán ảnh." : e instanceof ApiError ? e.detail : "Không tải được ảnh lên.");
      throw e;
    }
  }, [api, flash]);

  const newNote = useCallback((title?: string, content = "", folderId: number | null = null) => {
    const n = engine.create(uniqueTitle(notesRef.current, title?.trim() || "Chưa đặt tên"), content, folderId);
    openKey(n.key);
    return n;
  }, [engine, openKey]);

  const openTitle = useCallback((title: string) => {
    const key = linkIndex.titleToKey.get(fold(title));
    if (key) openKey(key);
    else newNote(title);
  }, [linkIndex, openKey, newNote]);

  const closeTab = useCallback((id: string) => setTabs((ts) => ts.filter((t) => t.id !== id)), []);

  const deleteNote = useCallback((key: string) => {
    engine.remove(key);
    setTabs((ts) => ts.filter((t) => t.key !== key));
  }, [engine]);

  // Đổi tên ghi chú: cập nhật mọi [[liên kết]] trỏ tới tên cũ (như Obsidian).
  const renamed = useCallback((key: string, oldTitle: string, newTitle: string) => {
    // Tên mới trùng ghi chú khác (kể cả chỉ khác hoa thường / dấu): giữ tên cũ. Nếu không, [[Tên cũ]] ở các ghi chú
    // khác sẽ bị đổi sang trỏ vào ghi chú kia, rồi máy chủ từ chối tên trùng -> liên kết hỏng.
    if (fold(newTitle.trim()) !== fold(oldTitle.trim()) &&
        notesRef.current.some((x) => x.key !== key && !x.deleted && fold(x.title) === fold(newTitle.trim()))) {
      engine.edit(key, { title: oldTitle });
      flash(`Đã có ghi chú tên “${newTitle.trim()}”, giữ tên cũ “${oldTitle}”`);
      return;
    }
    let changed = 0;
    for (const n of notesRef.current) {
      if (n.key === key || n.deleted) continue;
      const next = renameWikiLinks(n.content, oldTitle, newTitle);
      if (next !== n.content) {
        engine.edit(n.key, { content: next });
        changed++;
      }
    }
    if (changed) flash(`Đã cập nhật liên kết trong ${changed} ghi chú`);
  }, [engine, flash]);

  /** Đổi tên từ thanh bên (sửa tại chỗ): như sửa ô tiêu đề trong trình soạn thảo, kèm cập nhật [[liên kết]]. */
  const renameNote = useCallback((key: string, title: string) => {
    const n = notesRef.current.find((x) => x.key === key);
    const t = title.trim();
    if (!n || !t || t === n.title) return;
    engine.edit(key, { title: t });
    renamed(key, n.title, t);
  }, [engine, renamed]);

  // ---------------------------------------------------------------- tải lên
  const upload = useCallback(async (files: FileList | File[]) => {
    let last: string | null = null;
    const list = Array.from(files);
    const failed: string[] = [];
    for (const f of list) {
      try {
        const r = await api.upload(f, uploadFolder.current);
        last = await engine.adoptRemote(r.id);
      } catch (e) {
        failed.push(e instanceof ApiError ? `${f.name} (${e.detail})` : e instanceof NetworkError ? `${f.name} (mất mạng)` : `${f.name} (lỗi)`);
      }
    }
    if (last) openKey(last);
    // Một thông báo tổng kết: trước đây thông báo "Đã tải lên" ghi đè mất lỗi của các file hỏng.
    const ok = list.length - failed.length;
    if (failed.length === 0) flash(`Đã tải lên ${ok} file. Hệ thống đang lập chỉ mục và tự tìm liên kết…`);
    else flash(`Tải lên ${ok}/${list.length} file. Lỗi: ${failed.join("; ")}`, 12000);
  }, [api, engine, openKey, flash]);

  /** folderId: undefined = hỏi người dùng chọn thư mục (nếu có thư mục), null/số = tải thẳng vào đó. */
  const requestUpload = useCallback((folderId?: number | null) => {
    if (folderId === undefined && engine.getFolders().length > 0) {
      const active = notesRef.current.find((n) => n.key === activeKeyRef.current);
      setUploadChoice(active?.folder_id ?? null);
      setDialog("upload");
      return;
    }
    uploadFolder.current = folderId ?? null;
    fileInput.current?.click();
  }, [engine]);

  const dropFiles = useCallback((files: FileList, folderId: number | null) => {
    uploadFolder.current = folderId;
    void upload(Array.from(files));
  }, [upload]);

  // ---------------------------------------------------------------- thư mục
  const folderError = (e: unknown): string =>
    e instanceof ApiError ? e.detail : e instanceof NetworkError ? "Cần kết nối mạng để quản lý thư mục" : "Có lỗi xảy ra";
  /** Tạo thư mục; lỗi (mất mạng, trùng tên...) thì báo bằng thông báo nổi và trả về null. */
  const createFolder = useCallback(async (name: string): Promise<Folder | null> => {
    try {
      const f = await engine.createFolder(name);
      setUiState((u) => ({ ...u, collapsedFolders: u.collapsedFolders.filter((x) => x !== f.id) }));
      return f;
    } catch (e) {
      flash(folderError(e));
      return null;
    }
  }, [engine, flash]);
  // Thư mục mới (thanh công cụ / chuột phải ở thanh Tệp): tạo ngay "Thư mục mới" (trùng thì "Thư mục mới 2"...),
  // mở thanh Tệp và cho sửa tên tại chỗ. Enter lưu, Esc giữ tên mặc định.
  const [editingFolder, setEditingFolder] = useState<number | null>(null);
  const creatingFolder = useRef(false);
  const newFolder = useCallback(async () => {
    if (creatingFolder.current) return;
    creatingFolder.current = true;
    const taken = new Set(engine.getFolders().map((f) => fold(f.name)));
    let name = "Thư mục mới";
    for (let i = 2; taken.has(fold(name)); i++) name = `Thư mục mới ${i}`;
    const f = await createFolder(name);
    creatingFolder.current = false;
    if (!f) return;
    setUiState((u) => ({ ...u, leftOpen: true, leftTab: "files" }));
    setEditingFolder(f.id);
  }, [engine, createFolder]);
  const renameFolder = useCallback(async (id: number, name: string): Promise<string | null> => {
    try {
      await engine.renameFolder(id, name);
      return null;
    } catch (e) {
      return folderError(e);
    }
  }, [engine]);
  const deleteFolder = useCallback((f: Folder, count: number) => {
    const msg = count > 0
      ? `Xóa thư mục “${f.name}”?\n${count} ghi chú bên trong sẽ được chuyển ra ngoài, KHÔNG bị xóa.`
      : `Xóa thư mục trống “${f.name}”?`;
    if (!confirm(msg)) return;
    engine.deleteFolder(f.id)
      .then(() => flash(count > 0 ? `Đã xóa thư mục, ${count} ghi chú đã chuyển ra ngoài` : "Đã xóa thư mục"))
      .catch((e) => flash(folderError(e)));
  }, [engine, flash]);
  const moveNote = useCallback((key: string, folderId: number | null) => {
    engine.move(key, folderId);
  }, [engine]);
  const toggleFolder = useCallback((id: number) => {
    setUiState((u) => ({
      ...u,
      collapsedFolders: u.collapsedFolders.includes(id) ? u.collapsedFolders.filter((x) => x !== id) : [...u.collapsedFolders, id],
    }));
  }, []);

  // ---------------------------------------------------------------- hỏi đáp (+ lịch sử lưu trên máy chủ)
  const toChatMsgs = (rows: StoredChatMsg[]): ChatMsg[] =>
    rows.map((r) => ({ id: chatId.current++, role: r.role, text: r.content, sources: r.sources }));

  const refreshChatSessions = useCallback(async () => {
    if (demo) return;
    try {
      setChatSessions(await api.chatSessions());
    } catch {
      // ngoại tuyến: giữ danh sách cũ
    }
  }, [api, demo]);

  const openChatSession = useCallback(async (sid: string) => {
    try {
      const rows = await api.chatSession(sid);
      setChat(toChatMsgs(rows));
      setUi({ chatSessionId: sid });
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        setChat([]);
        setUi({ chatSessionId: null }); // phiên đã bị xóa hoặc của tài khoản khác
      } else {
        flash("Không tải được cuộc trò chuyện (cần kết nối máy chủ)");
      }
    }
  }, [api, setUi]); // eslint-disable-line react-hooks/exhaustive-deps

  const newChat = useCallback(() => {
    setChat([]);
    setUi({ chatSessionId: null });
  }, [setUi]);

  const deleteChatSession = useCallback(async (sid: string) => {
    try {
      await api.deleteChatSession(sid);
      if (ui.chatSessionId === sid) newChat();
      await refreshChatSessions();
    } catch {
      flash("Không xóa được cuộc trò chuyện (cần kết nối máy chủ)");
    }
  }, [api, ui.chatSessionId, newChat, refreshChatSessions]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mở lại cuộc trò chuyện dang dở khi vào ứng dụng / có mạng trở lại.
  const chatLoaded = useRef(false);
  useEffect(() => {
    if (demo || !online || chatLoaded.current) return;
    chatLoaded.current = true;
    void refreshChatSessions();
    if (ui.chatSessionId) void openChatSession(ui.chatSessionId);
  }, [demo, online]); // eslint-disable-line react-hooks/exhaustive-deps

  const ask = useCallback(async (q: string) => {
    setChat((m) => [...m, { id: chatId.current++, role: "user", text: q }]);
    setChatBusy(true);
    try {
      const r = await api.chat(q, ui.chatUseGraph, demo ? null : ui.chatSessionId);
      setChat((m) => [...m, { id: chatId.current++, role: "assistant", text: r.answer, sources: r.sources }]);
      if (!demo) {
        setUi({ chatSessionId: r.session_id });
        void refreshChatSessions();
      }
    } catch (e) {
      const text = e instanceof ApiError ? e.detail : "Không kết nối được máy chủ";
      setChat((m) => [...m, { id: chatId.current++, role: "error", text }]);
    } finally {
      setChatBusy(false);
    }
  }, [api, ui.chatUseGraph, ui.chatSessionId, demo, setUi, refreshChatSessions]);

  // ---------------------------------------------------------------- dẫn xuất cho giao diện
  const active = tabs.find((t) => t.id === focusedId) ?? null; // tab của khung đang chọn
  activeKeyRef.current = active?.key ?? null;
  const activeNote = active?.key ? byKey.get(active.key) ?? null : null;
  const noteForPanels = active?.kind === "note" ? activeNote : null;
  const tabViews: TabView[] = tabs.map((t) => {
    const n = t.key ? byKey.get(t.key) : undefined;
    const title = t.kind === "graph" ? "Graph view" : t.kind === "pdf" ? `PDF · ${n?.title ?? ""}` : n?.title ?? "";
    return { id: t.id, kind: t.kind, title, dirty: !!n && (n.dirty || n.id === null), conflict: !!n?.has_conflict };
  });
  const outline = useMemo(() => (noteForPanels ? extractOutline(noteForPanels.content) : []), [noteForPanels?.content]); // eslint-disable-line react-hooks/exhaustive-deps
  const graphKey = `${linkRev}:${notes.length}:${notes.filter((n) => n.status === "ready").length}:${notes.reduce((s, n) => s + n.base_version, 0)}`;
  const graphOpen = tabs.some((t) => t.kind === "graph");

  const toggleMode = useCallback(() => setUi({ mode: ui.mode === "read" ? "edit" : "read" }), [ui.mode, setUi]);
  const syncNow = useCallback(() => {
    live.wake();
    void engine.syncAll();
  }, [live, engine]);
  const openChat = useCallback(() => setUi({ chatOpen: true }), [setUi]);

  // Đăng xuất (menu Bắt đầu, cài đặt): còn thay đổi chưa đồng bộ thì hỏi lại trước, vì đăng xuất xóa bản lưu trên trình duyệt.
  const logoutChecked = useCallback(() => {
    const pending = engine.pendingCount();
    if (demo || pending === 0 || confirm(
      `Còn ${pending} thay đổi chưa đồng bộ lên máy chủ. Đăng xuất sẽ xóa bản lưu trên trình duyệt này và MẤT các thay đổi đó. Vẫn đăng xuất?`,
    )) onLogout();
  }, [engine, demo, onLogout]);
  const commands = useMemo(() => [
    { name: "Ghi chú mới", hint: "Ctrl+N", group: "Ghi chú", run: () => newNote() },
    { name: "Mở nhanh ghi chú", hint: "Ctrl+O", run: () => setDialog("switcher") },
    { name: "Mở Graph view", hint: "Ctrl+G", run: openGraph },
    { name: "Tab tiếp theo", hint: "Ctrl+Alt+→", run: () => cycleTab(1) },
    { name: "Tab trước đó", hint: "Ctrl+Alt+←", run: () => cycleTab(-1) },
    { name: "Tìm kiếm trong tất cả ghi chú", hint: "", run: () => setUi({ leftOpen: true, leftTab: "search" as LeftTab }) },
    { name: "Tải lên file .md / .pdf", hint: "", group: "Thêm & hỏi", run: () => requestUpload() },
    { name: "Ghi chú mới đọc PDF từ link (không lưu file)", hint: "", run: () => setDialog("pdflink") },
    { name: "Hỏi đáp trên ghi chú", hint: "", run: openChat },
    { name: "Chuyển chế độ chỉnh sửa / xem", hint: "Ctrl+E", group: "Hiển thị", run: toggleMode },
    { name: "Chế độ chia đôi (soạn + xem)", hint: "", run: () => setUi({ mode: "split" }) },
    ...(narrow ? [] : [{ name: split ? "Tắt chia đôi màn hình" : "Chia đôi màn hình (2 ghi chú cạnh nhau)", hint: "Ctrl+\\", run: toggleSplit }]),
    { name: "Bật/tắt thanh bên trái", hint: "", run: () => setUi({ leftOpen: !ui.leftOpen }) },
    { name: ui.fileSort === "recent" ? "Sắp xếp ghi chú: A–Z" : "Sắp xếp ghi chú: mới nhất trước", hint: "",
      run: () => setUi({ fileSort: ui.fileSort === "recent" ? "name" : "recent" }) },
    { name: "Bật/tắt thanh bên phải", hint: "", run: () => setUi({ rightOpen: !ui.rightOpen }) },
    { name: ui.theme === "dark" ? "Chuyển giao diện sáng" : "Chuyển giao diện tối", hint: "", run: () => setUi({ theme: ui.theme === "dark" ? "light" : "dark" }) },
    { name: "Đồng bộ ngay", hint: "", group: "Hệ thống", run: syncNow },
    { name: "Cài đặt", hint: "Ctrl+,", run: () => setDialog("settings") },
    { name: demo ? "Đăng nhập / Đăng ký" : "Đăng xuất", hint: "", danger: !demo, run: logoutChecked },
  ], [newNote, openGraph, toggleMode, openChat, setUi, syncNow, ui.leftOpen, ui.rightOpen, ui.theme, ui.fileSort, logoutChecked, requestUpload, demo, narrow, split, toggleSplit, cycleTab]);

  // ---------------------------------------------------------------- phím tắt
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === "Escape") return setDialog(null);
      // Chuyển tab: Ctrl+Tab / Ctrl+Shift+Tab (trình duyệt thường giữ tổ hợp này cho tab của nó, trang không nhận được;
      // cửa sổ PWA cài đặt thì có thể nhận). Luôn có phím thay thế: Ctrl+Alt+→ / ← và Ctrl+PageDown / PageUp.
      if (e.ctrlKey && !e.metaKey && !e.altKey && e.key === "Tab") {
        e.preventDefault();
        return cycleTab(e.shiftKey ? -1 : 1);
      }
      if (e.ctrlKey && e.altKey && !e.shiftKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        return cycleTab(e.key === "ArrowRight" ? 1 : -1);
      }
      if (e.ctrlKey && !e.altKey && !e.shiftKey && (e.key === "PageDown" || e.key === "PageUp")) {
        e.preventDefault();
        return cycleTab(e.key === "PageDown" ? 1 : -1);
      }
      if (!mod || e.altKey) return;
      const k = e.key.toLowerCase();
      const act: Record<string, () => void> = {
        n: () => newNote(), o: () => setDialog("switcher"), p: () => setDialog("palette"),
        g: openGraph, e: toggleMode, ",": () => setDialog("settings"),
        "\\": () => { if (!narrow) toggleSplit(); },
      };
      if (act[k]) {
        e.preventDefault();
        act[k]();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [newNote, openGraph, toggleMode, toggleSplit, narrow, cycleTab]);

  // ---------------------------------------------------------------- kéo đổi độ rộng sidebar
  const drag = (side: "left" | "right") => (e: RPointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const start = side === "left" ? ui.leftW : ui.rightW;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const w = Math.min(520, Math.max(200, start + (side === "left" ? dx : -dx)));
      setUiState((u) => ({ ...u, [side === "left" ? "leftW" : "rightW"]: w }));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // ---------------------------------------------------------------- chia 2 màn hình: vị trí 2 khung + kéo thanh giữa
  const contentRef = useRef<HTMLDivElement>(null);
  const paneStyle = (side: "left" | "right") => (side === "left"
    ? { right: `calc(${(1 - ui.splitRatio) * 100}% + 3px)` }
    : { left: `calc(${ui.splitRatio * 100}% + 3px)` });
  const dragSplit = (e: RPointerEvent<HTMLDivElement>) => {
    const box = contentRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId); // vẫn nhận sự kiện khi rê qua khung PDF (iframe)
    el.classList.add("dragging");
    const move = (ev: PointerEvent) => {
      const r = Math.min(0.8, Math.max(0.2, (ev.clientX - box.left) / box.width));
      setUiState((u) => ({ ...u, splitRatio: Math.round(r * 1000) / 1000 }));
    };
    const up = () => {
      el.classList.remove("dragging");
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  const leftEl = ui.leftOpen && (
    <LeftSidebar
      notes={notes} activeKey={active?.key ?? null} tab={ui.leftTab} setTab={(t) => setUi({ leftTab: t })}
      noteTags={noteTags} tagCounts={tagCounts} tagFilter={tagFilter} setTagFilter={setTagFilter}
      api={api} online={online} onOpenKey={openKey} onOpenId={(id) => void openId(id)}
      onNew={(folderId) => newNote(undefined, "", folderId ?? null)} onUpload={requestUpload}
      folders={folders} collapsed={ui.collapsedFolders} onToggleFolder={toggleFolder} onMove={moveNote}
      onDropFiles={dropFiles} onCreateFolder={() => void newFolder()} onRenameFolder={renameFolder} onDeleteFolder={deleteFolder}
      editingFolder={editingFolder} setEditingFolder={setEditingFolder}
      sort={ui.fileSort} setSort={(s) => setUi({ fileSort: s })}
      onRenameNote={renameNote} onDeleteNote={deleteNote} onOpenBeside={narrow ? undefined : openBeside}
    />
  );
  const chatProps: ChatProps = {
    messages: chat, busy: chatBusy, useGraph: ui.chatUseGraph, setUseGraph: (b) => setUi({ chatUseGraph: b }),
    onAsk: (q) => void ask(q), onClear: newChat,
    history: demo ? null : {
      sessions: chatSessions, current: ui.chatSessionId,
      onOpen: (sid) => void openChatSession(sid), onDelete: (sid) => void deleteChatSession(sid),
    },
  };
  const rightEl = ui.rightOpen && (
    <RightSidebar
      tab={ui.rightTab} setTab={(t) => setUi({ rightTab: t })} note={noteForPanels} notes={notes} linkIndex={linkIndex}
      api={api} online={online} keyById={(id) => engine.keyById(id)} onOpenKey={openKey} onOpenId={(id) => void openId(id)}
      onCreateTitle={(t) => newNote(t)} outline={outline}
      onLinksChanged={() => setLinkRev((r) => r + 1)} onError={flash}
      onJump={(line) => { if (ui.mode === "read") setUi({ mode: "split" }); setJump({ line, nonce: Date.now() }); }}
    />
  );

  const openGuide = () => {
    const n = notes.find((x) => x.title === START_TITLE);
    if (n) openKey(n.key);
  };
  const activePdfUrl = noteForPanels ? pdfLinkOf(noteForPanels.content) : null;
  const pdfOpen = !!activePdfUrl && !pdfHidden.has(noteForPanels!.key);
  const pdfTool = () => {
    if (noteForPanels) setPdfCmd((c) => ({ key: noteForPanels.key, n: c.n + 1 }));
  };
  const showPdfFor = (key: string, show: boolean) => setPdfHidden((prev) => {
    if (show !== prev.has(key)) return prev;
    const next = new Set(prev);
    if (show) next.delete(key); else next.add(key);
    return next;
  });
  // Thanh công cụ DUY NHẤT: cạnh ô "Địa chỉ" (máy tính) hoặc cuối thanh tab (điện thoại, không có ô Địa chỉ).
  // Thanh bên trái chỉ còn danh mục ghi chú.
  const addressTools = (
    <>
      <button className="tool-btn" title="Ghi chú mới (Ctrl+N)" aria-label="Ghi chú mới" onClick={() => newNote()}><Icon name="new" /></button>
      <button className="tool-btn" title="Thư mục mới" aria-label="Thư mục mới" onClick={() => void newFolder()}><Icon name="folderPlus" /></button>
      <button className="tool-btn" title="Mở nhanh (Ctrl+O)" aria-label="Mở nhanh" onClick={() => setDialog("switcher")}><Icon name="search" /></button>
      <button className={"tool-btn" + (active?.kind === "graph" ? " active" : "")} title="Graph view (Ctrl+G)" aria-label="Graph view" onClick={openGraph}><Icon name="graph" /></button>
      <button className="tool-btn" title="Tải lên file .md / .pdf" aria-label="Tải lên" onClick={() => requestUpload()}><Icon name="upload" /></button>
      <button className={"tool-btn" + (pdfOpen ? " active" : "")} disabled={!noteForPanels} aria-pressed={pdfOpen}
              title={!noteForPanels ? "Đọc PDF từ link: hãy mở một ghi chú trước"
                : pdfOpen ? "Ẩn khung PDF" : activePdfUrl ? "Hiện khung PDF bên cạnh ghi chú" : "Đọc PDF từ link bên cạnh ghi chú (không lưu file)"}
              aria-label="PDF từ link" onClick={pdfTool}><Icon name="pdfLink" /></button>
    </>
  );

  // ---------------------------------------------------------------- vỏ RFW 96: cửa sổ, icon desktop, thanh tác vụ
  const [winMin, setWinMin] = useState(false);
  // Mở ghi chú / hộp thoại từ bất kỳ đâu (cá hỏi đáp, menu Bắt đầu...) thì cửa sổ chính hiện lại.
  useEffect(() => { if (dialog) setWinMin(false); }, [dialog]);
  useEffect(() => { setWinMin(false); }, [focusedId, tabs.length]);
  const restoreThen = (run: () => void) => () => { setWinMin(false); run(); };
  const winTitle = active ? (tabViews.find((t) => t.id === active.id)?.title || "Chưa đặt tên") : "Máy của tôi";
  const folderOf = (n: LocalNote | null) => (n?.folder_id != null ? folders.find((f) => f.id === n.folder_id)?.name ?? null : null);
  const address = (
    <span className="crumbs">
      <span>Read. Feel. Write.</span>
      {active?.kind === "graph" && <><i>›</i><span>Graph view</span></>}
      {activeNote && folderOf(activeNote) && <><i>›</i><span>{folderOf(activeNote)}</span></>}
      {activeNote && <><i>›</i><span>{active?.kind === "pdf" ? "PDF · " : ""}{activeNote.title || "Chưa đặt tên"}</span></>}
      {!active && <><i>›</i><span>Máy của tôi</span></>}
    </span>
  );
  const hasGuide = notes.some((x) => x.title === START_TITLE);
  const deskBase: DesktopItem[] = [
    { id: "new", label: "Ghi chú mới", icon: "newnote", run: () => newNote() },
    { id: "files", label: "Ghi chú của tôi", icon: "folder", run: () => setUi({ leftOpen: true, leftTab: "files" as LeftTab }) },
    { id: "search", label: "Tìm kiếm", icon: "search", run: () => setUi({ leftOpen: true, leftTab: "search" as LeftTab }) },
    { id: "graph", label: "Graph view", icon: "graph", run: openGraph },
    { id: "chat", label: "Hỏi đáp", icon: "fish", run: openChat },
    { id: "upload", label: "Tải lên", icon: "upload", run: () => requestUpload() },
    ...(demo ? [] : [{ id: "pdf", label: "PDF từ link", icon: "pdf" as const, run: () => setDialog("pdflink") }]),
    ...(hasGuide ? [{ id: "guide", label: "Hướng dẫn", icon: "guide" as const, run: openGuide }] : []),
    { id: "settings", label: "Cài đặt", icon: "settings", run: () => setDialog("settings") },
  ];
  const deskItems = deskBase.map((it) => ({ ...it, run: it.id === "chat" ? it.run : restoreThen(it.run) }));

  return (
    <div className={"desktop" + (narrow ? " compact" : "")}>
      <OceanWallpaper />
      {!narrow && <DesktopIcons items={deskItems} />}
      {!narrow && <Mascot className="desk-mascot" size={72} />}
      <OsWindow title={winTitle} icon={active?.kind === "graph" ? "graph" : active?.kind === "pdf" ? "pdf" : active ? "note" : "computer"}
                address={address} tools={addressTools} max={ui.winMax} minimized={winMin} compact={narrow}
                onMinimize={() => setWinMin(true)} onToggleMax={() => setUi({ winMax: !ui.winMax })}>
    <div className={"app" + (narrow ? " narrow" : "") + (demo ? " demo" : "")}>
      {demo && <DemoBanner onAuth={demo.onAuth} onGuide={openGuide} compact={narrow} />}
      <div className="app-body">
        {leftEl && (
          <>
            <div className="side-wrap left" style={narrow ? undefined : { width: ui.leftW }}>
              <div className="left-col">
                {leftEl}
              </div>
            </div>
            {!narrow && <div className="resizer" onPointerDown={drag("left")} />}
          </>
        )}
        <main className="main">
          <TabBar
            tabs={tabViews} activeId={focusedId} onSelect={showTab} onClose={closeTab} tools={narrow ? addressTools : undefined}
            otherId={splitOn ? (focusPane === "right" ? activeId : rightId) : null}
            split={narrow ? undefined : { on: split, toggle: toggleSplit }}
            onToggleRight={() => setUi({ rightOpen: !ui.rightOpen })} rightOpen={ui.rightOpen}
            leftOpen={ui.leftOpen} onToggleLeft={() => setUi({ leftOpen: !ui.leftOpen })}
          />
          <div className={"content" + (splitOn && tabs.length > 0 ? " split" : "")} ref={contentRef}>
            {tabs.length === 0 && (
              <Home
                username={session.username} notes={notes} folders={folders} tagCount={tagCounts.length} theme={ui.theme}
                onNew={() => newNote()} onSwitcher={() => setDialog("switcher")} onGraph={openGraph}
                onUpload={() => requestUpload()} onChat={openChat} onOpenKey={openKey}
              />
            )}
            {splitOn && tabs.length > 0 && (["left", "right"] as const).map((side) => (side === "left" ? !activeId : !rightId) && (
              <div key={`empty-${side}`} className={"tab-panel split-empty" + (focusPane === side ? " focused" : "")}
                   style={paneStyle(side)} onPointerDown={() => setFocusPane(side)}>
                <div className="empty-state">
                  <b>Khung {side === "left" ? "trái" : "phải"} đang trống</b><br />
                  Bấm vào đây rồi chọn một tab ở trên hoặc một ghi chú ở thanh bên để mở vào khung này.<br />
                  <span className="muted small">Mẹo: chuột phải / nhấn giữ ghi chú ở thanh Tệp → “Mở ở khung bên cạnh”.</span>
                </div>
              </div>
            ))}
            {splitOn && tabs.length > 0 && (
              <div className="split-divider" role="separator" aria-orientation="vertical" aria-label="Kéo để chỉnh độ rộng hai khung"
                   style={{ left: `calc(${ui.splitRatio * 100}% - 3px)` }} onPointerDown={dragSplit}
                   onDoubleClick={() => setUi({ splitRatio: 0.5 })} title="Kéo để chỉnh độ rộng · bấm đúp để chia đều" />
            )}
            {tabs.map((t) => {
              const n = t.key ? byKey.get(t.key) : undefined;
              const side = t.id === activeId ? "left" : splitOn && t.id === rightId ? "right" : null;
              const shown = side !== null;
              const panelProps = {
                className: "tab-panel" + (splitOn && side ? " in-split" + (focusPane === side ? " focused" : "") : ""),
                hidden: !shown,
                style: splitOn && side ? paneStyle(side) : undefined,
                // bấm / gõ vào khung nào thì khung đó thành khung đang chọn
                onPointerDownCapture: splitOn && side ? () => setFocusPane(side) : undefined,
                onFocusCapture: splitOn && side ? () => setFocusPane(side) : undefined,
              };
              if (t.kind === "graph") {
                return (
                  <div key={t.id} {...panelProps}>
                    <GraphView api={api} activeNoteId={noteForPanels?.id ?? null} refreshKey={graphKey} visible={shown}
                               notes={notes} folders={folders} online={online}
                               onOpenNote={(id) => void openId(id)} onOpenPdf={openPdfById}
                               onMoveNote={(id, folderId) => { const k = engine.keyById(id); if (k) moveNote(k, folderId); }} />
                  </div>
                );
              }
              if (!n) return null;
              return (
                <div key={t.id} {...panelProps}>
                  {t.kind === "pdf" ? (
                    <PdfViewer note={n} api={api} onOpenNote={() => openKey(n.key)} />
                  ) : (
                    <EditorPane
                      note={n} engine={engine} notes={notes} mode={ui.mode} setMode={(m) => setUi({ mode: m })}
                      fontSize={ui.fontSize} exists={(title) => linkIndex.titleToKey.has(fold(title))}
                      onOpenTitle={openTitle} onOpenPdf={openPdf} onDelete={deleteNote} onRenamed={renamed}
                      onTag={(tag) => { setTagFilter(tag); setUi({ leftOpen: true, leftTab: "files" }); }}
                      folders={folders} onMove={moveNote}
                      onUploadImage={uploadImage} loadImage={loadImage}
                      loadPdfLink={demo ? undefined : loadPdfLink}
                      jump={t.id === focusedId ? jump : null}
                      showPdf={!pdfHidden.has(n.key)} onShowPdf={(show) => showPdfFor(n.key, show)}
                      pdfCmd={pdfCmd}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </main>
        {rightEl && (
          <>
            {!narrow && <div className="resizer" onPointerDown={drag("right")} />}
            <div className="side-wrap right" style={narrow ? undefined : { width: ui.rightW }}>{rightEl}</div>
          </>
        )}
        {narrow && (ui.leftOpen || ui.rightOpen) && <div className="backdrop" onClick={() => setUi({ leftOpen: false, rightOpen: false })} />}
      </div>
      <StatusBar
        live={live.state} pending={engine.pendingCount()} note={noteForPanels}
        words={noteForPanels ? wordCount(noteForPanels.content) : 0} chars={noteForPanels ? noteForPanels.content.length : 0}
        onSyncNow={syncNow}
      />

      <input ref={fileInput} type="file" accept=".md,.txt,.pdf" multiple hidden
             onChange={(e) => { if (e.target.files?.length) void upload(e.target.files); e.target.value = ""; }} />

      {toast && <div className="toast" role="status" onClick={() => setToast(null)}>{toast}</div>}

      {dialog === "switcher" && (
        <Switcher notes={notes} onClose={() => setDialog(null)}
                  onPick={(key) => { setDialog(null); openKey(key); }}
                  onCreate={(title) => { setDialog(null); newNote(title); }} />
      )}
      {dialog === "upload" && (
        <Modal onClose={() => setDialog(null)}>
          <h3>Tải lên file .md / .pdf</h3>
          <div className="settings">
            <label>Lưu vào
              <select className="select" value={uploadChoice ?? ""} autoFocus
                      onChange={(e) => setUploadChoice(e.target.value === "" ? null : Number(e.target.value))}>
                <option value="">Ngoài cùng (không thuộc thư mục nào)</option>
                {folders.map((f) => <option key={f.id} value={f.id}>📁 {f.name}</option>)}
              </select>
            </label>
            <div className="muted small">Bạn cũng có thể kéo file từ máy tính thả thẳng vào một thư mục ở thanh Tệp.</div>
            <div className="muted small">
              Chỉ muốn đọc PDF trên mạng mà không lưu file?{" "}
              <button className="link-like" onClick={() => setDialog("pdflink")}>🔗 Mở PDF từ link</button>
            </div>
            <div className="modal-actions">
              <button onClick={() => setDialog(null)}>Hủy</button>
              <button className="primary" onClick={() => { uploadFolder.current = uploadChoice; setDialog(null); fileInput.current?.click(); }}>
                Chọn file…
              </button>
            </div>
          </div>
        </Modal>
      )}
      {dialog === "pdflink" && (
        <PdfLinkDialog onClose={() => setDialog(null)}
                       onCreate={(url) => {
                         setDialog(null);
                         newNote(pdfTitleFromUrl(url), setPdfLink("", url), active?.kind === "note" ? activeNote?.folder_id ?? null : null);
                       }} />
      )}
      {dialog === "palette" && (
        <Modal onClose={() => setDialog(null)}>
          <Palette commands={commands} onDone={() => setDialog(null)} />
        </Modal>
      )}
      {dialog === "settings" && (
        <Modal onClose={() => setDialog(null)}>
          <h3>Cài đặt</h3>
          <div className="settings">
            <label>Giao diện
              <div className="seg">
                <button className={ui.theme === "dark" ? "active" : ""} onClick={() => setUi({ theme: "dark" })}>Tối</button>
                <button className={ui.theme === "light" ? "active" : ""} onClick={() => setUi({ theme: "light" })}>Sáng</button>
              </div>
            </label>
            <label>Cỡ chữ: <b>{ui.fontSize}px</b>
              <input type="range" min={12} max={24} value={ui.fontSize} onChange={(e) => setUi({ fontSize: Number(e.target.value) })} />
            </label>
            <label>Chế độ soạn thảo mặc định
              <div className="seg">
                {(["edit", "split", "read"] as const).map((m) => (
                  <button key={m} className={ui.mode === m ? "active" : ""} onClick={() => setUi({ mode: m })}>
                    {m === "edit" ? "Soạn" : m === "split" ? "Chia đôi" : "Xem"}
                  </button>
                ))}
              </div>
            </label>
            <div className="muted small">
              Tài khoản: <b>{session.username}</b> · Thiết bị: <code>{deviceId().slice(0, 8)}</code><br />
              Ghi chú được lưu ngay trên thiết bị (dùng được khi ngoại tuyến) và tự đồng bộ khi có mạng.
            </div>
            <div className="modal-actions">
              <button className="danger" onClick={logoutChecked}>Đăng xuất</button>
              <button onClick={() => setDialog(null)}>Đóng</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
      </OsWindow>
      <ChatBubble chat={chatProps} online={online} onOpenId={(id) => void openId(id)}
                  open={ui.chatOpen} setOpen={(b) => setUi({ chatOpen: b })}
                  pos={ui.chatPos} setPos={(p) => setUi({ chatPos: p })} />
      <Taskbar username={session.username} live={live.state} pending={engine.pendingCount()} compact={narrow}
               windowTitle={winTitle} windowOpen={!winMin} onWindowButton={() => setWinMin(!winMin)} onSync={syncNow}
               commands={commands.map((c) => ({ ...c, run: c.name === "Hỏi đáp trên ghi chú" ? c.run : restoreThen(c.run) }))} />
    </div>
  );
}

// ================================================================== hộp thoại
function PdfLinkDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (url: string) => void }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const go = () => {
    const url = normalizePdfUrl(v);
    if (url) onCreate(url);
    else setErr(pdfLinkProblem(v));
  };
  return (
    <Modal onClose={onClose}>
      <h3>Ghi chú mới đọc PDF từ link</h3>
      <div className="settings">
        <input className="search-input" autoFocus type="url" inputMode="url" value={v}
               placeholder="https://…/tai-lieu.pdf, arxiv.org/abs/…, link chia sẻ Google Drive…"
               onChange={(e) => { setV(e.target.value); setErr(null); }}
               onKeyDown={(e) => { if (e.key === "Enter") go(); }} />
        <div className={err ? "small" : "muted small"} style={err ? { color: "var(--danger)" } : undefined}>
          {err ?? "Ghi chú mở ra với PDF bên cạnh. Chỉ link được lưu, file PDF không lưu trên máy chủ. Muốn lưu file thì dùng “Tải lên”."}
        </div>
        <div className="modal-actions">
          <button onClick={onClose}>Hủy</button>
          <button className="primary" onClick={go}>Tạo ghi chú</button>
        </div>
      </div>
    </Modal>
  );
}

function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

function Switcher({ notes, onPick, onCreate, onClose }: {
  notes: LocalNote[]; onPick: (key: string) => void; onCreate: (title: string) => void; onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const items = useMemo(() => (q.trim() ? fuzzyFilter(notes, q, (n) => n.title, 12) : notes.slice(0, 12)), [notes, q]);
  const canCreate = q.trim() !== "" && !notes.some((n) => fold(n.title) === fold(q.trim()));
  const total = items.length + (canCreate ? 1 : 0);
  const choose = (idx: number) => {
    if (idx < items.length) onPick(items[idx].key);
    else if (canCreate) onCreate(q.trim());
  };
  return (
    <Modal onClose={onClose}>
      <input className="search-input big" autoFocus placeholder="Gõ tên ghi chú để mở, hoặc tạo mới…" value={q}
             onChange={(e) => { setQ(e.target.value); setI(0); }}
             onKeyDown={(e) => {
               if (e.key === "ArrowDown") { e.preventDefault(); setI((i + 1) % Math.max(total, 1)); }
               else if (e.key === "ArrowUp") { e.preventDefault(); setI((i - 1 + Math.max(total, 1)) % Math.max(total, 1)); }
               else if (e.key === "Enter") { e.preventDefault(); choose(i); }
             }} />
      <ul className="pick-list">
        {items.map((n, k) => (
          <li key={n.key}><button className={k === i ? "active" : ""} onMouseEnter={() => setI(k)} onClick={() => choose(k)}>
            <span className="row-label"><Icon name={n.source === "pdf" ? "pdf" : "note"} size={15} /> {n.title}</span>
          </button></li>
        ))}
        {canCreate && (
          <li><button className={i === items.length ? "active" : ""} onMouseEnter={() => setI(items.length)} onClick={() => choose(items.length)}>
            ✚ Tạo ghi chú “{q.trim()}”
          </button></li>
        )}
        {total === 0 && <li className="muted pad">Chưa có ghi chú nào.</li>}
      </ul>
    </Modal>
  );
}

function Palette({ commands, onDone }: { commands: { name: string; hint: string; run: () => void }[]; onDone: () => void }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const items = useMemo(() => (q.trim() ? fuzzyFilter(commands, q, (c) => c.name, 12) : commands), [commands, q]);
  const run = (idx: number) => {
    const c = items[idx];
    if (!c) return;
    onDone();
    c.run();
  };
  return (
    <>
      <input className="search-input big" autoFocus placeholder="Gõ tên lệnh…" value={q}
             onChange={(e) => { setQ(e.target.value); setI(0); }}
             onKeyDown={(e) => {
               if (e.key === "ArrowDown") { e.preventDefault(); setI((i + 1) % Math.max(items.length, 1)); }
               else if (e.key === "ArrowUp") { e.preventDefault(); setI((i - 1 + Math.max(items.length, 1)) % Math.max(items.length, 1)); }
               else if (e.key === "Enter") { e.preventDefault(); run(i); }
             }} />
      <ul className="pick-list">
        {items.map((c, k) => (
          <li key={c.name}><button className={k === i ? "active" : ""} onMouseEnter={() => setI(k)} onClick={() => run(k)}>
            <span>{c.name}</span>{c.hint && <kbd>{c.hint}</kbd>}
          </button></li>
        ))}
        {items.length === 0 && <li className="muted pad">Không có lệnh phù hợp.</li>}
      </ul>
    </>
  );
}
