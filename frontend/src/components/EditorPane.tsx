import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, DragEvent, KeyboardEvent } from "react";
import Markdown from "./Markdown.tsx";
import { toggleTaskInText } from "../lib/markdown.ts";
import PdfLinkPane from "./PdfLinkPane.tsx";
import type { SyncEngine } from "../lib/engine.ts";
import { resolveConflicts } from "../lib/merge.ts";
import { fuzzyFilter, maskFrontmatter, normalizePdfUrl, pdfLinkOf, pdfLinkProblem, rawPdfLinkOf, setPdfLink } from "../lib/text.ts";
import type { Folder, LocalNote } from "../lib/types.ts";
import type { Mode } from "../lib/ui.ts";

interface Props {
  note: LocalNote;
  engine: SyncEngine;
  notes: LocalNote[];
  mode: Mode;
  setMode: (m: Mode) => void;
  fontSize: number;
  exists: (title: string) => boolean;
  onOpenTitle: (title: string) => void;
  onOpenPdf: (key: string) => void;
  onDelete: (key: string) => void;
  onRenamed: (key: string, oldTitle: string, newTitle: string) => void;
  onTag: (tag: string) => void;
  jump: { line: number; nonce: number } | null;
  folders: Folder[];
  onMove: (key: string, folderId: number | null) => void;
  /** Tải ảnh lên máy chủ, trả về tên cuối cùng để chèn ![[tên]]. Lỗi thì ném (App đã báo cho người dùng). */
  onUploadImage: (file: File, suggestedName: string) => Promise<string>;
  loadImage: (name: string) => Promise<string>;
  /** Máy chủ tải hộ PDF từ link (không lưu). Không có (bản demo) thì chỉ nhúng trực tiếp / Google Viewer. */
  loadPdfLink?: (url: string) => Promise<Blob>;
  /** Khung PDF-từ-link đang hiện không (App giữ trạng thái để nút trên thanh công cụ chung biết). */
  showPdf: boolean;
  onShowPdf: (show: boolean) => void;
  /** Lệnh từ nút PDF trên thanh công cụ chung: n tăng mỗi lần bấm, key = ghi chú đang chọn lúc bấm. */
  pdfCmd: { key: string; n: number };
}

const IMAGE_MIME: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" };

/** Tên kiểu Obsidian: "Pasted image 20261120172700.png". */
export function pastedImageName(file: File, now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const ext = IMAGE_MIME[file.type] ?? "png";
  const own = file.name && !/^image\.\w+$/i.test(file.name) ? file.name.replace(/\.[^.]+$/, "") : ""; // ảnh kéo từ máy: giữ tên gốc
  return `${own || `Pasted image ${stamp}`}.${ext}`;
}

interface Autocomplete {
  start: number; // vị trí bắt đầu phần đang gõ sau "[["
  items: string[];
  index: number;
}

export default function EditorPane(p: Props) {
  const { note, engine } = p;
  const taRef = useRef<HTMLTextAreaElement>(null);
  const readRef = useRef<HTMLDivElement>(null);
  // Tên đang gõ dở: chỉ lưu khi gõ xong (Enter / rời ô). Lưu tự động giữa chừng thì tên trống hoặc trùng bị máy chủ
  // từ chối và tên cũ trả về đè lên chữ đang gõ.
  const titleDraft = useRef<{ key: string; old: string; text: string } | null>(null);
  const [titleText, setTitleText] = useState<string | null>(null); // khác null = đang sửa tên
  const lastLocal = useRef(note.content);
  const [text, setText] = useState(note.content);
  const [ac, setAc] = useState<Autocomplete | null>(null);
  // PDF đọc từ link: chỉ lưu link trong frontmatter (`pdf: ...`), file không lưu trên máy chủ
  const pdfUrl = pdfLinkOf(text);
  const rawPdf = pdfUrl ? null : rawPdfLinkOf(text); // có dòng pdf: nhưng link hỏng
  const { showPdf, onShowPdf: setShowPdf } = p;
  const [linkDraft, setLinkDraft] = useState<string | null>(null); // khác null = đang nhập link
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    setLinkDraft(null);
    setLinkError(null);
  }, [note.key]);

  // Bản sao cục bộ giúp con trỏ không nhảy khi gõ; chỉ nhận nội dung từ ngoài khi nó khác bản vừa gõ.
  useEffect(() => {
    if (note.content !== lastLocal.current) {
      lastLocal.current = note.content;
      setText(note.content);
    }
  }, [note.content]);

  const commit = (value: string) => {
    lastLocal.current = value;
    setText(value);
    engine.edit(note.key, { content: value });
  };

  // ---------------------------------------------------------------- dán / kéo thả ảnh
  /** Thay một đoạn chữ trong nội dung hiện tại, giữ nguyên vị trí con trỏ của người dùng. */
  const replaceText = (token: string, replacement: string) => {
    const cur = lastLocal.current;
    const at = cur.indexOf(token);
    if (at < 0) return;
    const ta = taRef.current;
    const focused = ta !== null && document.activeElement === ta;
    let [s0, s1] = ta ? [ta.selectionStart, ta.selectionEnd] : [0, 0];
    const delta = replacement.length - token.length;
    if (s0 > at) s0 = Math.max(at, s0 + delta);
    if (s1 > at) s1 = Math.max(at, s1 + delta);
    commit(cur.slice(0, at) + replacement + cur.slice(at + token.length));
    if (focused) requestAnimationFrame(() => taRef.current?.setSelectionRange(s0, s1));
  };

  const insertImages = (files: File[]): boolean => {
    const ta = taRef.current;
    const images = files.filter((f) => f.type in IMAGE_MIME);
    if (!ta || images.length === 0) return false;
    const jobs = images.map((f, k) => ({
      file: f, name: pastedImageName(f, new Date(Date.now() + k * 1000)),
      token: `⏳ Đang tải ảnh lên… (${Math.random().toString(36).slice(2, 8)})`,
    }));
    const { selectionStart: s0, selectionEnd: s1, value } = ta;
    const before = value.slice(0, s0);
    const lead = before && !before.endsWith("\n") ? "\n" : "";
    const block = lead + jobs.map((j) => j.token).join("\n") + "\n";
    commit(before + block + value.slice(s1));
    select(s0 + block.length, s0 + block.length);
    for (const j of jobs) {
      p.onUploadImage(j.file, j.name)
        .then((finalName) => replaceText(j.token, `![[${finalName}]]`))
        .catch(() => replaceText(j.token + "\n", "")); // lỗi: bỏ dòng tạm (App đã báo lỗi)
    }
    return true;
  };
  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData.files);
    // Có chữ thì dán chữ (như Obsidian): chép từ PDF, Word, trang web… clipboard thường kèm thêm một ẢNH chụp
    // đoạn vừa chọn. Chỉ khi clipboard thuần ảnh (chụp màn hình, "Sao chép hình ảnh") mới tải ảnh lên.
    if (e.clipboardData.getData("text/plain").trim()) return;
    if (files.some((f) => f.type in IMAGE_MIME)) {
      e.preventDefault();
      insertImages(files);
    }
  };
  const onDropFiles = (e: DragEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.dataTransfer.files);
    if (!files.some((f) => f.type in IMAGE_MIME)) return; // file khác: để App xử lý như cũ
    e.preventDefault();
    e.stopPropagation();
    insertImages(files);
  };

  // Thay nội dung textarea làm con trỏ nhảy về cuối, và focus() sẽ cuộn theo con trỏ đó: giữ nguyên vị trí cuộn.
  const select = (from: number, to: number) => {
    const top = taRef.current?.scrollTop ?? 0;
    requestAnimationFrame(() => {
      const ta = taRef.current;
      if (ta) {
        ta.focus({ preventScroll: true });
        ta.setSelectionRange(from, to);
        ta.scrollTop = top;
      }
    });
  };

  // ---------------------------------------------------------------- định dạng
  const wrap = (before: string, after = before, placeholder = "") => {
    const ta = taRef.current;
    if (!ta) return;
    const { selectionStart: s, selectionEnd: e, value } = ta;
    const sel = value.slice(s, e) || placeholder;
    commit(value.slice(0, s) + before + sel + after + value.slice(e));
    select(s + before.length, s + before.length + sel.length);
  };

  const prefixLines = (prefix: string) => {
    const ta = taRef.current;
    if (!ta) return;
    const v = ta.value;
    const ls = v.lastIndexOf("\n", ta.selectionStart - 1) + 1;
    let le = v.indexOf("\n", ta.selectionEnd);
    if (le === -1) le = v.length;
    const lines = v.slice(ls, le).split("\n");
    const allHave = lines.every((l) => l.startsWith(prefix));
    const out = lines.map((l) => (allHave ? l.slice(prefix.length) : prefix + l)).join("\n");
    commit(v.slice(0, ls) + out + v.slice(le));
    select(ls, ls + out.length);
  };

  // ---------------------------------------------------------------- gợi ý [[liên kết]]
  const refreshAc = (value: string, caret: number) => {
    const m = value.slice(0, caret).match(/\[\[([^\[\]\n]*)$/);
    if (!m) {
      setAc(null);
      return;
    }
    const items = fuzzyFilter(p.notes.filter((n) => n.key !== note.key), m[1], (n) => n.title, 8).map((n) => n.title);
    setAc(items.length ? { start: caret - m[1].length, items, index: 0 } : null);
  };

  const accept = (title: string) => {
    const ta = taRef.current;
    if (!ta || !ac) return;
    const caret = ta.selectionStart;
    const after = ta.value.slice(caret);
    const next = ta.value.slice(0, ac.start) + title + "]]" + (after.startsWith("]]") ? after.slice(2) : after);
    commit(next);
    setAc(null);
    const pos = ac.start + title.length + 2;
    select(pos, pos);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (ac) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const d = e.key === "ArrowDown" ? 1 : -1;
        setAc({ ...ac, index: (ac.index + d + ac.items.length) % ac.items.length });
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        accept(ac.items[ac.index]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setAc(null);
        return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
      if (e.key === "b") { e.preventDefault(); wrap("**", "**", "đậm"); }
      else if (e.key === "i") { e.preventDefault(); wrap("*", "*", "nghiêng"); }
      else if (e.key === "k") { e.preventDefault(); wrap("[[", "]]", "ghi chú"); }
    }
  };

  // ---------------------------------------------------------------- nhảy tới dòng (từ Dàn ý)
  useEffect(() => {
    if (!p.jump) return;
    const ta = taRef.current;
    if (ta && p.mode !== "read") {
      const lines = ta.value.split("\n");
      let off = 0;
      for (let i = 0; i < Math.min(p.jump.line, lines.length); i++) off += lines[i].length + 1;
      const lh = parseFloat(getComputedStyle(ta).lineHeight) || p.fontSize * 1.6;
      ta.focus();
      ta.setSelectionRange(off, off);
      ta.scrollTop = Math.max(0, p.jump.line * lh - 40);
    }
    readRef.current?.querySelector(`[data-line="${p.jump.line}"]`)?.scrollIntoView({ block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.jump?.nonce]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${note.title || "ghi-chu"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const commitTitle = () => {
    const d = titleDraft.current;
    titleDraft.current = null;
    setTitleText(null);
    const title = d?.text.trim();
    if (!d || !title || title === d.old) return; // để trống: giữ tên cũ
    engine.edit(d.key, { title });
    p.onRenamed(d.key, d.old, title);
  };
  const commitTitleRef = useRef(commitTitle);
  commitTitleRef.current = commitTitle;
  // Đóng tab / đổi ghi chú / tải lại trang khi con trỏ còn trong ô tên: vẫn lưu tên vừa gõ.
  useEffect(() => {
    const flush = () => commitTitleRef.current();
    window.addEventListener("beforeunload", flush);
    return () => {
      window.removeEventListener("beforeunload", flush);
      flush();
    };
  }, [note.key]);

  const saveLink = () => {
    const url = normalizePdfUrl(linkDraft ?? "");
    if (!url) {
      setLinkError(pdfLinkProblem(linkDraft ?? ""));
      return;
    }
    commit(setPdfLink(lastLocal.current, url));
    setLinkDraft(null);
    setLinkError(null);
    setShowPdf(true);
  };
  // Nút PDF trên thanh công cụ chung: như nút "🔗 PDF" cũ — có link thì ẩn/hiện khung, chưa có thì mở ô nhập link.
  const seenCmd = useRef(p.pdfCmd.n);
  useEffect(() => {
    if (p.pdfCmd.n === seenCmd.current) return;
    seenCmd.current = p.pdfCmd.n;
    if (p.pdfCmd.key !== note.key) return;
    if (pdfUrl) { setShowPdf(!showPdf); setLinkDraft(null); }
    else if (linkDraft !== null) setLinkDraft(null);
    else { setLinkDraft(rawPdf ?? ""); setLinkError(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.pdfCmd.n]);

  /** Tick ô việc cần làm ở khung Xem: đổi "[ ]" <-> "[x]" ngay trong nội dung. */
  const toggleTask = (n: number) => {
    const next = toggleTaskInText(lastLocal.current, n, maskFrontmatter(lastLocal.current));
    if (next !== null) commit(next);
  };

  const removeLink = () => {
    if (!confirm("Gỡ link PDF khỏi ghi chú này? Nội dung ghi chú vẫn giữ nguyên.")) return;
    commit(setPdfLink(lastLocal.current, null));
  };

  // Ô nhập link: nằm trong khung PDF, ngay dưới thanh công cụ của khung (chưa có link thì khung chỉ có ô này)
  const linkForm = linkDraft !== null && (
    <div className="pdf-link-form">
      <label className="pdf-link-label" htmlFor={`pdf-link-${note.key}`}>{pdfUrl ? "Đổi link PDF" : "Link PDF"}</label>
      <input id={`pdf-link-${note.key}`} className="pdf-link-input" autoFocus type="url" inputMode="url" value={linkDraft}
             placeholder="Dán link PDF, arXiv hoặc Google Drive…"
             onChange={(e) => { setLinkDraft(e.target.value); setLinkError(null); }}
             onKeyDown={(e) => { if (e.key === "Enter") saveLink(); if (e.key === "Escape") setLinkDraft(null); }} />
      <div className={"pdf-link-note" + (linkError ? " error" : "")}>
        {linkError ?? "Chỉ link được lưu trong ghi chú (dòng pdf: ở đầu). File PDF không tải về máy chủ. Muốn lưu file thì dùng “Tải lên”."}
      </div>
      <div className="banner-actions">
        <button className="primary" onClick={saveLink}>{pdfUrl ? "Lưu link" : "Mở bên cạnh"}</button>
        <button onClick={() => setLinkDraft(null)}>Hủy</button>
      </div>
    </div>
  );

  const showEdit = p.mode !== "read";
  const showRead = p.mode !== "edit";

  return (
    <div className="editor-pane">
      <div className="pane-toolbar">
        <input className="title-input" value={titleText ?? note.title} placeholder="Tiêu đề ghi chú"
               onChange={(e) => {
                 titleDraft.current = { key: note.key, old: titleDraft.current?.old ?? note.title, text: e.target.value };
                 setTitleText(e.target.value);
               }}
               onBlur={commitTitle}
               onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
        {(p.folders.length > 0 || note.folder_id !== null) && (
          <select className="select folder-select" value={note.folder_id ?? ""} title="Thư mục chứa ghi chú này"
                  aria-label="Thư mục" onChange={(e) => p.onMove(note.key, e.target.value === "" ? null : Number(e.target.value))}>
            <option value="">📄 Ngoài cùng</option>
            {p.folders.map((f) => <option key={f.id} value={f.id}>📁 {f.name}</option>)}
          </select>
        )}
        <div className="seg" role="group" aria-label="Chế độ">
          <button className={p.mode === "edit" ? "active" : ""} title="Chỉnh sửa" onClick={() => p.setMode("edit")}>✎</button>
          <button className={p.mode === "split" ? "active" : ""} title="Chia đôi" onClick={() => p.setMode("split")}>◫</button>
          <button className={p.mode === "read" ? "active" : ""} title="Xem (Ctrl+E)" onClick={() => p.setMode("read")}>👁</button>
        </div>
        {note.source === "pdf" && (
          <button onClick={() => p.onOpenPdf(note.key)} disabled={!note.has_file}
                  title={note.has_file ? "Mở file PDF gốc" : "Không có file PDF gốc"}>📕 PDF gốc</button>
        )}
        <button onClick={download} title="Tải về .md">⬇</button>
        <button className="danger" title="Xóa ghi chú" onClick={() => { if (confirm(`Xóa ghi chú “${note.title}”?`)) p.onDelete(note.key); }}>🗑</button>
      </div>

      {rawPdf && linkDraft === null && (
        <div className="banner warn">
          <div>⚠ Link PDF trong ghi chú không dùng được: {pdfLinkProblem(rawPdf)}</div>
          <div className="banner-actions">
            <button onClick={() => { setLinkDraft(rawPdf); setLinkError(null); }}>Sửa link</button>
            <button onClick={() => commit(setPdfLink(lastLocal.current, null))}>Gỡ</button>
          </div>
        </div>
      )}

      {note.has_conflict && (
        <div className="banner warn">
          <div>
            <b>⚠ Xung đột khi gộp.</b> Hai thiết bị cùng sửa một đoạn nên cả hai bản đang nằm trong các khối{" "}
            <code>{"<<<<<<<"}</code> … <code>{">>>>>>>"}</code>. Chọn cách giữ, hoặc tự sửa tay rồi xóa các dòng đánh dấu.
          </div>
          <div className="banner-actions">
            <button onClick={() => commit(resolveConflicts(text, "server"))}>Giữ bản máy chủ</button>
            <button onClick={() => commit(resolveConflicts(text, "mine"))}>Giữ bản của tôi</button>
            <button onClick={() => commit(resolveConflicts(text, "both"))}>Giữ cả hai</button>
          </div>
        </div>
      )}

      {showEdit && (
        <div className="format-bar" onMouseDown={(e) => e.preventDefault() /* bấm nút không làm khung soạn mất focus */}>
          <button title="Đậm (Ctrl+B)" onClick={() => wrap("**", "**", "đậm")}><b>B</b></button>
          <button title="Nghiêng (Ctrl+I)" onClick={() => wrap("*", "*", "nghiêng")}><i>I</i></button>
          <button title="Gạch ngang" onClick={() => wrap("~~", "~~", "văn bản")}><s>S</s></button>
          <button title="Mã" onClick={() => wrap("`", "`", "mã")}>{"</>"}</button>
          <button title="Tiêu đề" onClick={() => prefixLines("# ")}>H</button>
          <button title="Danh sách" onClick={() => prefixLines("- ")}>•</button>
          <button title="Việc cần làm" onClick={() => prefixLines("- [ ] ")}>☑</button>
          <button title="Trích dẫn" onClick={() => prefixLines("> ")}>❝</button>
          <button title="Liên kết web" onClick={() => wrap("[", "](https://)", "văn bản")}>🔗</button>
          <button title="Liên kết ghi chú [[ ]] (Ctrl+K)" onClick={() => wrap("[[", "]]", "ghi chú")}>[[ ]]</button>
        </div>
      )}

      <div className={"note-work" + ((pdfUrl && showPdf) || linkDraft !== null ? " with-pdf" : "")}>
        <div className={"editor-body " + p.mode}>
          {showEdit && (
            <div className="edit-wrap">
              <textarea ref={taRef} className="editor" value={text} spellCheck={false} style={{ fontSize: p.fontSize }}
                        placeholder="Bắt đầu viết… Dùng [[ để liên kết tới ghi chú khác, #thẻ để gắn thẻ, $công thức$, dán ảnh bằng Ctrl+V."
                        onChange={(e) => { commit(e.target.value); refreshAc(e.target.value, e.target.selectionStart); }}
                        onKeyDown={onKeyDown}
                        onPaste={onPaste} onDrop={onDropFiles}
                        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
                        onClick={(e) => refreshAc(e.currentTarget.value, e.currentTarget.selectionStart)}
                        onBlur={() => setTimeout(() => setAc(null), 150)} />
              {ac && (
                <ul className="ac-list" role="listbox">
                  {ac.items.map((t, i) => (
                    <li key={t} role="option" aria-selected={i === ac.index} className={i === ac.index ? "active" : ""}
                        onMouseDown={(e) => { e.preventDefault(); accept(t); }}>{t}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {showRead && (
            <div className="read-pane" ref={readRef} style={{ fontSize: p.fontSize }}>
              <Markdown text={maskFrontmatter(text)} exists={p.exists} onWikiLink={p.onOpenTitle} onTag={p.onTag} loadImage={p.loadImage}
                        onToggleTask={toggleTask} />
            </div>
          )}
        </div>
        {pdfUrl && showPdf ? (
          <PdfLinkPane url={pdfUrl} loadViaServer={p.loadPdfLink} onHide={() => { setShowPdf(false); setLinkDraft(null); }} onRemoveLink={removeLink}
                       onChangeLink={() => { setLinkDraft(linkDraft === null ? pdfUrl : null); setLinkError(null); }}>
            {linkForm}
          </PdfLinkPane>
        ) : linkDraft !== null && (
          <div className="pdf-link-pane">
            <div className="pane-toolbar">
              <span className="pane-title">🔗 PDF từ link</span>
              <span className="spacer" />
              <button title="Đóng (Esc)" onClick={() => setLinkDraft(null)}>✕</button>
            </div>
            {linkForm}
            <div className="empty-state pdf-link-empty">PDF sẽ hiện ở đây, cạnh ghi chú, để vừa đọc vừa ghi.</div>
          </div>
        )}
      </div>
    </div>
  );
}
