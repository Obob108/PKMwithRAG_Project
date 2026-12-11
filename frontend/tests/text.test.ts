import test from "node:test";
import assert from "node:assert/strict";
import {
  buildLinkIndex, extractOutline, extractTags, extractWikiLinks, fold, fuzzyFilter, fuzzyScore, highlightParts, searchNotes,
  sharedTerms, wordCount, normalizePdfUrl, pdfLinkOf, pdfTitleFromUrl, setPdfLink, parseFrontmatter, maskFrontmatter, pdfLinkProblem, driveDownloadUrl, rawPdfLinkOf, renameWikiLinks,
} from "../src/lib/text.ts";

test("fold removes Vietnamese diacritics", () => {
  assert.equal(fold("Kế hoạch ĐỒ ÁN"), "ke hoach do an");
});

test("wiki links: aliases, headings, duplicates", () => {
  assert.deepEqual(extractWikiLinks("Xem [[RAG]] và [[Embedding|vector]], [[RAG]] lại, [[Note#muc]] [[ ]]"), ["RAG", "Embedding", "Note"]);
});

test("tags skip headings and code fences", () => {
  const t = "# Tiêu đề\nCó #rag và #ke-hoach/2026 #123\n```\n#trong-code\n```\nMã C# không phải thẻ";
  assert.deepEqual(extractTags(t), ["rag", "ke-hoach/2026"]);
});

test("outline skips code fences and reports line numbers", () => {
  const o = extractOutline("# A\ntext\n```\n# not heading\n```\n## B ##\n#tag");
  assert.deepEqual(o, [{ level: 1, text: "A", line: 0 }, { level: 2, text: "B", line: 5 }]);
});

test("word count", () => assert.equal(wordCount("  một hai\nba  "), 3));

test("fuzzy matching ignores diacritics and ranks tighter matches first", () => {
  assert.notEqual(fuzzyScore("khc", "Kế hoạch"), null);
  assert.notEqual(fuzzyScore("kehoach", "Kế hoạch"), null);
  assert.equal(fuzzyScore("zzz", "Kế hoạch"), null);
  const r = fuzzyFilter(["Chunking Strategy", "Citations and Grounding", "Chunk"], "chunk", (x) => x);
  assert.deepEqual(r.slice(0, 2).sort(), ["Chunk", "Chunking Strategy"]);
  assert.equal(r.length, 2);
});

test("searchNotes finds by terms in title or body without diacritics and gives snippets", () => {
  const notes = [
    { title: "Kế hoạch", content: "Việc cần làm tuần này: viết báo cáo chương hai" },
    { title: "Khác", content: "không liên quan" },
  ];
  const hits = searchNotes(notes, "ke hoach bao cao");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].note.title, "Kế hoạch");
  assert.ok(hits[0].snippet.includes("báo cáo"));
  assert.deepEqual(searchNotes(notes, "   "), []);
});

test("link index: resolved, unresolved, backlinks, case/diacritic-insensitive titles", () => {
  const notes = [
    { key: "a", title: "RAG", content: "xem [[Kế hoạch]] và [[Chưa có]]" },
    { key: "b", title: "Kế hoạch", content: "về [[rag]] và [[Kế hoạch]]" },
  ];
  const idx = buildLinkIndex(notes);
  assert.deepEqual(idx.outgoing.get("a"), [{ title: "Kế hoạch", key: "b" }, { title: "Chưa có", key: null }]);
  assert.deepEqual(idx.backlinks.get("b"), ["a"]);
  assert.deepEqual(idx.backlinks.get("a"), ["b"]);
  assert.equal(idx.backlinks.get("b")?.includes("b"), false); // tự liên kết không tính
});

test("shared terms ignore accents, case, short and common words; highlight keeps original text", () => {
  const t = sharedTerms("Chia tài liệu thành Chunk, lưu chunk_index và embedding", "mỗi chunk có chunk_index, embedding của tài liệu");
  assert.deepEqual([...t].sort(), ["chunk", "chunk_index", "embedding", "lieu", "tai"]);
  const parts = highlightParts("Tài liệu và Chunk", t);
  assert.deepEqual(parts.filter((p) => p.hit).map((p) => p.text), ["Tài", "liệu", "Chunk"]);
  assert.equal(parts.map((p) => p.text).join(""), "Tài liệu và Chunk");
  assert.deepEqual(highlightParts("abc", new Set()), [{ text: "abc", hit: false }]);
});

test("frontmatter: title and tags (inline list, comma list, YAML list) are read; body tags still count", async () => {
  const { parseFrontmatter, displayTitle, stripFrontmatter, extractTags } = await import("../src/lib/text.ts");
  const md = "---\ntitle: \"Học dựa trên dự án (PBL)\"\ntopic: New Ways to Learn\ntags: [project-based learning, Dewey]\n---\n# PBL\nNội dung #giao-duc\n";
  const fm = parseFrontmatter(md)!;
  assert.equal(fm.title, "Học dựa trên dự án (PBL)");
  assert.deepEqual(fm.tags, ["project-based-learning", "Dewey"]);
  assert.equal(displayTitle("09-hoc-dua-tren-du-an", md), "Học dựa trên dự án (PBL)");
  assert.equal(displayTitle("ten-file", "# Không có frontmatter"), "ten-file");
  assert.ok(stripFrontmatter(md).startsWith("# PBL"));
  assert.deepEqual(extractTags(md), ["project-based-learning", "Dewey", "giao-duc"]);
  assert.deepEqual(parseFrontmatter("---\ntags:\n  - a\n  - \"b c\"\nauthor: x\n---\nbody")!.tags, ["a", "b-c"]);
  assert.deepEqual(parseFrontmatter("---\ntags: a, #b\n---\n")!.tags, ["a", "b"]);
  assert.equal(parseFrontmatter("# A\n\n---\n\nB"), null); // đường kẻ ngang giữa bài không phải frontmatter
});

// ---------------------------------------------------------------- PDF đọc từ link

test("normalizePdfUrl: only http(s), share links become viewable", () => {
  assert.equal(normalizePdfUrl("javascript:alert(1)"), null);
  assert.equal(normalizePdfUrl("file:///C:/a.pdf"), null);
  assert.equal(normalizePdfUrl("  "), null);
  assert.equal(normalizePdfUrl("arxiv.org/pdf/1706.03762"), "https://arxiv.org/pdf/1706.03762");
  assert.equal(normalizePdfUrl("https://arxiv.org/abs/1706.03762v7"), "https://arxiv.org/pdf/1706.03762v7");
  assert.equal(normalizePdfUrl("https://drive.google.com/file/d/AbC_123-xyz/view?usp=sharing"), "https://drive.google.com/file/d/AbC_123-xyz/preview");
  assert.equal(normalizePdfUrl("https://www.dropbox.com/s/x/a.pdf?dl=0"), "https://www.dropbox.com/s/x/a.pdf?raw=1");
});

test("setPdfLink adds, replaces and removes the link, keeping other frontmatter", () => {
  const url = "https://example.com/paper.pdf";
  const added = setPdfLink("Nội dung", url);
  assert.equal(added, `---\npdf: ${url}\n---\nNội dung`);
  assert.equal(pdfLinkOf(added), url);
  const withFm = "---\ntitle: Bài báo\ntags: [rag]\n---\n# A";
  const a2 = setPdfLink(withFm, url);
  assert.equal(pdfLinkOf(a2), url);
  assert.equal(parseFrontmatter(a2)?.title, "Bài báo");
  assert.deepEqual(parseFrontmatter(a2)?.tags, ["rag"]);
  const replaced = setPdfLink(a2, "https://example.com/b.pdf");
  assert.equal(pdfLinkOf(replaced), "https://example.com/b.pdf");
  assert.equal(setPdfLink(a2, null), withFm);
  assert.equal(setPdfLink(added, null), "Nội dung"); // frontmatter rỗng thì bỏ cả khối
  assert.equal(setPdfLink("Không có link", null), "Không có link");
});

test("pdfLinkOf ignores invalid links and notes without frontmatter", () => {
  assert.equal(pdfLinkOf("pdf: https://x.com/a.pdf"), null); // không nằm trong frontmatter
  assert.equal(pdfLinkOf("---\npdf: javascript:alert(1)\n---\n"), null);
  assert.equal(pdfLinkOf("---\npdf: \"https://x.com/a.pdf\"\n---\n"), "https://x.com/a.pdf");
});

test("pdfTitleFromUrl uses the file name", () => {
  assert.equal(pdfTitleFromUrl("https://x.com/docs/Attention_Is_All.pdf"), "Ghi chú – Attention Is All");
  assert.equal(pdfTitleFromUrl("https://drive.google.com/file/d/abc/preview"), "Ghi chú PDF (Google Drive)");
});

test("maskFrontmatter hides the block but keeps line numbers", () => {
  const t = "---\npdf: https://x.com/a.pdf\ntitle: A\n---\n# H\nbody";
  const m = maskFrontmatter(t);
  assert.equal(m, "\n\n\n\n# H\nbody");
  assert.equal(m.split("\n").indexOf("# H"), t.split("\n").indexOf("# H"));
  assert.equal(maskFrontmatter("no fm"), "no fm");
});

test("Google Drive links: every file form, keep resourcekey, reject folders", () => {
  const id = "1AbCdEfGhIjKlMnOp_q-r";
  const prev = `https://drive.google.com/file/d/${id}/preview`;
  for (const l of [
    `https://drive.google.com/file/d/${id}/view?usp=drive_link`,
    `https://drive.google.com/file/u/0/d/${id}/view`,
    `https://drive.google.com/open?id=${id}`,
    `https://drive.google.com/uc?id=${id}&export=download`,
    `https://docs.google.com/file/d/${id}/edit`,
  ]) assert.equal(normalizePdfUrl(l), prev, l);
  assert.equal(normalizePdfUrl(`https://drive.google.com/file/d/${id}/view?resourcekey=0-xy`), `${prev}?resourcekey=0-xy`);
  assert.equal(normalizePdfUrl("https://drive.google.com/drive/folders/1AbCdEfGhIjKl"), null);
  assert.match(pdfLinkProblem("https://drive.google.com/drive/u/0/folders/1AbCdEfGhIjKl") ?? "", /THƯ MỤC/);
  assert.equal(pdfLinkProblem(`https://drive.google.com/file/d/${id}/view`), null);
  assert.equal(driveDownloadUrl(prev), `https://drive.google.com/uc?export=download&id=${id}`);
  assert.equal(driveDownloadUrl("https://example.com/a.pdf"), null);
  assert.equal(rawPdfLinkOf("---\npdf: https://drive.google.com/drive/folders/x\n---\n"), "https://drive.google.com/drive/folders/x");
});

test("renameWikiLinks: matches like link lookup (case/accents), keeps alias/heading, skips images", () => {
  const src = "Xem [[Ghi chú]], [[ghi chu|bí danh]], [[ GHI CHÚ #Mục]], [[Ghi chú khác]] và ![[Ghi chú.png]]";
  assert.equal(renameWikiLinks(src, "Ghi chú", "Sổ tay"),
    "Xem [[Sổ tay]], [[Sổ tay|bí danh]], [[Sổ tay#Mục]], [[Ghi chú khác]] và ![[Ghi chú.png]]");
  assert.equal(renameWikiLinks("không có liên kết", "A", "B"), "không có liên kết");
});
