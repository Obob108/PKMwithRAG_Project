"""Pipeline lap chi muc: ghi chu -> chunk -> embed -> SQLite + FAISS -> canh lien ket.

Thu tu trong index_note (de han che trang thai nua chung khi loi):
  1. Chunk + embed (cham, chua dong vao DB hay FAISS).
  2. Tim lang gieng cho chunk moi TRUOC khi dong vao chi muc, bo qua vector cu cua chinh ghi chu.
  3. Xoa chunk/canh cu, ghi chunk/canh moi, cap nhat FAISS, roi moi commit.
Neu FAISS va SQLite lech nhau (hiem), chay lai reindex toan bo.

Gioi han v1: moi canh semantic chi luu mot chieu (chunk moi -> lang gieng); truy van doc
canh hai chieu bang src OR dst. Chua tinh lai canh cua ghi chu cu khi ghi chu moi xuat hien
(chi canh xuat phat tu chunk moi).
"""
import hashlib
import logging
import unicodedata

import numpy as np

from . import notes as notes_svc
from .chunking import chunk_markdown, extract_wikilinks, is_reference_chunk

log = logging.getLogger(__name__)


def fold_title(s: str) -> str:
    """So khop tieu de [[lien ket]] nhu giao dien (frontend/src/lib/text.ts fold): khong phan biet hoa thuong, dau."""
    s = unicodedata.normalize("NFD", (s or "").strip().lower())
    return "".join(c for c in s if not "\u0300" <= c <= "\u036f").replace("đ", "d")


def _hash(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def upsert_note(conn, user_id: int, title: str, content: str, source: str = "md") -> int:
    """Tao hoac cap nhat ghi chu theo (user_id, title). Noi dung khong doi thi giu nguyen.

    Cap nhat di qua dich vu ghi chu (tang version, ghi su kien), nhu mot thiet bi dong bo day du.
    """
    row = conn.execute(
        "SELECT id, content, source, version FROM notes WHERE user_id = ? AND title = ?", (user_id, title)
    ).fetchone()
    if row is None:
        return notes_svc.create_note(conn, user_id, title, content, source=source)["id"]
    if row["content"] != content:
        notes_svc.update_note(conn, user_id, row["id"], content=content, base_version=row["version"])
    if row["source"] != source:
        conn.execute("UPDATE notes SET source = ?, status = 'pending' WHERE id = ?", (source, row["id"]))
        conn.commit()
    return row["id"]


def index_note(
    conn,
    stores,
    embedder,
    note_id: int,
    *,
    link_top_k: int = 5,
    link_threshold: float = 0.65,
    skip_references: bool = False,
    force: bool = False,
) -> str:
    """Lap chi muc mot ghi chu. Tra ve trang thai cuoi: 'ready' hoac 'failed'."""
    note = conn.execute("SELECT * FROM notes WHERE id = ?", (note_id,)).fetchone()
    if note is None:
        raise ValueError(f"Khong co ghi chu id={note_id}")

    content_hash = _hash(note["content"])
    if not force and note["status"] == "ready" and note["content_hash"] == content_hash:
        return "ready"

    conn.execute("UPDATE notes SET status = 'indexing', error = NULL WHERE id = ?", (note_id,))
    conn.commit()

    try:
        chunks = chunk_markdown(note["content"])
        vectors = (
            embedder.encode([c.embed_text() for c in chunks])
            if chunks
            else np.zeros((0, 0), dtype="float32")
        )
        store = stores.get(note["user_id"], conn=conn)
        _replace_index(conn, store, note, chunks, vectors, link_top_k, link_threshold, skip_references)
        conn.execute(
            "UPDATE notes SET status = 'ready', content_hash = ?, error = NULL, "
            "updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (content_hash, note_id),
        )
        conn.commit()
        return "ready"
    except Exception as exc:  # noqa: BLE001
        conn.rollback()
        log.exception("Lap chi muc that bai cho ghi chu %s", note_id)
        conn.execute(
            "UPDATE notes SET status = 'failed', error = ? WHERE id = ?", (str(exc)[:500], note_id)
        )
        conn.commit()
        return "failed"


def _replace_index(conn, store, note, chunks, vectors, link_top_k, link_threshold,
                   skip_references: bool = False) -> None:
    note_id, user_id = note["id"], note["user_id"]
    old_ids = [r[0] for r in conn.execute("SELECT id FROM chunks WHERE note_id = ?", (note_id,))]
    old_set = set(old_ids)

    # 1) Lang gieng cua chunk moi (vector cu cua chinh ghi chu nay bi bo qua).
    #    skip_references: chunk tai lieu tham khao khong tao canh va khong duoc lam dich (xem chunking.py).
    is_ref_new = [skip_references and is_reference_chunk(c.heading, c.text) for c in chunks]
    ref_cache: dict[int, bool] = {}

    def is_ref_db(cids) -> None:
        need = [c for c in cids if c not in ref_cache]
        if need:
            marks = ",".join("?" * len(need))
            for r in conn.execute(f"SELECT id, heading, text FROM chunks WHERE id IN ({marks})", need):
                ref_cache[r["id"]] = is_reference_chunk(r["heading"], r["text"])

    neighbors: list[list[tuple[int, float]]] = []
    for vec, ref in zip(vectors, is_ref_new):
        if ref:
            neighbors.append([])
            continue
        extra = 3 * link_top_k if skip_references else 0  # lay du de con du top-k sau khi loc chunk tham khao
        hits = store.search(vec, link_top_k + len(old_ids) + extra)
        hits = [(cid, s) for cid, s in hits if cid not in old_set and s >= link_threshold]
        if skip_references and hits:
            is_ref_db([cid for cid, _ in hits])
            hits = [(cid, s) for cid, s in hits if not ref_cache.get(cid, False)]
        neighbors.append(hits[:link_top_k])

    # 1b) Canh semantic tu ghi chu KHAC tro vao chunk cu cua ghi chu nay. Chung se bi xoa theo chunk cu
    #     (ON DELETE CASCADE), nen ghi lai de noi lai o buoc 4b.
    incoming = conn.execute(
        "SELECT DISTINCT src_note, src_chunk FROM links WHERE user_id = ? AND type = 'semantic' "
        "AND dst_note = ? AND src_note != ? AND src_chunk IS NOT NULL",
        (user_id, note_id, note_id),
    ).fetchall()

    # 2) Xoa chunk cu (cascade xoa canh tro toi chunk cu) va canh xuat phat tu ghi chu nay.
    conn.execute("DELETE FROM links WHERE src_note = ?", (note_id,))
    conn.execute("DELETE FROM chunks WHERE note_id = ?", (note_id,))

    # 3) Ghi chunk moi.
    new_ids: list[int] = []
    for chunk in chunks:
        cur = conn.execute(
            "INSERT INTO chunks(note_id, user_id, idx, heading, text) VALUES (?, ?, ?, ?, ?) RETURNING id",
            (note_id, user_id, chunk.idx, chunk.heading, chunk.text),
        )
        new_ids.append(cur.fetchone()[0])

    # 4) Canh semantic.
    dst_ids = {cid for hits in neighbors for cid, _ in hits}
    note_of: dict[int, int] = {}
    if dst_ids:
        marks = ",".join("?" * len(dst_ids))
        for r in conn.execute(f"SELECT id, note_id FROM chunks WHERE id IN ({marks})", list(dst_ids)):
            note_of[r["id"]] = r["note_id"]
    # Quyet dinh cua nguoi dung (chap nhan/bo qua) giu nguyen qua cac lan lap chi muc.
    decided = {
        (r["note_b"] if r["note_a"] == note_id else r["note_a"]): r["status"]
        for r in conn.execute(
            "SELECT note_a, note_b, status FROM link_decisions "
            "WHERE user_id = ? AND (note_a = ? OR note_b = ?)",
            (user_id, note_id, note_id),
        )
    }
    for src_chunk, hits in zip(new_ids, neighbors):
        for dst_chunk, score in hits:
            dst_note = note_of.get(dst_chunk)
            if dst_note is None or dst_note == note_id:
                continue
            conn.execute(
                "INSERT INTO links(user_id, src_note, dst_note, src_chunk, dst_chunk, type, score, status) "
                "VALUES (?, ?, ?, ?, ?, 'semantic', ?, ?)",
                (user_id, note_id, dst_note, src_chunk, dst_chunk, score, decided.get(dst_note, "suggested")),
            )

    # 4b) Noi lai canh tu ghi chu khac: chunk nguon cu tro toi chunk MOI giong no nhat, neu van vuot nguong.
    #     Truoc day lap chi muc lai X lam mat cac canh nay cho den khi ghi chu kia duoc lap chi muc lai
    #     (vd B coi X la lang gieng gan nhat, nhung X sau khi sua lai co lang gieng gan hon B).
    if len(vectors) and incoming:
        have = {(src, dst) for src, hits in zip(new_ids, neighbors) for dst, _ in hits}
        allowed = np.array([not ref for ref in is_ref_new], dtype=bool)
        if skip_references:
            is_ref_db([r["src_chunk"] for r in incoming])
        for r in incoming:
            src_chunk = r["src_chunk"]
            if skip_references and (ref_cache.get(src_chunk, False) or not allowed.any()):
                continue
            try:
                v = np.asarray(store.get_vector(src_chunk), dtype="float32").ravel()
            except Exception:  # noqa: BLE001  chunk nguon khong con vector
                continue
            scores = vectors @ v
            if skip_references:
                scores = np.where(allowed, scores, -np.inf)
            j = int(np.argmax(scores))
            score = float(scores[j])
            if score < link_threshold or (new_ids[j], src_chunk) in have:
                continue
            conn.execute(
                "INSERT INTO links(user_id, src_note, dst_note, src_chunk, dst_chunk, type, score, status) "
                "VALUES (?, ?, ?, ?, ?, 'semantic', ?, ?)",
                (user_id, r["src_note"], note_id, src_chunk, new_ids[j], score,
                 decided.get(r["src_note"], "suggested")),
            )

    # 5) Canh wiki [[tieu de]] (dst_note NULL neu chua co ghi chu). Khop nhu giao dien: dung y het tieu de truoc,
    #    khong thi khong phan biet hoa thuong / dau ([[ghi chu]] -> "Ghi chú"), nhu vay do thi khop voi khung Lien ket.
    wiki_titles = extract_wikilinks(note["content"])
    if wiki_titles:
        exact: dict[str, int] = {}
        folded: dict[str, int] = {}
        for r in conn.execute("SELECT id, title FROM notes WHERE user_id = ? AND id != ? ORDER BY id",
                              (user_id, note_id)):
            exact.setdefault(r["title"], r["id"])
            folded.setdefault(fold_title(r["title"]), r["id"])
        for title in wiki_titles:
            target = exact.get(title) or folded.get(fold_title(title))
            conn.execute(
                "INSERT INTO links(user_id, src_note, dst_note, dst_title, type, score, status) "
                "VALUES (?, ?, ?, ?, 'wiki', 1.0, 'accepted')",
                (user_id, note_id, target, title),
            )

    # 6) Wiki-link tu ghi chu khac: dang cho tieu de nay (chua co dich) thi noi vao; dang tro vao ghi chu nay ma tieu de
    #    khong con khop (ghi chu vua doi ten) thi thao ra, de khong con canh toi ghi chu khong con ten do.
    mine = fold_title(note["title"])
    for r in conn.execute(
        "SELECT id, dst_note, dst_title FROM links WHERE user_id = ? AND type = 'wiki' AND src_note != ? "
        "AND (dst_note IS NULL OR dst_note = ?)", (user_id, note_id, note_id)
    ).fetchall():
        match = fold_title(r["dst_title"] or "") == mine
        if r["dst_note"] is None and match:
            conn.execute("UPDATE links SET dst_note = ? WHERE id = ?", (note_id, r["id"]))
        elif r["dst_note"] == note_id and not match:
            conn.execute("UPDATE links SET dst_note = NULL WHERE id = ?", (r["id"],))

    # 7) Cap nhat FAISS roi luu, sau do caller commit.
    # conn: kho vector nam trong CSDL (pgvector) ghi trong CUNG transaction voi chunk; FAISS bo qua tham so nay.
    store.remove(old_ids, conn=conn)
    store.add(new_ids, vectors, conn=conn)
    store.save()


def delete_note(conn, stores, note_id: int, *, device_id: str | None = None, upload_dir=None) -> None:
    """Xoa ghi chu cung vector, chunk, canh (cascade) va ghi su kien 'deleted'."""
    note = conn.execute("SELECT user_id FROM notes WHERE id = ?", (note_id,)).fetchone()
    if note is None:
        return
    ids = [r[0] for r in conn.execute("SELECT id FROM chunks WHERE note_id = ?", (note_id,))]
    # [[lien ket]] tu ghi chu khac toi ghi chu nay: giu canh, chi bo dich (NULL) thay vi de khoa ngoai xoa luon.
    # Neu sau nay tao lai ghi chu cung ten, buoc 6 cua _replace_index noi lai ngay ma khong can sua ghi chu nguon.
    conn.execute("UPDATE links SET dst_note = NULL WHERE type = 'wiki' AND dst_note = ? AND src_note != ?",
                 (note_id, note_id))
    store = stores.get(note["user_id"], conn=conn)
    store.remove(ids, conn=conn)
    store.save()
    notes_svc.delete_note(conn, note["user_id"], note_id, device_id=device_id, upload_dir=upload_dir)
