import test from "node:test";
import assert from "node:assert/strict";
import {
  buildLinkIndex, extractOutline, extractTags, extractWikiLinks, fold, fuzzyFilter, fuzzyScore, highlightParts, searchNotes,
  sharedTerms, wordCount,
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
