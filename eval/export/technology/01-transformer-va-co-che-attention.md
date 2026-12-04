---
title: Kiến trúc Transformer và cơ chế Attention
topic: Technology
tags: [Transformer, attention, Vaswani 2017, NLP, LLM, deep learning]
---

# Kiến trúc Transformer và cơ chế Attention

## 1. Bối cảnh: hạn chế của mạng hồi quy

Trước năm 2017, các mô hình xử lý ngôn ngữ tự nhiên (NLP) chủ yếu dựa trên **mạng nơ-ron hồi quy (RNN)**, đặc biệt là **LSTM** (Long Short-Term Memory, Hochreiter & Schmidhuber, 1997) và **GRU** (Cho và cộng sự, 2014). Các mạng này xử lý chuỗi **tuần tự** từng từ một, cập nhật một trạng thái ẩn $h_t = f(h_{t-1}, x_t)$.

Hạn chế:

1. **Không song song hóa được** theo chiều thời gian: phải tính xong $h_{t-1}$ mới tính được $h_t$, nên huấn luyện chậm trên GPU.
2. **Phụ thuộc xa (long-range dependencies)**: thông tin từ đầu câu phải đi qua nhiều bước mới đến cuối câu, dễ bị mất mát (vấn đề gradient biến mất).

Năm **2014–2015**, **Dzmitry Bahdanau, Kyunghyun Cho và Yoshua Bengio** đề xuất **cơ chế chú ý (attention)** cho dịch máy: khi sinh mỗi từ đích, mô hình được phép "nhìn lại" và gán trọng số cho **tất cả** các từ nguồn, thay vì chỉ dựa vào một vector tóm tắt duy nhất. Attention khi đó vẫn được dùng **kèm** RNN.

## 2. "Attention Is All You Need" (2017)

Tháng 6 năm 2017, tám nhà nghiên cứu tại **Google Brain** và **Google Research** — **Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Łukasz Kaiser và Illia Polosukhin** — công bố bài báo "Attention Is All You Need" tại hội nghị **NeurIPS 2017**. Họ đề xuất kiến trúc **Transformer**, **loại bỏ hoàn toàn** hồi quy và tích chập, chỉ dựa vào attention.

Trên tác vụ dịch Anh–Đức của WMT 2014, Transformer đạt **28,4 BLEU**, vượt kết quả tốt nhất trước đó, với chi phí huấn luyện thấp hơn nhiều (khoảng 3,5 ngày trên 8 GPU P100 cho mô hình lớn). Bài báo trở thành một trong những bài báo được trích dẫn nhiều nhất thế kỷ 21 (hơn 100.000 lượt trích dẫn).

## 3. Scaled Dot-Product Attention

Mỗi token đầu vào được biến đổi tuyến tính thành ba vector:

- **Query** ($Q$): "tôi đang tìm kiếm thông tin gì?"
- **Key** ($K$): "tôi chứa thông tin gì để được tìm?"
- **Value** ($V$): "nội dung thực sự tôi cung cấp"

$$
Q = XW^Q, \quad K = XW^K, \quad V = XW^V
$$

Attention được tính:

$$
\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
$$

Giải thích từng bước:

1. $QK^\top$: tích vô hướng giữa query của mỗi token với key của mọi token → **điểm tương đồng** (ma trận $n \times n$).
2. Chia cho $\sqrt{d_k}$: khi số chiều $d_k$ lớn, tích vô hướng có phương sai lớn, đẩy softmax vào vùng bão hòa với gradient rất nhỏ. Nếu các thành phần của $q$ và $k$ độc lập, trung bình 0, phương sai 1, thì $q \cdot k$ có phương sai $d_k$; chia cho $\sqrt{d_k}$ đưa phương sai về 1.
3. **Softmax** theo hàng: biến điểm số thành **trọng số** dương, tổng bằng 1:

$$
\text{softmax}(z)_i = \frac{e^{z_i}}{\sum_j e^{z_j}}
$$

4. Nhân với $V$: mỗi token nhận được một **tổng có trọng số** của các value.

Ví dụ trực quan: trong câu "Con mèo ngồi trên tấm thảm vì **nó** mệt", khi xử lý từ "nó", attention có thể gán trọng số cao cho "con mèo", giúp mô hình hiểu đại từ thay thế.

Vì mọi cặp token được so sánh trực tiếp, đường đi giữa hai vị trí bất kỳ có độ dài $O(1)$, và toàn bộ phép tính là **phép nhân ma trận** — rất phù hợp với GPU. Đổi lại, độ phức tạp tính toán và bộ nhớ là $O(n^2)$ theo độ dài chuỗi $n$.

## 4. Multi-Head Attention

Thay vì một phép attention, Transformer dùng $h$ **"đầu" (heads)** song song, mỗi đầu có ma trận chiếu riêng, cho phép mô hình chú ý đến các loại quan hệ khác nhau (cú pháp, ngữ nghĩa, vị trí...) cùng lúc:

$$
\text{head}_i = \text{Attention}(QW_i^Q, KW_i^K, VW_i^V)
$$

$$
\text{MultiHead}(Q,K,V) = \text{Concat}(\text{head}_1, \dots, \text{head}_h)W^O
$$

Mô hình gốc dùng $h = 8$, $d_{\text{model}} = 512$, mỗi đầu $d_k = d_v = 64$.

## 5. Các thành phần khác

### 5.1. Mã hóa vị trí (Positional Encoding)

Attention **không phân biệt thứ tự** (nó là phép toán trên tập hợp). Để mô hình biết vị trí của từ, Transformer cộng thêm vector mã hóa vị trí dạng sin/cos:

$$
PE_{(pos, 2i)} = \sin\left(\frac{pos}{10000^{2i/d_{\text{model}}}}\right), \quad PE_{(pos, 2i+1)} = \cos\left(\frac{pos}{10000^{2i/d_{\text{model}}}}\right)
$$

Các mô hình sau này dùng nhiều cách khác: vị trí học được (BERT, GPT-2), **RoPE** (Rotary Position Embedding, Su và cộng sự, 2021, dùng trong LLaMA), **ALiBi** (Press và cộng sự, 2021).

### 5.2. Mạng truyền thẳng theo vị trí

Sau attention, mỗi token đi qua một mạng hai lớp áp dụng độc lập:

$$
\text{FFN}(x) = \max(0, xW_1 + b_1)W_2 + b_2
$$

với chiều ẩn $d_{ff} = 2048$ (gấp 4 lần $d_{\text{model}}$).

### 5.3. Kết nối tắt và chuẩn hóa

Mỗi khối con được bọc bởi **kết nối phần dư (residual connection)** (He và cộng sự, 2016) và **chuẩn hóa lớp (layer normalization)** (Ba và cộng sự, 2016):

$$
\text{output} = \text{LayerNorm}(x + \text{Sublayer}(x))
$$

### 5.4. Kiến trúc Encoder–Decoder

Mô hình gốc gồm **6 lớp encoder** và **6 lớp decoder**. Decoder có thêm:

- **Masked self-attention**: che các vị trí tương lai để mô hình không "nhìn trộm" khi dự đoán từ tiếp theo.
- **Cross-attention**: query từ decoder, key và value từ encoder.

## 6. Ba họ mô hình hậu duệ

| Kiến trúc | Ví dụ | Mục tiêu huấn luyện | Ứng dụng |
|---|---|---|---|
| **Chỉ encoder** | BERT (Google, 2018), RoBERTa | Dự đoán từ bị che (masked LM) | Phân loại, trích xuất, tìm kiếm ngữ nghĩa |
| **Chỉ decoder** | GPT (OpenAI, 2018–), LLaMA, Claude | Dự đoán từ tiếp theo | Sinh văn bản, trò chuyện |
| **Encoder–decoder** | T5 (Google, 2019), BART | Biến đổi văn bản sang văn bản | Dịch máy, tóm tắt |

Transformer cũng lan sang thị giác máy tính: **Vision Transformer (ViT)** (Dosovitskiy và cộng sự, 2020) chia ảnh thành các mảnh 16×16 pixel và xử lý như các token. **AlphaFold 2** (DeepMind, 2020–2021) dự đoán cấu trúc protein cũng dùng cơ chế attention, góp phần mang lại **Giải Nobel Hóa học 2024** cho Demis Hassabis và John Jumper (cùng David Baker).

## 7. Quy luật mở rộng (Scaling Laws)

**Kaplan và cộng sự (2020)** tại OpenAI phát hiện hiệu năng mô hình ngôn ngữ (đo bằng loss) cải thiện theo **quy luật lũy thừa** khi tăng số tham số $N$, lượng dữ liệu $D$ và lượng tính toán $C$:

$$
L(N) \approx \left(\frac{N_c}{N}\right)^{\alpha_N}
$$

**Hoffmann và cộng sự (2022)** tại DeepMind (mô hình **Chinchilla**) điều chỉnh lại, cho thấy với một ngân sách tính toán cố định, nên tăng số tham số và số token huấn luyện **theo tỷ lệ gần như bằng nhau** — khoảng **20 token cho mỗi tham số**. Nhiều mô hình lớn trước đó bị "thiếu dữ liệu".

## 8. Hạn chế và hướng phát triển

- **Độ phức tạp bậc hai** $O(n^2)$ gây khó khăn với văn bản rất dài. Các giải pháp: **FlashAttention** (Dao và cộng sự, 2022) tối ưu truy cập bộ nhớ GPU; attention thưa (sparse attention); các kiến trúc thay thế như **Mamba** (mô hình không gian trạng thái, Gu & Dao, 2023).
- **Ảo giác (hallucination)**: mô hình sinh ra thông tin sai nhưng nghe hợp lý.
- Chi phí năng lượng và tính toán khổng lồ khi huấn luyện mô hình lớn.

## Tài liệu tham khảo

- Vaswani, A., Shazeer, N., Parmar, N., et al. (2017). Attention is all you need. *Advances in Neural Information Processing Systems 30 (NeurIPS 2017)*.
- Bahdanau, D., Cho, K., & Bengio, Y. (2015). Neural machine translation by jointly learning to align and translate. *ICLR 2015*.
- Devlin, J., Chang, M.-W., Lee, K., & Toutanova, K. (2019). BERT: Pre-training of deep bidirectional transformers for language understanding. *NAACL-HLT 2019*.
- Kaplan, J., et al. (2020). Scaling laws for neural language models. *arXiv:2001.08361*.
- Hoffmann, J., et al. (2022). Training compute-optimal large language models. *arXiv:2203.15556*.
- Dosovitskiy, A., et al. (2021). An image is worth 16x16 words: Transformers for image recognition at scale. *ICLR 2021*.
- Dao, T., Fu, D. Y., Ermon, S., Rudra, A., & Ré, C. (2022). FlashAttention: Fast and memory-efficient exact attention with IO-awareness. *NeurIPS 2022*.
