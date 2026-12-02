import numpy as np

from app.services.embedding import Embedder


class _Model:
    def __init__(self):
        self.calls = []

    def encode(self, texts, **kw):
        self.calls.append(len(texts))
        return np.ones((len(texts), 3), dtype="float32")


def test_encode_runs_in_small_batches_so_chat_can_cut_in():
    e = Embedder()
    e._model = _Model()  # khong nap BGE-m3 that
    out = e.encode([f"t{i}" for i in range(10)])
    assert out.shape == (10, 3) and out.dtype == np.float32
    assert e._model.calls == [4, 4, 2]  # nha khoa giua cac lo
    assert not e._run_lock.locked()
