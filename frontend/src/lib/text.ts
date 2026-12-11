// Hàm xử lý văn bản thuần (không phụ thuộc React): tìm kiếm, liên kết [[wiki]], thẻ, dàn ý.

/** Bỏ dấu tiếng Việt, hạ chữ thường: "Kế hoạch" -> "ke hoach". */
export function fold(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
}

const WIKI_RE = /\[\[([^\[\]|#]+?)(?:[#|][^\[\]]*)?\]\]/g; // cùng quy tắc với backend

const IMAGE_EXT = /\.(png|jpe?g|gif|webp)$/i;

/** ![[ảnh.png]] là ảnh đính kèm (không phải liên kết tới ghi chú); ![[Ghi chú]] vẫn tính là liên kết. */
export function isImageEmbed(text: string, index: number, target: string): boolean {
  return index > 0 && text[index - 1] === "!" && IMAGE_EXT.test(target);
}

export function extractWikiLinks(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(WIKI_RE)) {
    const t = m[1].trim();
    if (!t || isImageEmbed(text, m.index ?? 0, t)) continue;
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

function* visibleLines(text: string): Generator<[string, number]> {
  let fence: string | null = null;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*(```+|~~~+)/);
    if (m) {
      if (fence === null) fence = m[1][0];
      else if (m[1][0] === fence) fence = null;
      continue;
    }
    if (fence === null) yield [lines[i], i];
  }
}

// ---------------------------------------------------------------- frontmatter YAML (kiểu Obsidian)
const FRONTMATTER_RE = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;

export interface Frontmatter {
  title: string | null;
  tags: string[];
  end: number; // vị trí ngay sau khối frontmatter trong văn bản
}

const unquote = (v: string) => v.trim().replace(/^(["'])(.*)\1$/, "$2").trim();
// thẻ trong frontmatter có thể có khoảng trắng ("project-based learning"): đổi thành "-" như thẻ #… của Obsidian
const normTag = (v: string) => unquote(v).replace(/^#/, "").trim().replace(/\s+/g, "-");

/** Đọc `title:` và `tags:` (dạng [a, b] / a, b / danh sách "- a") trong khối frontmatter ở đầu ghi chú. */
export function parseFrontmatter(text: string): Frontmatter | null {
  const m = FRONTMATTER_RE.exec(text);
  if (!m) return null;
  const lines = m[1].split(/\r?\n/);
  let title: string | null = null;
  const tags: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(lines[i]);
    if (!kv) continue;
    const key = kv[1].toLowerCase();
    const val = kv[2].trim();
    if (key === "title" && val) title = unquote(val) || null;
    if (key === "tags" || key === "tag") {
      let items: string[] = [];
      if (val.startsWith("[")) items = val.replace(/^\[|\]$/g, "").split(",");
      else if (val) items = val.split(",");
      else for (let j = i + 1; j < lines.length && /^\s*-\s+/.test(lines[j]); j++) items.push(lines[j].replace(/^\s*-\s+/, ""));
      for (const t of items.map(normTag)) if (t && !tags.includes(t)) tags.push(t);
    }
  }
  return { title, tags, end: m[0].length };
}

/** Bỏ khối frontmatter ở đầu (để xem trước / đếm từ...). */
export function stripFrontmatter(text: string): string {
  const fm = parseFrontmatter(text);
  return fm ? text.slice(fm.end) : text;
}

// ---------------------------------------------------------------- PDF đọc từ link (không lưu file)
// Ghi chú chỉ lưu ĐƯỜNG LINK trong frontmatter (`pdf: https://...`), không tải file PDF về máy chủ. Nằm trong frontmatter
// nên đồng bộ / ngoại tuyến / gộp ba chiều như nội dung thường, và backend bỏ frontmatter khi embedding (link không làm
// nhiễu liên kết ngữ nghĩa).
const PDF_KEY_RE = /^(pdf|pdf_url|pdf-url)\s*:\s*(.*)$/i;

/** Chuẩn hóa link người dùng dán vào; trả null nếu không phải http(s). Đổi một số link chia sẻ sang dạng xem được. */
export function normalizePdfUrl(input: string): string | null {
  let s = input.trim().replace(/^<|>$/g, "");
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) {
    if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(s)) s = "https://" + s; // "arxiv.org/pdf/..." thiếu https://
    else return null;
  }
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase();
  // Google Drive (mọi dạng link file) → /file/d/<id>/preview, giữ resourcekey (file chia sẻ cũ cần nó).
  // Link THƯ MỤC / link Drive không nhận ra được thì từ chối (nhúng vào sẽ ra lỗi 400 của Google).
  if (host === "drive.google.com" || host === "docs.google.com") {
    const id = driveFileId(u);
    if (!id) return null;
    const rk = u.searchParams.get("resourcekey");
    return `https://drive.google.com/file/d/${id}/preview${rk ? `?resourcekey=${encodeURIComponent(rk)}` : ""}`;
  }
  // arXiv: trang tóm tắt /abs/<id> → file /pdf/<id>
  const arx = /^\/abs\/(.+)$/.exec(u.pathname);
  if ((host === "arxiv.org" || host === "www.arxiv.org") && arx) return `https://arxiv.org/pdf/${arx[1]}`;
  // Dropbox: dl=0 mở trang của Dropbox → raw=1 trả thẳng file
  if (host.endsWith("dropbox.com") && u.searchParams.has("dl")) {
    u.searchParams.delete("dl");
    u.searchParams.set("raw", "1");
  }
  return u.toString();
}

const DRIVE_ID = /^[\w-]{10,}$/;

/** id file Google Drive trong các dạng: /file/d/<id>/…, /file/u/0/d/<id>/…, open?id=, uc?id=, docs.google.com/file/d/<id>. */
export function driveFileId(u: URL): string | null {
  const m = /\/file\/(?:u\/\d+\/)?d\/([\w-]+)/.exec(u.pathname);
  const id = m?.[1] ?? u.searchParams.get("id");
  return id && DRIVE_ID.test(id) ? id : null;
}

/** Lý do một link không dùng được (để báo cho người dùng), null nếu link ổn. */
export function pdfLinkProblem(input: string): string | null {
  if (normalizePdfUrl(input)) return null;
  if (/drive\.google\.com\/drive\/(u\/\d+\/)?folders\//.test(input))
    return "Đây là link THƯ MỤC Google Drive. Hãy mở file PDF trong thư mục, bấm Chia sẻ → Sao chép đường liên kết rồi dán link của file.";
  if (/(drive|docs)\.google\.com/.test(input))
    return "Không nhận ra link file Google Drive. Link đúng có dạng https://drive.google.com/file/d/…/view";
  return "Link không hợp lệ: cần bắt đầu bằng http:// hoặc https://";
}

/** Link tải thẳng file của Google Drive (cho máy chủ tải hộ), null nếu không phải link Drive. */
export function driveDownloadUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname !== "drive.google.com") return null;
    const id = driveFileId(u);
    if (!id) return null;
    const rk = u.searchParams.get("resourcekey");
    return `https://drive.google.com/uc?export=download&id=${id}${rk ? `&resourcekey=${encodeURIComponent(rk)}` : ""}`;
  } catch {
    return null;
  }
}

/** Link PDF gắn với ghi chú (khóa `pdf:` trong frontmatter), null nếu không có / không hợp lệ. */
export function pdfLinkOf(text: string): string | null {
  const m = FRONTMATTER_RE.exec(text);
  if (!m) return null;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = PDF_KEY_RE.exec(line);
    if (kv) return normalizePdfUrl(unquote(kv[2]));
  }
  return null;
}

/** Giá trị thô của khóa `pdf:` (kể cả khi không hợp lệ), để báo lỗi thay vì lặng lẽ không hiện gì. */
export function rawPdfLinkOf(text: string): string | null {
  const m = FRONTMATTER_RE.exec(text);
  if (!m) return null;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = PDF_KEY_RE.exec(line);
    if (kv) return unquote(kv[2]) || null;
  }
  return null;
}

/** Gắn / đổi / gỡ (url = null) link PDF trong frontmatter, giữ nguyên các dòng frontmatter khác. */
export function setPdfLink(text: string, url: string | null): string {
  const m = FRONTMATTER_RE.exec(text);
  const line = url ? `pdf: ${url}` : null;
  if (!m) return line ? `---\n${line}\n---\n${text.replace(/^﻿/, "")}` : text;
  const lines = m[1].split(/\r?\n/);
  const at = lines.findIndex((l) => PDF_KEY_RE.test(l));
  if (at >= 0) {
    if (line) lines[at] = line;
    else lines.splice(at, 1);
  } else if (line) {
    lines.push(line);
  } else {
    return text;
  }
  const rest = text.slice(m[0].length);
  const body = lines.filter((l, i) => l.trim() || i < lines.length - 1);
  if (body.every((l) => !l.trim())) return rest; // frontmatter chỉ còn rỗng: bỏ luôn khối
  return `---\n${body.join("\n")}\n---\n${rest}`;
}

/** Tên gợi ý cho ghi chú từ link: tên file trong đường dẫn, bỏ đuôi .pdf. */
export function pdfTitleFromUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname === "drive.google.com") return "Ghi chú PDF (Google Drive)";
    const last = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() ?? "");
    const name = last.replace(/\.pdf$/i, "").replace(/[_+]+/g, " ").trim();
    return name ? `Ghi chú – ${name}` : `Ghi chú PDF – ${u.hostname}`;
  } catch {
    return "Ghi chú PDF";
  }
}

/** Thay khối frontmatter bằng đúng số dòng trống: chế độ xem không hiện `---`/`pdf: …` nhưng số dòng (Dàn ý,
 * nhảy tới dòng) giữ nguyên. */
export function maskFrontmatter(text: string): string {
  const m = FRONTMATTER_RE.exec(text);
  if (!m) return text;
  return "\n".repeat(m[0].split("\n").length - 1) + text.slice(m[0].length);
}

/** Tiêu đề để HIỂN THỊ: `title:` trong frontmatter nếu có, ngược lại tiêu đề lưu (tên file). */
export function displayTitle(title: string, content: string): string {
  return parseFrontmatter(content)?.title || title;
}

export function extractTags(text: string): string[] {
  const fm = parseFrontmatter(text);
  const out: string[] = fm ? [...fm.tags] : [];
  if (fm) text = text.slice(fm.end);
  const re = /(^|[\s(])#([\p{L}\p{N}_\/-]*[\p{L}_\/-][\p{L}\p{N}_\/-]*)/gu;
  for (const [line] of visibleLines(text)) {
    if (/^#{1,6}\s/.test(line)) continue; // tiêu đề, không phải thẻ
    for (const m of line.matchAll(re)) if (!out.includes(m[2])) out.push(m[2]);
  }
  return out;
}

export interface OutlineItem {
  level: number;
  text: string;
  line: number;
}

export function extractOutline(text: string): OutlineItem[] {
  const out: OutlineItem[] = [];
  for (const [line, i] of visibleLines(text)) {
    const m = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (m && m[2]) out.push({ level: m[1].length, text: m[2], line: i });
  }
  return out;
}

/**
 * Đổi mọi [[Tên cũ]] / [[Tên cũ|bí danh]] / [[Tên cũ#mục]] thành tên mới. So khớp như khi mở liên kết (fold: không
 * phân biệt hoa thường, dấu), nên [[ghi chu]] trỏ tới "Ghi chú" cũng được đổi. Bỏ qua ảnh đính kèm ![[x.png]].
 */
export function renameWikiLinks(text: string, oldTitle: string, newTitle: string): string {
  const old = fold(oldTitle.trim());
  return text.replace(/\[\[([^\[\]|#]+?)(?=[\]|#])/g, (m, target: string, at: number) =>
    fold(target.trim()) === old && !isImageEmbed(text, at, target.trim()) ? `[[${newTitle.trim()}` : m);
}

export function wordCount(text: string): number {
  return (text.match(/\S+/g) ?? []).length;
}

/** Điểm khớp mờ (subsequence, bỏ dấu); null = không khớp. */
export function fuzzyScore(query: string, text: string): number | null {
  const q = fold(query).replace(/\s+/g, "");
  const t = fold(text);
  if (!q) return 0;
  let from = 0;
  let prev = -2;
  let score = 0;
  for (const ch of q) {
    const idx = t.indexOf(ch, from);
    if (idx < 0) return null;
    score += 1;
    if (idx === prev + 1) score += 3;
    if (idx === 0 || /[\s\-_/.]/.test(t[idx - 1])) score += 2;
    prev = idx;
    from = idx + 1;
  }
  if (t.includes(q)) score += 10;
  if (t.startsWith(q)) score += 5;
  return score - t.length * 0.01;
}

export function fuzzyFilter<T>(items: T[], query: string, getText: (x: T) => string, limit = 50): T[] {
  const scored: [T, number][] = [];
  for (const it of items) {
    const s = fuzzyScore(query, getText(it));
    if (s !== null) scored.push([it, s]);
  }
  scored.sort((a, b) => b[1] - a[1]);
  return scored.slice(0, limit).map((x) => x[0]);
}

export interface SearchHit<T> {
  note: T;
  snippet: string;
  score: number;
}

/** Tìm theo từ khóa (không phân biệt dấu/hoa-thường) trong tiêu đề và nội dung. Mọi từ đều phải có mặt. */
export function searchNotes<T extends { title: string; content: string }>(
  notes: T[], query: string, limit = 50,
): SearchHit<T>[] {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const hits: SearchHit<T>[] = [];
  for (const note of notes) {
    const title = fold(note.title);
    const raw = note.content.normalize("NFC");
    const body = fold(raw);
    if (!terms.every((t) => title.includes(t) || body.includes(t))) continue;
    let score = 0;
    for (const t of terms) score += (title.includes(t) ? 10 : 0) + (body.includes(t) ? 1 : 0);
    const first = terms.map((t) => body.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
    let snippet = "";
    if (first !== undefined) {
      const start = Math.max(0, first - 40);
      snippet = (start > 0 ? "…" : "") + raw.slice(start, first + 100).replace(/\s+/g, " ").trim();
    } else {
      snippet = raw.slice(0, 120).replace(/\s+/g, " ").trim();
    }
    hits.push({ note, snippet, score });
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

export interface LinkIndex {
  titleToKey: Map<string, string>;
  outgoing: Map<string, { title: string; key: string | null }[]>;
  backlinks: Map<string, string[]>;
}

/** Chỉ số liên kết [[wiki]] tính ngay trên máy (hoạt động cả khi ngoại tuyến), khớp tiêu đề không phân biệt hoa-thường/dấu. */
export function buildLinkIndex(notes: { key: string; title: string; content: string }[]): LinkIndex {
  const titleToKey = new Map<string, string>();
  for (const n of notes) if (!titleToKey.has(fold(n.title))) titleToKey.set(fold(n.title), n.key);
  const outgoing = new Map<string, { title: string; key: string | null }[]>();
  const backlinks = new Map<string, string[]>();
  for (const n of notes) {
    const out = extractWikiLinks(n.content).map((title) => ({ title, key: titleToKey.get(fold(title)) ?? null }));
    outgoing.set(n.key, out);
    for (const l of out) {
      if (l.key === null || l.key === n.key) continue;
      const arr = backlinks.get(l.key) ?? [];
      if (!arr.includes(n.key)) arr.push(n.key);
      backlinks.set(l.key, arr);
    }
  }
  return { titleToKey, outgoing, backlinks };
}

// ---------------------------------------------------------------- giải thích gợi ý liên kết
const STOP = new Set([
  "cac", "cua", "cho", "duoc", "nhung", "mot", "nay", "voi", "khong", "trong", "hoac", "neu", "thi", "nhu", "khi",
  "con", "rat", "the", "and", "for", "with", "from", "that", "this", "are", "not", "can", "has", "have", "its",
]);
const TERM_RE = /[\p{L}\p{N}_]+/gu;

/** Từ (đã bỏ dấu, chữ thường) xuất hiện ở cả hai đoạn, bỏ từ quá ngắn và từ phổ biến. */
export function sharedTerms(a: string, b: string): Set<string> {
  const terms = (s: string) => new Set((fold(s).match(TERM_RE) ?? []).filter((w) => w.length >= 3 && !STOP.has(w)));
  const tb = terms(b);
  return new Set([...terms(a)].filter((w) => tb.has(w)));
}

/** Tách văn bản thành các mảnh, đánh dấu mảnh là từ chung (để tô sáng). Giữ nguyên chữ gốc có dấu. */
export function highlightParts(text: string, terms: Set<string>): { text: string; hit: boolean }[] {
  if (terms.size === 0) return [{ text, hit: false }];
  const out: { text: string; hit: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(TERM_RE)) {
    if (!terms.has(fold(m[0]))) continue;
    const i = m.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i), hit: false });
    out.push({ text: m[0], hit: true });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), hit: false });
  return out;
}
