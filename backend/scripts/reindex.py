"""Lap chi muc lai TOAN BO ghi chu cua mot user (vd sau khi doi cach chunk/embedding).

Dung backend (uvicorn) truoc khi chay. Chay tu thu muc backend:
    python scripts/reindex.py --user hoanglong
Chay hai luot: luot 1 tinh lai vector moi ghi chu, luot 2 tinh lai lien ket ngu nghia tren cac vector moi
(o luot 1, ghi chu dau tien con so voi vector cu cua ghi chu chua kip lap lai). Luot 2 dung lai vector cua luot 1
(CachingEmbedder) nen nhanh hon nhieu.
Quyet dinh ✓/✗ cua nguoi dung duoc giu nguyen.
"""
import argparse
import sys
import time

import numpy as np
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings  # noqa: E402
from app.core.db import Database  # noqa: E402
from app.services.embedding import Embedder  # noqa: E402
from app.services.indexer import index_note  # noqa: E402
from app.services.vector_store import make_vector_stores  # noqa: E402


class CachingEmbedder:
    """Nho vector theo van ban: luot 2 cat doan y het luot 1 (noi dung khong doi), nen khong chay lai BGE-m3
    (~30 giay/ghi chu tren CPU) ma lay lai vector da tinh; luot 2 chi con tinh lai lien ket (vai giay)."""

    def __init__(self, inner):
        self.inner = inner
        self.cache: dict[str, np.ndarray] = {}
        self.hits = 0

    def encode(self, texts, batch_size: int = 16):
        missing = [t for t in dict.fromkeys(texts) if t not in self.cache]
        if missing:
            for t, v in zip(missing, self.inner.encode(missing, batch_size=batch_size)):
                self.cache[t] = np.asarray(v, dtype="float32")
        self.hits += len(texts) - len(missing)
        return np.stack([self.cache[t] for t in texts]) if texts else np.zeros((0, 0), dtype="float32")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--user", required=True)
    args = parser.parse_args()

    s = get_settings()
    db = Database(s.database)
    db.init()
    stores = make_vector_stores(s, db)
    ensure = getattr(stores, "ensure_schema", None)
    if ensure:
        ensure()
    embedder = CachingEmbedder(Embedder(s.embedding_model))
    with db.connection() as conn:
        user = conn.execute("SELECT id FROM users WHERE lower(username) = lower(?)", (args.user,)).fetchone()
        if user is None:
            sys.exit(f"Khong co user '{args.user}'")
        ids = [r["id"] for r in conn.execute("SELECT id FROM notes WHERE user_id = ? ORDER BY id", (user["id"],))]
        for rnd in (1, 2):
            failed = 0
            for i, nid in enumerate(ids, 1):
                t = time.time()
                # in TRUOC khi embed: BGE-m3 tren CPU co the mat ca phut/ghi chu, khong in thi trong nhu bi treo
                print(f"luot {rnd} [{i}/{len(ids)}] dang xu ly ghi chu {nid}...", flush=True)
                st = index_note(conn, stores, embedder, nid, link_top_k=s.link_top_k,
                                link_threshold=s.link_threshold, skip_references=s.link_skip_references, force=True)
                failed += st != "ready"
                print(f"luot {rnd} [{i}/{len(ids)}] ghi chu {nid}: {st} ({time.time() - t:.1f}s)")
            print(f"Xong luot {rnd}: {len(ids) - failed} ok, {failed} loi")
    db.close()


if __name__ == "__main__":
    main()
