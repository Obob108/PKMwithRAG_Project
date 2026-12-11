import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icons.tsx";
import { CozyEmpty, PlantCorner } from "./Cozy.tsx";
import type { DragEvent, ReactNode } from "react";
import type { ChatSessionInfo, ChatSource, ExplainSide, HttpApi, LinkExplanation, LinkStatus, RelatedItem, SearchHit } from "../lib/api.ts";
import { fold, highlightParts, searchNotes, sharedTerms } from "../lib/text.ts";
import type { LinkIndex, OutlineItem } from "../lib/text.ts";
import type { Folder, LocalNote } from "../lib/types.ts";
import type { LeftTab, RightTab } from "../lib/ui.ts";
import { relevance, RELEVANCE_LABEL, similarityPct } from "../lib/graphModel.ts";

const icon = (n: LocalNote) => <Icon name={n.source === "pdf" ? "pdf" : "note"} size={15} className={"note-icon " + n.source} />;

// ================================================================== THANH BÊN TRÁI
interface LeftProps {
  notes: LocalNote[];
  activeKey: string | null;
  tab: LeftTab;
  setTab: (t: LeftTab) => void;
  noteTags: Map<string, string[]>;
  tagCounts: [string, number][];
  tagFilter: string | null;
  setTagFilter: (t: string | null) => void;
  api: HttpApi;
  online: boolean;
  onOpenKey: (key: string) => void;
  onOpenId: (id: number) => void;
  /** folderId: undefined = hỏi người dùng (nút chung), null = ngoài cùng, số = vào thư mục đó. */
  onNew: (folderId?: number | null) => void;
  onUpload: (folderId?: number | null) => void;
  folders: Folder[];
  collapsed: number[];
  onToggleFolder: (id: number) => void;
  onMove: (key: string, folderId: number | null) => void;
  onDropFiles: (files: FileList, folderId: number | null) => void;
  /** Tạo thư mục, trả về thư mục vừa tạo; lỗi thì App tự báo và trả về null. */
  onCreateFolder: (name: string) => Promise<Folder | null>;
  /** Đổi tên thư mục: trả về thông báo lỗi (để hiện ngay ô nhập) hoặc null nếu thành công. */
  onRenameFolder: (id: number, name: string) => Promise<string | null>;
  onDeleteFolder: (folder: Folder, count: number) => void;
  /** Đổi tên ghi chú (App cập nhật luôn các [[liên kết]] trỏ tới tên cũ). */
  onRenameNote: (key: string, title: string) => void;
  /** Xóa ghi chú (đã hỏi xác nhận ở thanh bên). */
  onDeleteNote: (key: string) => void;
  /** Mở ghi chú ở khung bên cạnh (chia 2 màn hình). Không có trên điện thoại. */
  onOpenBeside?: (key: string) => void;
}

export function LeftSidebar(p: LeftProps) {
  return (
    <aside className="sidebar left">
      <div className="side-tabs" role="tablist">
        {(["files", "search", "tags"] as LeftTab[]).map((t) => (
          <button key={t} role="tab" aria-selected={p.tab === t} className={p.tab === t ? "active" : ""} onClick={() => p.setTab(t)}>
            {t === "files" ? "Tệp" : t === "search" ? "Tìm kiếm" : "Thẻ"}
          </button>
        ))}
      </div>
      {p.tab === "files" && <FilesPanel {...p} />}
      {p.tab === "search" && <SearchPanel notes={p.notes} api={p.api} online={p.online} onOpenKey={p.onOpenKey} onOpenId={p.onOpenId} />}
      {p.tab === "tags" && (
        <div className="panel">
          {p.tagCounts.length === 0 && <div className="muted pad">Chưa có thẻ nào. Gõ #ten-the trong ghi chú để tạo.</div>}
          {p.tagCounts.map(([tag, count]) => (
            <button key={tag} className="row" onClick={() => { p.setTagFilter(tag); p.setTab("files"); }}>
              <span>#{tag}</span><span className="badge">{count}</span>
            </button>
          ))}
        </div>
      )}
      <PlantCorner />
    </aside>
  );
}

const NOTE_MIME = "application/x-pkm-note";
type DropTarget = number | "root" | null;

function hasDragType(e: DragEvent, t: string): boolean {
  return Array.from(e.dataTransfer.types).includes(t);
}

/** Ô sửa tên tại chỗ (thư mục, ghi chú): Enter lưu, Esc hủy (giữ tên cũ), bấm ra ngoài cũng lưu. */
function NameInput({ initial, onSubmit, onCancel, placeholder = "Tên thư mục", className = "folder-input", maxLength = 100 }: {
  initial: string; onSubmit: (name: string) => Promise<string | null>; onCancel: () => void; placeholder?: string; className?: string; maxLength?: number;
}) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const closed = useRef(false); // đã hủy bằng Esc: bỏ qua sự kiện blur khi ô nhập biến mất
  const cancel = () => {
    closed.current = true;
    onCancel();
  };
  const submit = async () => {
    if (busy.current || closed.current) return;
    const name = value.trim();
    if (!name || name === initial) return cancel();
    busy.current = true;
    const err = await onSubmit(name);
    busy.current = false;
    if (err) setError(err);
  };
  return (
    <div className={className}>
      <input autoFocus value={value} placeholder={placeholder} maxLength={maxLength}
             onChange={(e) => { setValue(e.target.value); setError(null); }}
             onFocus={(e) => e.target.select()}
             onKeyDown={(e) => {
               if (e.key === "Enter") { e.preventDefault(); void submit(); }
               else if (e.key === "Escape") { e.preventDefault(); cancel(); }
             }}
             onBlur={() => { if (!error) void submit(); }} />
      {error && <div className="form-error small">{error}</div>}
    </div>
  );
}

function FilesPanel(p: LeftProps) {
  const [sort, setSort] = useState<"recent" | "name">("recent");
  const [editing, setEditing] = useState<null | number>(null); // id thư mục đang đổi tên tại chỗ
  const creating = useRef(false);

  // Tạo ngay với tên mặc định ("Thư mục mới", trùng thì "Thư mục mới 2"...), rồi mở ô đổi tên tại chỗ:
  // Enter lưu tên mới, Esc / để nguyên thì giữ tên mặc định.
  const createFolderNow = async () => {
    if (creating.current) return;
    creating.current = true;
    const taken = new Set(p.folders.map((f) => fold(f.name)));
    let name = "Thư mục mới";
    for (let i = 2; taken.has(fold(name)); i++) name = `Thư mục mới ${i}`;
    const f = await p.onCreateFolder(name);
    creating.current = false;
    if (f) setEditing(f.id);
  };
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [over, setOver] = useState<DropTarget>(null);

  const list = useMemo(() => {
    let l = p.tagFilter ? p.notes.filter((n) => p.noteTags.get(n.key)?.includes(p.tagFilter as string)) : p.notes;
    if (sort === "name") l = [...l].sort((a, b) => a.title.localeCompare(b.title, "vi"));
    return l;
  }, [p.notes, p.tagFilter, p.noteTags, sort]);

  const folderIds = useMemo(() => new Set(p.folders.map((f) => f.id)), [p.folders]);
  const byFolder = useMemo(() => {
    const m = new Map<number | null, LocalNote[]>();
    for (const n of list) {
      const f = n.folder_id !== null && folderIds.has(n.folder_id) ? n.folder_id : null;
      const arr = m.get(f) ?? [];
      arr.push(n);
      m.set(f, arr);
    }
    return m;
  }, [list, folderIds]);
  const totals = useMemo(() => {
    const m = new Map<number, number>();
    for (const n of p.notes) if (n.folder_id !== null) m.set(n.folder_id, (m.get(n.folder_id) ?? 0) + 1);
    return m;
  }, [p.notes]);
  const draggedFolder = dragKey ? p.notes.find((n) => n.key === dragKey)?.folder_id ?? null : null;

  // ---------------------------------------------------------------- kéo thả (ghi chú trong app, hoặc file từ máy)
  const dropProps = (target: number | "root") => ({
    onDragOver: (e: DragEvent) => {
      if (!hasDragType(e, NOTE_MIME) && !hasDragType(e, "Files")) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = hasDragType(e, "Files") ? "copy" : "move";
      if (over !== target) setOver(target);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null) && over === target) setOver(null);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setOver(null);
      setDragKey(null);
      const folderId = target === "root" ? null : target;
      if (e.dataTransfer.files.length) return p.onDropFiles(e.dataTransfer.files, folderId);
      const key = e.dataTransfer.getData(NOTE_MIME);
      if (key) p.onMove(key, folderId);
    },
  });

  // ---------------------------------------------------------------- đổi tên / xóa ghi chú ngay trong danh sách
  const [renaming, setRenaming] = useState<string | null>(null); // key ghi chú đang sửa tên tại chỗ
  const [menu, setMenu] = useState<NoteMenuState | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false); // nhấn giữ đã mở menu: bỏ qua cú "click" đi kèm khi nhấc tay
  const cancelPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  useEffect(() => cancelPress, []);

  const askDelete = (n: LocalNote) => {
    if (confirm(`Xóa ghi chú “${n.title || "Chưa đặt tên"}”?\nGhi chú sẽ bị xóa trên mọi thiết bị.`)) p.onDeleteNote(n.key);
  };
  const submitRename = async (n: LocalNote, name: string): Promise<string | null> => {
    if (p.notes.some((x) => x.key !== n.key && fold(x.title) === fold(name))) return "Đã có ghi chú tên này";
    p.onRenameNote(n.key, name);
    setRenaming(null);
    return null;
  };

  const noteRow = (n: LocalNote, nested: boolean): ReactNode => (
    <li key={n.key}>
      {renaming === n.key ? (
        <NameInput initial={n.title} placeholder="Tên ghi chú" maxLength={200} className={"folder-input note-input" + (nested ? " nested" : "")}
                   onCancel={() => setRenaming(null)} onSubmit={(name) => submitRename(n, name)} />
      ) : (
        <div className={"note-row" + (menu?.key === n.key ? " menu-open" : "")}>
          <button className={"file-item" + (n.key === p.activeKey ? " active" : "") + (nested ? " nested" : "") + (n.key === dragKey ? " dragging" : "")}
                  draggable title={n.title}
                  onClick={() => {
                    if (suppressClick.current) { suppressClick.current = false; return; }
                    p.onOpenKey(n.key);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "F2") { e.preventDefault(); setRenaming(n.key); }
                    else if (e.key === "Delete") { e.preventDefault(); askDelete(n); }
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    cancelPress();
                    setMenu({ key: n.key, x: e.clientX, y: e.clientY, at: Date.now() });
                  }}
                  // Điện thoại: nhấn giữ ~0,5 s để mở menu Đổi tên / Xóa (iOS không có sự kiện chuột phải)
                  onPointerDown={(e) => {
                    suppressClick.current = false;
                    if (e.pointerType === "mouse") return;
                    cancelPress();
                    const { clientX: x, clientY: y } = e;
                    press.current = {
                      x, y,
                      timer: window.setTimeout(() => {
                        press.current = null;
                        suppressClick.current = true;
                        navigator.vibrate?.(12);
                        setMenu({ key: n.key, x, y, at: Date.now() });
                      }, 500),
                    };
                  }}
                  onPointerMove={(e) => {
                    const st = press.current;
                    if (st && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 10) cancelPress();
                  }}
                  onPointerUp={cancelPress} onPointerCancel={cancelPress}
                  onDragStart={(e) => { cancelPress(); e.dataTransfer.setData(NOTE_MIME, n.key); e.dataTransfer.effectAllowed = "move"; setDragKey(n.key); }}
                  onDragEnd={() => { setDragKey(null); setOver(null); }}>
            <span className="file-icon">{icon(n)}</span>
            <span className="file-title">{n.title || "Chưa đặt tên"}</span>
            {n.has_conflict && <span title="Có xung đột">⚠</span>}
            {(n.dirty || n.id === null) && <span className="dot" title="Chưa đồng bộ" />}
          </button>
          <span className="note-actions">
            <button title="Đổi tên (F2)" aria-label={`Đổi tên ghi chú ${n.title}`} onClick={() => setRenaming(n.key)}>✎</button>
            <button title="Xóa ghi chú (Delete)" aria-label={`Xóa ghi chú ${n.title}`} className="danger" onClick={() => askDelete(n)}>🗑</button>
          </span>
        </div>
      )}
    </li>
  );
  const menuNote = menu ? p.notes.find((x) => x.key === menu.key) ?? null : null;

  const filtering = !!p.tagFilter;
  const rootNotes = byFolder.get(null) ?? [];

  return (
    <div className="panel" {...dropProps("root")}>
      <div className="panel-actions">
        <button className="icon-btn" onClick={() => p.onNew()} title="Ghi chú mới" aria-label="Ghi chú mới"><Icon name="new" size={16} /></button>
        <button className="icon-btn" onClick={() => void createFolderNow()} title="Tạo thư mục mới" aria-label="Tạo thư mục mới"><Icon name="folderPlus" size={16} /></button>
        <button className="icon-btn" onClick={() => p.onUpload()} title="Tải lên .md / .pdf" aria-label="Tải lên"><Icon name="upload" size={16} /></button>
        <button className="icon-btn" onClick={() => setSort(sort === "recent" ? "name" : "recent")} title="Đổi cách sắp xếp">
          {sort === "recent" ? <><Icon name="clock" size={15} /> Mới nhất</> : "A–Z"}
        </button>
      </div>
      {p.tagFilter && (
        <div className="chip-row">
          <span className="chip">#{p.tagFilter} <button aria-label="Bỏ lọc" onClick={() => p.setTagFilter(null)}>×</button></span>
        </div>
      )}
      {list.length === 0 && p.folders.length === 0 && (
        <div className="muted pad">{p.notes.length === 0 ? "Chưa có ghi chú. Bấm “✚ Mới” hoặc tải lên file." : "Không có ghi chú phù hợp."}</div>
      )}

      <ul className="file-list">
        {p.folders.map((f) => {
          const items = byFolder.get(f.id) ?? [];
          if (filtering && items.length === 0 && editing !== f.id) return null;
          const open = filtering || !p.collapsed.includes(f.id);
          return (
            <li key={`f${f.id}`} className={"folder" + (over === f.id ? " drop-over" : "")} {...dropProps(f.id)}>
              {editing === f.id ? (
                <NameInput initial={f.name} onCancel={() => setEditing(null)}
                                 onSubmit={async (name) => { const err = await p.onRenameFolder(f.id, name); if (!err) setEditing(null); return err; }} />
              ) : (
                <div className="folder-row">
                  <button className="folder-head" onClick={() => p.onToggleFolder(f.id)} aria-expanded={open} title={f.name}>
                    <span className="caret">{open ? "▾" : "▸"}</span>
                    <span className="file-icon folder-icon"><Icon name="folder" size={16} className={open ? "open" : ""} /></span>
                    <span className="file-title">{f.name}</span>
                    <span className="badge">{totals.get(f.id) ?? 0}</span>
                  </button>
                  <span className="folder-actions">
                    <button title="Ghi chú mới trong thư mục này" aria-label="Ghi chú mới trong thư mục" onClick={() => p.onNew(f.id)}>✚</button>
                    <button title="Tải file lên thư mục này" aria-label="Tải lên thư mục" onClick={() => p.onUpload(f.id)}>⬆</button>
                    <button title="Đổi tên thư mục" aria-label="Đổi tên thư mục" onClick={() => setEditing(f.id)}>✎</button>
                    <button title="Xóa thư mục (ghi chú bên trong được giữ lại)" aria-label="Xóa thư mục" className="danger"
                            onClick={() => p.onDeleteFolder(f, totals.get(f.id) ?? 0)}>🗑</button>
                  </span>
                </div>
              )}
              {open && (
                <ul className="file-list">
                  {items.map((n) => noteRow(n, true))}
                  {items.length === 0 && <li className="muted small folder-empty">Trống. Kéo ghi chú vào đây.</li>}
                </ul>
              )}
            </li>
          );
        })}
        {dragKey && draggedFolder !== null && (
          <li className={"drop-root" + (over === "root" ? " drop-over" : "")}>⤓ Thả vào đây để đưa ra ngoài thư mục</li>
        )}
        {rootNotes.map((n) => noteRow(n, false))}
      </ul>
      {menu && menuNote && (
        <ContextMenu x={menu.x} y={menu.y} openedAt={menu.at} onClose={closeMenu} label={`Ghi chú ${menuNote.title}`}
                     items={[
                       { label: "Mở", run: () => p.onOpenKey(menuNote.key) },
                       ...(p.onOpenBeside ? [{ label: "Mở ở khung bên cạnh", run: () => p.onOpenBeside?.(menuNote.key) }] : []),
                       { label: "Đổi tên", hint: "F2", run: () => setRenaming(menuNote.key) },
                       { label: "Xóa", hint: "Del", danger: true, run: () => askDelete(menuNote) },
                     ]} />
      )}
    </div>
  );
}

interface NoteMenuState { key: string; x: number; y: number; at: number }
export interface MenuItem { label: string; hint?: string; danger?: boolean; run: () => void }

/** Menu ngữ cảnh kiểu máy tính cổ (chuột phải / nhấn giữ). Tự nằm gọn trong màn hình; Esc, cuộn hoặc bấm ra ngoài để đóng. */
export function ContextMenu({ x, y, items, onClose, openedAt, label }: {
  x: number; y: number; items: MenuItem[]; onClose: () => void; openedAt: number; label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    setPos({ left: Math.max(4, Math.min(x, window.innerWidth - width - 4)), top: Math.max(4, Math.min(y, window.innerHeight - height - 4)) });
    el.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [x, y]);
  useEffect(() => {
    const away = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const btns = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
      const i = btns.indexOf(document.activeElement as HTMLButtonElement);
      btns[(i + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length]?.focus();
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", key, true);
    window.addEventListener("resize", onClose);
    window.addEventListener("blur", onClose);
    document.addEventListener("scroll", onClose, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("blur", onClose);
      document.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);
  return (
    <div ref={ref} className="ctx-menu" role="menu" aria-label={label} style={pos} onContextMenu={(e) => e.preventDefault()}>
      {items.map((it) => (
        <button key={it.label} role="menuitem" className={"ctx-item" + (it.danger ? " danger" : "")}
                onClick={() => {
                  if (Date.now() - openedAt < 350) return; // cú chạm vừa mở menu bằng nhấn giữ, không phải chọn lệnh
                  onClose();
                  it.run();
                }}>
          <span>{it.label}</span>{it.hint && <kbd>{it.hint}</kbd>}
        </button>
      ))}
    </div>
  );
}

function SearchPanel({ notes, api, online, onOpenKey, onOpenId }: {
  notes: LocalNote[]; api: HttpApi; online: boolean; onOpenKey: (k: string) => void; onOpenId: (id: number) => void;
}) {
  const [q, setQ] = useState("");
  const [semantic, setSemantic] = useState(false);
  const [remote, setRemote] = useState<SearchHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const local = useMemo(() => searchNotes(notes, q), [notes, q]);

  useEffect(() => {
    if (!semantic || q.trim().length < 2) {
      setRemote(null);
      setError(null);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      api.search(q.trim(), 10)
        .then((r) => { if (!cancelled) { setRemote(r); setError(null); } })
        .catch(() => { if (!cancelled) setError("Cần kết nối máy chủ để tìm theo ngữ nghĩa."); });
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q, semantic, api]);

  return (
    <div className="panel">
      <input className="search-input" placeholder="Tìm trong ghi chú…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      <label className="check">
        <input type="checkbox" checked={semantic} disabled={!online} onChange={(e) => setSemantic(e.target.checked)} />
        Tìm theo ngữ nghĩa (AI){!online && " — cần mạng"}
      </label>
      {error && <div className="form-error">{error}</div>}
      {!semantic && (
        <ul className="result-list">
          {local.map((h) => (
            <li key={h.note.key}>
              <button className="result" onClick={() => onOpenKey(h.note.key)}>
                <div className="result-title">{icon(h.note)} {h.note.title}</div>
                <div className="result-snippet">{h.snippet}</div>
              </button>
            </li>
          ))}
          {q.trim() && local.length === 0 && <li className="muted pad">Không tìm thấy.</li>}
        </ul>
      )}
      {semantic && (
        <ul className="result-list">
          {(remote ?? []).map((h) => (
            <li key={h.chunk_id}>
              <button className="result" onClick={() => onOpenId(h.note_id)}>
                <div className="result-title">{h.title}{h.heading ? ` › ${h.heading}` : ""} <span className="badge">{Math.round(h.score * 100)}%</span></div>
                <div className="result-snippet">{h.snippet}</div>
              </button>
            </li>
          ))}
          {remote && remote.length === 0 && <li className="muted pad">Không có kết quả.</li>}
        </ul>
      )}
    </div>
  );
}

// ================================================================== THANH BÊN PHẢI
export interface ChatProps {
  messages: ChatMsg[]; busy: boolean; useGraph: boolean; setUseGraph: (b: boolean) => void; onAsk: (q: string) => void; onClear: () => void;
  /** Lịch sử hỏi đáp lưu trên máy chủ; null = không có (bản demo). */
  history: null | {
    sessions: ChatSessionInfo[]; current: string | null;
    onOpen: (sessionId: string) => void; onDelete: (sessionId: string) => void;
  };
}

export interface ChatMsg {
  id: number;
  role: "user" | "assistant" | "error";
  text: string;
  sources?: ChatSource[];
}

interface RightProps {
  tab: RightTab;
  setTab: (t: RightTab) => void;
  note: LocalNote | null;
  notes: LocalNote[];
  linkIndex: LinkIndex;
  api: HttpApi;
  online: boolean;
  keyById: (id: number) => string | null;
  onOpenKey: (key: string) => void;
  onOpenId: (id: number) => void;
  onCreateTitle: (title: string) => void;
  onLinksChanged: () => void;
  onError: (msg: string) => void;
  outline: OutlineItem[];
  onJump: (line: number) => void;
}

export function RightSidebar(p: RightProps) {
  return (
    <aside className="sidebar right">
      <div className="side-tabs" role="tablist">
        {(["links", "outline"] as RightTab[]).map((t) => (
          <button key={t} role="tab" aria-selected={p.tab === t} className={p.tab === t ? "active" : ""} onClick={() => p.setTab(t)}>
            {t === "links" ? "Liên kết" : "Dàn ý"}
          </button>
        ))}
      </div>
      {p.tab === "links" && <LinksPanel {...p} />}
      {p.tab === "outline" && (
        <div className="panel">
          {!p.note && <CozyEmpty text="Mở một ghi chú để xem dàn ý." />}
          {p.note && p.outline.length === 0 && <div className="muted pad">Ghi chú chưa có tiêu đề (#, ##…).</div>}
          {p.outline.map((o, i) => (
            <button key={i} className="row outline" style={{ paddingLeft: 8 + (o.level - 1) * 14 }} onClick={() => p.onJump(o.line)}>{o.text}</button>
          ))}
        </div>
      )}
    </aside>
  );
}

function LinksPanel(p: RightProps) {
  const { note } = p;
  const byKey = useMemo(() => new Map(p.notes.map((n) => [n.key, n])), [p.notes]);
  const [items, setItems] = useState<RelatedItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!note || note.id === null || note.status !== "ready" || !p.online) {
      setItems(null);
      return;
    }
    let cancelled = false;
    p.api.related(note.id, true)
      .then((r) => { if (!cancelled) { setItems(r.filter((x) => x.semantic_score !== null)); setFailed(false); } })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [note?.id, note?.status, note?.base_version, p.online, p.api]);

  const [pending, setPending] = useState<Set<number>>(new Set());
  // ✓ / ✗ / hoàn tác: cập nhật lạc quan, lỗi thì trả lại trạng thái cũ.
  const decide = (r: RelatedItem, status: LinkStatus) => {
    if (!note || note.id === null || pending.has(r.note_id)) return;
    const noteId = note.id;
    const prev = r.status;
    const setStatus = (st: LinkStatus | null) =>
      setItems((list) => list?.map((x) => (x.note_id === r.note_id ? { ...x, status: st } : x)) ?? list);
    setStatus(status);
    setPending((s) => new Set(s).add(r.note_id));
    p.api.setLinkStatus(noteId, r.note_id, status)
      .then(() => p.onLinksChanged())
      .catch(() => { setStatus(prev); p.onError("Không lưu được lựa chọn liên kết. Thử lại sau."); })
      .finally(() => setPending((s) => { const n = new Set(s); n.delete(r.note_id); return n; }));
  };

  // Lý do gợi ý: di chuột vào một gợi ý (sau 350 ms) hoặc bấm vào ô % (ghim lại; dùng được trên điện thoại).
  const [explainId, setExplainId] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const [explains, setExplains] = useState<Map<string, LinkExplanation | "error">>(new Map());
  const hoverTimer = useRef<number | undefined>(undefined);
  useEffect(() => { setExplainId(null); setPinned(false); }, [note?.id]);
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  const explainKey = (otherId: number) => `${note?.id}:${otherId}:${note?.base_version}`; // nội dung đổi -> đoạn đổi
  const loadExplain = (otherId: number) => {
    if (!note || note.id === null) return;
    const key = explainKey(otherId);
    if (explains.has(key)) return;
    p.api.explainLink(note.id, otherId)
      .then((e) => setExplains((m) => new Map(m).set(key, e)))
      .catch(() => setExplains((m) => new Map(m).set(key, "error")));
  };
  const hoverIn = (otherId: number) => {
    if (pinned) return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => { setExplainId(otherId); loadExplain(otherId); }, 350);
  };
  const hoverOut = () => {
    window.clearTimeout(hoverTimer.current);
    if (!pinned) setExplainId(null);
  };
  const togglePin = (otherId: number) => {
    window.clearTimeout(hoverTimer.current);
    if (pinned && explainId === otherId) { setPinned(false); setExplainId(null); return; }
    setPinned(true);
    setExplainId(otherId);
    loadExplain(otherId);
  };

  if (!note) return <div className="panel"><CozyEmpty text="Mở một ghi chú để xem các liên kết của nó." /></div>;

  const back = (p.linkIndex.backlinks.get(note.key) ?? []).map((k) => byKey.get(k)).filter((x): x is LocalNote => !!x);
  const out = p.linkIndex.outgoing.get(note.key) ?? [];
  const resolved = out.filter((o) => o.key !== null).map((o) => byKey.get(o.key as string)).filter((x): x is LocalNote => !!x);
  const unresolved = [...new Set(out.filter((o) => o.key === null).map((o) => o.title))];

  const semanticMsg = note.id === null ? "Ghi chú chưa đồng bộ lên máy chủ."
    : note.status === "failed" ? "Lập chỉ mục lỗi."
    : note.status !== "ready" ? "Đang lập chỉ mục… sẽ có gợi ý trong giây lát."
    : !p.online ? "Cần kết nối để xem gợi ý."
    : failed ? "Không tải được gợi ý."
    : items === null ? "Đang tải…"
    : items.every((r) => r.status === "rejected") ? "Chưa có ghi chú nào đủ giống." : null;
  const shown = (items ?? []).filter((r) => r.status !== "rejected");
  const rejected = (items ?? []).filter((r) => r.status === "rejected");
  const open = (id: number) => { const key = p.keyById(id); if (key) p.onOpenKey(key); else p.onOpenId(id); };

  const scoreBadge = (r: RelatedItem) => (
    <button className={"badge badge-btn" + (explainId === r.note_id && pinned ? " on" : "") + (relevance(r.semantic_score ?? 0) === "duplicate" ? " warn" : "")}
            aria-expanded={explainId === r.note_id}
            title={`Giống ${similarityPct(r.semantic_score ?? 0)}% về nội dung (${RELEVANCE_LABEL[relevance(r.semantic_score ?? 0)].toLowerCase()}). Vì sao gợi ý? (bấm để ghim)`}
            onClick={() => togglePin(r.note_id)}>
      {similarityPct(r.semantic_score ?? 0)}%
    </button>
  );
  const withExplain = (r: RelatedItem, row: ReactNode) => (
    <div key={r.note_id} className="suggestion-wrap"
         onPointerEnter={(e) => { if (e.pointerType === "mouse") hoverIn(r.note_id); }}
         onPointerLeave={(e) => { if (e.pointerType === "mouse") hoverOut(); }}>
      {row}
      {explainId === r.note_id && <ExplainBox data={explains.get(explainKey(r.note_id))} thisTitle={note.title} />}
    </div>
  );

  return (
    <div className="panel">
      <h4>Liên kết đến ({back.length})</h4>
      {back.length === 0 && <div className="muted pad small">Chưa có ghi chú nào trỏ tới đây bằng [[{note.title}]].</div>}
      {back.map((n) => <button key={n.key} className="row" onClick={() => p.onOpenKey(n.key)}><span className="row-label">{icon(n)} {n.title}</span></button>)}

      <h4>Liên kết đi ({resolved.length})</h4>
      {resolved.length === 0 && <div className="muted pad small">Ghi chú này chưa liên kết tới ghi chú nào.</div>}
      {resolved.map((n) => <button key={n.key} className="row" onClick={() => p.onOpenKey(n.key)}><span className="row-label">{icon(n)} {n.title}</span></button>)}

      {unresolved.length > 0 && <h4>Chưa có ghi chú ({unresolved.length})</h4>}
      {unresolved.map((t) => <button key={t} className="row unresolved" onClick={() => p.onCreateTitle(t)} title="Bấm để tạo">＋ {t}</button>)}

      <h4>Gợi ý liên quan (AI)</h4>
      {semanticMsg && <div className="muted pad small">{semanticMsg}</div>}
      {shown.map((r) => {
        const accepted = r.status === "accepted";
        const busy = pending.has(r.note_id);
        return (
          withExplain(r, <div className={"row suggestion" + (accepted ? " accepted" : "")}>
            <button className="suggestion-title" onClick={() => open(r.note_id)} title={accepted ? "Liên kết đã xác nhận" : "Gợi ý tự động"}>
              {r.title}
            </button>
            {scoreBadge(r)}
            <button className={"link-btn ok" + (accepted ? " on" : "")} disabled={busy} aria-pressed={accepted}
                    title={accepted ? "Bỏ xác nhận (về lại gợi ý)" : "Chấp nhận liên kết"}
                    onClick={() => decide(r, accepted ? "suggested" : "accepted")}>✓</button>
            <button className="link-btn no" disabled={busy} title="Bỏ qua: không gợi ý lại cặp này"
                    onClick={() => decide(r, "rejected")}>✗</button>
          </div>)
        );
      })}
      {rejected.length > 0 && (
        <details className="rejected-list">
          <summary className="muted small">Đã bỏ qua ({rejected.length})</summary>
          {rejected.map((r) => withExplain(r,
            <div className="row suggestion rejected">
              <button className="suggestion-title" onClick={() => open(r.note_id)}>{r.title}</button>
              {scoreBadge(r)}
              <button className="link-btn" disabled={pending.has(r.note_id)} title="Hoàn tác: hiện lại gợi ý này"
                      onClick={() => decide(r, "suggested")}>↺</button>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}

function ExplainBox({ data, thisTitle }: { data: LinkExplanation | "error" | undefined; thisTitle: string }) {
  if (data === undefined) return <div className="explain muted small">Đang tải lý do gợi ý…</div>;
  if (data === "error") return <div className="explain muted small">Không tải được lý do gợi ý.</div>;
  const more = data.n_pairs > data.pairs.length;
  return (
    <div className="explain" role="note">
      <div className="explain-head small">
        Vì sao gợi ý: {data.n_pairs} cặp đoạn giống nhau{more ? `, đây là ${data.pairs.length} cặp giống nhất` : ""}
      </div>
      {data.pairs.map((pr) => {
        const terms = sharedTerms(pr.this.text, pr.other.text);
        return (
          <div key={`${pr.this.chunk_id}-${pr.other.chunk_id}`} className="explain-pair">
            <div className="explain-score" title="Mức giống nhau về nghĩa giữa hai đoạn">Giống {similarityPct(pr.score)}%</div>
            <ExplainSideView label={thisTitle} side={pr.this} terms={terms} />
            <ExplainSideView label={data.other_title} side={pr.other} terms={terms} />
          </div>
        );
      })}
      <div className="muted small">Chữ tô màu: từ có ở cả hai đoạn. % là độ giống về nghĩa chứ không phải tỉ lệ chữ trùng, nên hai đoạn vẫn có thể giống nhau khi ít trùng từ.</div>
    </div>
  );
}

function ExplainSideView({ label, side, terms }: { label: string; side: ExplainSide; terms: Set<string> }) {
  const section = side.heading.split(" > ").pop() ?? "";
  return (
    <div className="explain-side">
      <div className="explain-where small" title={side.heading ? `${label} › ${side.heading}` : label}>
        {label}{section ? ` › ${section}` : ""}
      </div>
      <div className="explain-text">
        {highlightParts(side.text, terms).map((part, i) => (part.hit ? <mark key={i}>{part.text}</mark> : part.text))}
      </div>
    </div>
  );
}

export function ChatPanel({ messages, busy, useGraph, setUseGraph, onAsk, onClear, history, online, onOpenId }: ChatProps & {
  online: boolean; onOpenId: (id: number) => void;
}) {
  const [q, setQ] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, busy]);

  const send = () => {
    const text = q.trim();
    if (!text || busy) return;
    onAsk(text);
    setQ("");
  };

  return (
    <div className="panel chat">
      {history && (
        <div className="chat-history">
          <select value={history.current ?? ""} disabled={busy || !online} aria-label="Lịch sử hỏi đáp"
                  onChange={(e) => (e.target.value ? history.onOpen(e.target.value) : onClear())}>
            <option value="">{history.current ? "＋ Cuộc trò chuyện mới" : "Cuộc trò chuyện mới"}</option>
            {history.current && !history.sessions.some((x) => x.session_id === history.current) && (
              <option value={history.current}>Cuộc trò chuyện hiện tại</option>
            )}
            {history.sessions.map((x) => (
              <option key={x.session_id} value={x.session_id}>{x.title}</option>
            ))}
          </select>
          <button title="Xóa cuộc trò chuyện này khỏi lịch sử" aria-label="Xóa cuộc trò chuyện"
                  disabled={busy || !online || !history.current}
                  onClick={() => {
                    if (history.current && window.confirm("Xóa cuộc trò chuyện này khỏi lịch sử?")) history.onDelete(history.current);
                  }}>
            Xóa
          </button>
        </div>
      )}
      <div className="chat-list" ref={listRef}>
        {messages.length === 0 && <CozyEmpty text="Hỏi bất kỳ điều gì về ghi chú của bạn. Câu trả lời chỉ dựa trên ghi chú và có ghi nguồn." />}
        {messages.map((m) => (
          <div key={m.id} className={"msg " + m.role}>
            <div className="msg-text">{m.text}</div>
            {m.sources && m.sources.length > 0 && (
              <div className="sources">
                {m.sources.map((s) => (
                  <button key={s.chunk_id} className="source" onClick={() => onOpenId(s.note_id)} title={s.snippet}>
                    [{s.n}] {s.title}{s.heading ? ` › ${s.heading}` : ""}{s.via === "graph" ? " 🕸" : ""}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="msg assistant"><div className="msg-text muted">Đang suy nghĩ…</div></div>}
      </div>
      <label className="check small">
        <input type="checkbox" checked={useGraph} onChange={(e) => setUseGraph(e.target.checked)} />
        Bổ sung ngữ cảnh từ liên kết 
      </label>
      <div className="chat-input">
        <textarea value={q} rows={2} placeholder={online ? "Đặt câu hỏi… (Enter để gửi)" : "Cần kết nối để hỏi đáp"} disabled={!online}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <div className="chat-buttons">
          <button className="primary" onClick={send} disabled={busy || !online || !q.trim()}>Gửi</button>
          <button onClick={onClear} disabled={busy || messages.length === 0} title="Bắt đầu cuộc trò chuyện mới (cuộc cũ vẫn nằm trong lịch sử)">
            {history ? "Mới" : "Xóa"}
          </button>
        </div>
      </div>
    </div>
  );
}
