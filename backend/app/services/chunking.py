"""Tach ghi chu Markdown thanh chunk va trich wiki-link [[...]].

Chunk theo heading truoc, sau do gom cac doan van den ~max_chars ky tu
(xap xi 300-500 token cho tieng Viet/Anh), co chong lan nhe giua cac chunk.
Gioi han v1: khoi code co dong trong se bi cat o dong trong.
"""
import re
from dataclasses import dataclass

HEADING_RE = re.compile(r"^(#{1,6})\s+(.*\S)\s*$")
FENCE_RE = re.compile(r"^\s*(```|~~~)")
WIKILINK_RE = re.compile(r"\[\[([^\[\]|#]+?)(?:[#|][^\[\]]*)?\]\]")
# ![[anh.png]] la anh dinh kem, khong phai lien ket toi ghi chu; bo khoi van ban dua vao embedding.
IMAGE_EXT_RE = re.compile(r"\.(png|jpe?g|gif|webp)$", re.IGNORECASE)
IMAGE_EMBED_RE = re.compile(r"!\[\[[^\[\]\n]+?\.(?:png|jpe?g|gif|webp)(?:\|\d+)?\]\]", re.IGNORECASE)
SENTENCE_RE = re.compile(r"(?<=[.!?。])\s+")
PARAGRAPH_RE = re.compile(r"\n\s*\n")
# Frontmatter YAML o dau file (kieu Obsidian): --- ... --- . Moi ghi chu co cung cau truc "title/topic/tags" nen
# neu dua vao embedding thi doan dau cua hai ghi chu khong lien quan van giong nhau -> sinh lien ket ngu nghia gia.
FRONTMATTER_RE = re.compile(r"\A\ufeff?---[ \t]*\r?\n(.*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|\Z)", re.DOTALL)
FM_TITLE_RE = re.compile(r"^title\s*:\s*(.+?)\s*$", re.MULTILINE)


def strip_frontmatter(text: str) -> str:
    """Bo khoi frontmatter YAML o dau; giu lai gia tri `title:` (co nghia) lam dong dau tien."""
    m = FRONTMATTER_RE.match(text)
    if not m:
        return text
    rest = text[m.end():]
    t = FM_TITLE_RE.search(m.group(1))
    title = t.group(1).strip().strip("\"'") if t else ""
    return f"{title}\n\n{rest}" if title else rest


# Muc tai lieu tham khao: danh sach trich dan (APA...) cua MOI ghi chu deu trong rat giong nhau voi mo hinh embedding,
# nen hai ghi chu khong lien quan van bi noi voi nhau qua hai danh sach nay. Bo qua chung KHI TINH LIEN KET NGU NGHIA
# (van giu cho hoi dap RAG: hoi "nguon cua X la gi" van tra loi duoc). Xem LINK_SKIP_REFERENCES trong config.
REF_HEADING_RE = re.compile(
    r"^\s*(?:[\dIVX]+[.)]?\s*)?(?:tài liệu tham khảo|tai lieu tham khao|nguồn tham khảo|tham khảo|references?|"
    r"bibliography|works cited|citations?)\s*:?\s*$",
    re.IGNORECASE,
)
CITATION_LINE_RE = re.compile(r"^\s*(?:[-*]|\d+[.)])?\s*[^\n]{0,200}?\((?:19|20)\d{2}[a-z]?(?:;[^)]*)?\)")


def is_reference_chunk(heading: str, text: str) -> bool:
    """Chunk thuoc muc tai lieu tham khao: tieu de muc cuoi cung la "Tai lieu tham khao"/"References"..., HOAC
    >= 60% so dong (toi thieu 3 dong) la trich dan dang "Tac gia (nam)" (danh sach khong co tieu de rieng)."""
    last = (heading or "").split(" > ")[-1]
    if REF_HEADING_RE.match(last):
        return True
    lines = [x for x in (text or "").splitlines() if x.strip()]
    if len(lines) < 3:
        return False
    return sum(1 for x in lines if CITATION_LINE_RE.match(x)) / len(lines) >= 0.6


@dataclass(frozen=True)
class Chunk:
    idx: int
    heading: str
    text: str

    def embed_text(self) -> str:
        """Van ban dua vao model embedding: them heading de co ngu canh."""
        text = IMAGE_EMBED_RE.sub("", self.text)
        return f"{self.heading}\n{text}" if self.heading else text


def extract_wikilinks(text: str) -> list[str]:
    """Tra ve danh sach tieu de trong [[...]], giu thu tu, khong trung lap."""
    titles: list[str] = []
    for m in WIKILINK_RE.finditer(text):
        title = m.group(1).strip()
        if m.start() > 0 and text[m.start() - 1] == "!" and IMAGE_EXT_RE.search(title):
            continue  # anh nhung, khong phai lien ket
        if title and title not in titles:
            titles.append(title)
    return titles


def _split_sections(text: str) -> list[tuple[str, str]]:
    sections: list[tuple[str, str]] = []
    stack: list[tuple[int, str]] = []
    buf: list[str] = []
    in_fence = False
    current = ""

    def flush() -> None:
        body = "\n".join(buf).strip()
        if body:
            sections.append((current, body))
        buf.clear()

    for line in text.splitlines():
        if FENCE_RE.match(line):
            in_fence = not in_fence
            buf.append(line)
            continue
        m = None if in_fence else HEADING_RE.match(line)
        if m:
            flush()
            level, title = len(m.group(1)), m.group(2)
            while stack and stack[-1][0] >= level:
                stack.pop()
            stack.append((level, title))
            current = " > ".join(t for _, t in stack)
        else:
            buf.append(line)
    flush()
    return sections


def _split_long(paragraph: str, max_chars: int) -> list[str]:
    if len(paragraph) <= max_chars:
        return [paragraph]
    pieces: list[str] = []
    cur = ""
    for sentence in SENTENCE_RE.split(paragraph):
        while len(sentence) > max_chars:  # cau qua dai: cat cung
            if cur:
                pieces.append(cur)
                cur = ""
            pieces.append(sentence[:max_chars])
            sentence = sentence[max_chars:]
        if cur and len(cur) + 1 + len(sentence) > max_chars:
            pieces.append(cur)
            cur = sentence
        else:
            cur = f"{cur} {sentence}".strip() if cur else sentence
    if cur:
        pieces.append(cur)
    return pieces


def chunk_markdown(text: str, max_chars: int = 1500, overlap_chars: int = 200) -> list[Chunk]:
    chunks: list[Chunk] = []
    for heading, body in _split_sections(strip_frontmatter(text)):
        pieces: list[str] = []
        for para in PARAGRAPH_RE.split(body):
            para = para.strip()
            if para:
                pieces.extend(_split_long(para, max_chars))

        cur: list[str] = []
        size = 0
        for piece in pieces:
            add = len(piece) + (2 if cur else 0)
            if cur and size + add > max_chars:
                chunks.append(Chunk(len(chunks), heading, "\n\n".join(cur)))
                tail = cur[-1] if len(cur[-1]) <= overlap_chars else None
                cur = [tail] if tail else []
                size = len(tail) if tail else 0
                add = len(piece) + (2 if cur else 0)
            cur.append(piece)
            size += add
        if cur:
            chunks.append(Chunk(len(chunks), heading, "\n\n".join(cur)))
    return chunks
