"""BGE-m3 qua sentence-transformers. Nap model lan dau khi can (lazy)."""
import threading

import numpy as np


class Embedder:
    def __init__(self, model_name: str = "BAAI/bge-m3", max_seq_length: int = 512):
        self.model_name = model_name
        self.max_seq_length = max_seq_length
        self._model = None
        self._lock = threading.Lock()
        # Chi MOT lo embedding chay tren CPU tai mot thoi diem. Hai lo chay song song (lap chi muc + cau hoi chat)
        # lam PyTorch tranh nhau moi nhan CPU va ca hai cham di nhieu lan. Lap chi muc chia thanh lo nho va nha khoa
        # giua cac lo, nen cau hoi chat chi phai cho toi da MOT lo nho thay vi ca ghi chu (co the ca phut).
        self._run_lock = threading.Lock()

    def _load(self):
        with self._lock:  # tranh nap hai lan khi warm-up va tac vu nen chay cung luc
            if self._model is None:
                from sentence_transformers import SentenceTransformer

                model = SentenceTransformer(self.model_name)
                model.max_seq_length = self.max_seq_length
                self._model = model
        return self._model

    def encode(self, texts: list[str], batch_size: int = 4) -> np.ndarray:
        """Tra ve ma tran float32 (n, dim), da chuan hoa L2 (cosine = inner product)."""
        if not texts:
            return np.zeros((0, 1024), dtype="float32")
        model = self._load()
        parts = []
        for i in range(0, len(texts), batch_size):
            with self._run_lock:  # nha khoa sau moi lo: cau hoi chat dang cho se duoc chen vao
                parts.append(model.encode(texts[i:i + batch_size], batch_size=batch_size,
                                          normalize_embeddings=True, show_progress_bar=False))
        return np.asarray(np.concatenate(parts), dtype="float32")
