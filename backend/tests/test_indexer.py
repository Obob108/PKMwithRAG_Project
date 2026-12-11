from app.core.db import connect, init_db
from app.services.indexer import delete_note, index_note, upsert_note
from tests.fakes import FakeEmbedder, FakeStores
from tests.dbutil import fresh_conn, sqlite_only

RAG_A = "Retrieval augmented generation dung vector search va embeddings cho question answering"
RAG_B = "Embeddings va vector search giup retrieval augmented generation cho question answering tot hon"
PHO = "Cach nau pho bo voi hanh tay va que, ham xuong bo nhieu gio"


def _setup():
    conn = fresh_conn()
    conn.execute("INSERT INTO users(username, password_hash) VALUES ('a','x'), ('b','x')")
    conn.commit()
    return conn, FakeStores(), FakeEmbedder()


def _count(conn, sql, *args):
    return conn.execute(sql, args).fetchone()[0]


def test_index_creates_chunks_and_vectors():
    conn, stores, emb = _setup()
    nid = upsert_note(conn, 1, "A", "# Muc 1\n" + RAG_A + "\n\n# Muc 2\n" + PHO)
    assert index_note(conn, stores, emb, nid) == "ready"
    n_chunks = _count(conn, "SELECT COUNT(*) FROM chunks WHERE note_id = ?", nid)
    assert n_chunks == 2 and len(stores.get(1)) == 2
    assert conn.execute("SELECT status FROM notes WHERE id = ?", (nid,)).fetchone()[0] == "ready"


def test_semantic_links_only_for_similar_notes():
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", RAG_A)
    index_note(conn, stores, emb, a, link_threshold=0.5)
    b = upsert_note(conn, 1, "B", RAG_B)
    index_note(conn, stores, emb, b, link_threshold=0.5)
    c = upsert_note(conn, 1, "C", PHO)
    index_note(conn, stores, emb, c, link_threshold=0.5)
    links = conn.execute("SELECT src_note, dst_note, score FROM links WHERE type='semantic'").fetchall()
    assert [(r["src_note"], r["dst_note"]) for r in links] == [(b, a)]
    assert links[0]["score"] >= 0.5


def test_reindex_replaces_old_chunks_and_vectors():
    conn, stores, emb = _setup()
    nid = upsert_note(conn, 1, "A", RAG_A)
    index_note(conn, stores, emb, nid)
    old_ids = {r[0] for r in conn.execute("SELECT id FROM chunks WHERE note_id = ?", (nid,))}
    upsert_note(conn, 1, "A", PHO)  # doi noi dung
    index_note(conn, stores, emb, nid)
    new_ids = {r[0] for r in conn.execute("SELECT id FROM chunks WHERE note_id = ?", (nid,))}
    assert old_ids.isdisjoint(new_ids)
    assert set(stores.get(1).vectors) == new_ids


def test_unchanged_note_is_not_reindexed():
    conn, stores, emb = _setup()
    nid = upsert_note(conn, 1, "A", RAG_A)
    index_note(conn, stores, emb, nid)
    calls = emb.calls
    upsert_note(conn, 1, "A", RAG_A)
    index_note(conn, stores, emb, nid)
    assert emb.calls == calls
    index_note(conn, stores, emb, nid, force=True)
    assert emb.calls == calls + 1


def test_wikilink_resolves_when_target_created_later():
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", "Xem [[B]] de biet them.")
    index_note(conn, stores, emb, a)
    row = conn.execute("SELECT dst_note, dst_title FROM links WHERE type='wiki'").fetchone()
    assert row["dst_note"] is None and row["dst_title"] == "B"
    b = upsert_note(conn, 1, "B", "Noi dung B")
    index_note(conn, stores, emb, b)
    row = conn.execute("SELECT dst_note FROM links WHERE type='wiki'").fetchone()
    assert row["dst_note"] == b


def test_failure_marks_note_failed_and_keeps_old_index():
    conn, stores, emb = _setup()
    nid = upsert_note(conn, 1, "A", RAG_A)
    index_note(conn, stores, emb, nid)
    upsert_note(conn, 1, "A", PHO)
    emb.fail = True
    assert index_note(conn, stores, emb, nid) == "failed"
    row = conn.execute("SELECT status, error FROM notes WHERE id = ?", (nid,)).fetchone()
    assert row["status"] == "failed" and "boom" in row["error"]
    assert _count(conn, "SELECT COUNT(*) FROM chunks WHERE note_id = ?", nid) == 1
    assert len(stores.get(1)) == 1


def test_users_are_isolated():
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", RAG_A)
    index_note(conn, stores, emb, a, link_threshold=0.1)
    b = upsert_note(conn, 2, "B", RAG_B)  # user khac
    index_note(conn, stores, emb, b, link_threshold=0.1)
    assert _count(conn, "SELECT COUNT(*) FROM links WHERE type='semantic'") == 0
    assert len(stores.get(1)) == 1 and len(stores.get(2)) == 1


def test_delete_note_removes_vectors_and_links():
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", RAG_A)
    index_note(conn, stores, emb, a, link_threshold=0.5)
    b = upsert_note(conn, 1, "B", RAG_B)
    index_note(conn, stores, emb, b, link_threshold=0.5)
    delete_note(conn, stores, a)
    assert _count(conn, "SELECT COUNT(*) FROM links") == 0
    assert _count(conn, "SELECT COUNT(*) FROM notes WHERE id = ?", a) == 0
    assert len(stores.get(1)) == 1


def test_note_without_content_is_ready_with_no_chunks():
    conn, stores, emb = _setup()
    nid = upsert_note(conn, 1, "Rong", "")
    assert index_note(conn, stores, emb, nid) == "ready"
    assert _count(conn, "SELECT COUNT(*) FROM chunks") == 0


def test_reindex_keeps_incoming_links_from_other_notes():
    """B coi A la lang gieng gan nhat (canh B->A). Sua A khien lang gieng gan nhat cua A la C chu khong phai B:
    truoc day canh B->A mat theo chunk cu cua A; bay gio duoc noi lai toi chunk moi cua A."""
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", "alpha beta gamma delta")
    index_note(conn, stores, emb, a, link_top_k=1, link_threshold=0.4)
    b = upsert_note(conn, 1, "B", "alpha beta zeta eta")
    index_note(conn, stores, emb, b, link_top_k=1, link_threshold=0.4)
    c = upsert_note(conn, 1, "C", "alpha beta gamma delta epsilon")
    index_note(conn, stores, emb, c, link_top_k=1, link_threshold=0.4)
    assert _count(conn, "SELECT COUNT(*) FROM links WHERE src_note = ? AND dst_note = ?", b, a) == 1

    upsert_note(conn, 1, "A", "alpha beta gamma delta theta")
    index_note(conn, stores, emb, a, link_top_k=1, link_threshold=0.4)
    rows = conn.execute("SELECT src_note, dst_note, dst_chunk FROM links WHERE type = 'semantic' "
                        "AND ((src_note = ? AND dst_note = ?) OR (src_note = ? AND dst_note = ?))", (b, a, a, b)).fetchall()
    assert len(rows) == 1 and rows[0]["src_note"] == b
    new_chunk = conn.execute("SELECT id FROM chunks WHERE note_id = ?", (a,)).fetchone()[0]
    assert rows[0]["dst_chunk"] == new_chunk  # tro toi chunk MOI cua A


def test_reindex_does_not_relink_when_no_longer_similar_and_keeps_rejection():
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", "alpha beta gamma delta")
    index_note(conn, stores, emb, a, link_top_k=1, link_threshold=0.4)
    b = upsert_note(conn, 1, "B", "alpha beta zeta eta")
    index_note(conn, stores, emb, b, link_top_k=1, link_threshold=0.4)
    from app.services import notes as notes_svc
    notes_svc.set_link_status(conn, 1, b, a, "rejected")
    upsert_note(conn, 1, "A", "alpha beta gamma delta theta")
    index_note(conn, stores, emb, a, link_top_k=1, link_threshold=0.4)
    st = conn.execute("SELECT status FROM links WHERE type = 'semantic' AND src_note = ? AND dst_note = ?", (b, a)).fetchone()
    assert st is None or st[0] == "rejected"  # khong bao gio song lai thanh 'suggested'
    upsert_note(conn, 1, "A", "pho bo hanh tay que")  # khong con giong B
    index_note(conn, stores, emb, a, link_top_k=1, link_threshold=0.4)
    assert _count(conn, "SELECT COUNT(*) FROM links WHERE type = 'semantic' AND src_note = ? AND dst_note = ?", b, a) == 0


REFS = ("## Tài liệu tham khảo\n- Smith, J. (2010). Learning and memory. *Journal of Psychology*, 12(3), 1–10.\n"
        "- Brown, K., & Lee, M. (2015). Memory research. *Psychological Review*, 45(2), 20–30.\n"
        "- Nguyen, A. (2019). Studies of learning. *Science*, 300, 5–9.\n")
TOPIC_X = "# Nau an\nCach nau pho bo voi hanh tay va que, ham xuong bo nhieu gio cho nuoc dung trong."
TOPIC_Y = "# Thien van\nSao chổi quay quanh mat troi theo quy dao elip rat dai, duoi sao choi huong ra xa mat troi."


def _index_pair(skip):
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", TOPIC_X + "\n\n" + REFS)
    b = upsert_note(conn, 1, "B", TOPIC_Y + "\n\n" + REFS.replace("Smith, J. (2010)", "Tran, B. (2012)"))
    for nid in (a, b):
        index_note(conn, stores, emb, nid, link_threshold=0.5, skip_references=skip)
    return conn, a, b


def test_reference_lists_link_unrelated_notes_unless_skipped():
    """Hai ghi chu khac chu de chi giong nhau o danh sach tai lieu tham khao: mac dinh van bi noi (diem yeu da
    biet); bat skip_references thi khong con canh. Chunk tham khao van duoc lap chi muc (cho hoi dap)."""
    conn, a, b = _index_pair(skip=False)
    assert _count(conn, "SELECT COUNT(*) FROM links WHERE type = 'semantic'") >= 1
    conn, a, b = _index_pair(skip=True)
    assert _count(conn, "SELECT COUNT(*) FROM links WHERE type = 'semantic'") == 0
    assert _count(conn, "SELECT COUNT(*) FROM chunks WHERE heading LIKE '%Tài liệu tham khảo%'") == 2


def test_skip_references_keeps_real_content_links():
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", "# Muc\n" + RAG_A + "\n\n" + REFS)
    b = upsert_note(conn, 1, "B", "# Muc\n" + RAG_B)
    for nid in (a, b):
        index_note(conn, stores, emb, nid, link_threshold=0.5, skip_references=True)
    links = conn.execute("SELECT src_note, dst_note FROM links WHERE type = 'semantic'").fetchall()
    assert [(r["src_note"], r["dst_note"]) for r in links] == [(b, a)]


def _wiki(conn, src):
    return [(r["dst_title"], r["dst_note"]) for r in conn.execute(
        "SELECT dst_title, dst_note FROM links WHERE type='wiki' AND src_note = ? ORDER BY id", (src,))]


def test_wikilink_matches_title_ignoring_case_and_accents_like_the_ui():
    conn, stores, emb = _setup()
    b = upsert_note(conn, 1, "Ghi chú Đầu", "Noi dung B")
    index_note(conn, stores, emb, b)
    a = upsert_note(conn, 1, "A", "Xem [[ghi chu dau]] va [[Khong co]]")
    index_note(conn, stores, emb, a)
    assert _wiki(conn, a) == [("ghi chu dau", b), ("Khong co", None)]
    c = upsert_note(conn, 1, "KHÔNG CÓ", "x")  # tao sau: canh dang cho cung duoc noi
    index_note(conn, stores, emb, c)
    assert _wiki(conn, a) == [("ghi chu dau", b), ("Khong co", c)]


def test_deleting_target_keeps_wiki_edge_and_recreating_relinks_it():
    conn, stores, emb = _setup()
    a = upsert_note(conn, 1, "A", "Xem [[B]]")
    index_note(conn, stores, emb, a)
    b = upsert_note(conn, 1, "B", "Noi dung B")
    index_note(conn, stores, emb, b)
    delete_note(conn, stores, b)
    assert _wiki(conn, a) == [("B", None)]
    b2 = upsert_note(conn, 1, "B", "B moi")
    index_note(conn, stores, emb, b2)
    assert _wiki(conn, a) == [("B", b2)]  # khong can sua A


def test_renamed_target_no_longer_receives_old_title_edges():
    conn, stores, emb = _setup()
    b = upsert_note(conn, 1, "B", "Noi dung B")
    index_note(conn, stores, emb, b)
    a = upsert_note(conn, 1, "A", "Xem [[B]]")
    index_note(conn, stores, emb, a)
    assert _wiki(conn, a) == [("B", b)]
    conn.execute("UPDATE notes SET title = 'B2' WHERE id = ?", (b,))
    conn.commit()
    index_note(conn, stores, emb, b, force=True)
    assert _wiki(conn, a) == [("B", None)]
