---
title: Lý thuyết thông tin của Claude Shannon
topic: Technology
tags: [Shannon, entropy, bit, dung lượng kênh, nén dữ liệu, cross-entropy]
---

# Lý thuyết thông tin của Claude Shannon

## 1. "Magna Carta của thời đại thông tin"

**Claude Elwood Shannon** (1916–2001) là kỹ sư điện và nhà toán học người Mỹ. Năm 1937, khi mới 21 tuổi, luận văn thạc sĩ của ông tại MIT — "A Symbolic Analysis of Relay and Switching Circuits" — chứng minh rằng **đại số Boole** có thể dùng để thiết kế và tối ưu hóa mạch rơ-le điện. Luận văn này đặt nền móng cho thiết kế mạch số và thường được mô tả là "luận văn thạc sĩ quan trọng nhất thế kỷ 20".

Năm **1948**, khi làm việc tại Phòng thí nghiệm Bell, Shannon công bố bài báo hai phần **"A Mathematical Theory of Communication"** trên *Bell System Technical Journal*. Bài báo khai sinh ra **lý thuyết thông tin**, và được tạp chí *Scientific American* gọi là "Magna Carta của thời đại thông tin". Năm 1949, bài báo được tái bản thành sách cùng với phần giải thích của **Warren Weaver**, đổi tên thành *The Mathematical Theory of Communication*.

## 2. Mô hình truyền thông

Shannon mô hình hóa mọi hệ thống truyền thông gồm năm thành phần:

**Nguồn tin → Bộ phát (mã hóa) → Kênh (có nhiễu) → Bộ thu (giải mã) → Đích**

Điểm đột phá: Shannon **tách ý nghĩa ra khỏi thông tin**. Ông viết rằng các khía cạnh ngữ nghĩa của truyền thông **không liên quan** đến bài toán kỹ thuật. Thông tin được đo bằng **mức độ bất ngờ** hay **độ bất định được giải tỏa**, chứ không phải nội dung.

## 3. Bit và lượng tin

Shannon dùng từ **"bit"** (binary digit) — từ này do nhà thống kê **John Tukey** đề xuất — làm đơn vị đo thông tin. Một bit là lượng thông tin nhận được khi biết kết quả của một sự kiện có hai khả năng **đồng xác suất** (như tung đồng xu cân đối).

**Lượng tin (self-information)** của một sự kiện có xác suất $p$:

$$
I(x) = -\log_2 p(x) = \log_2 \frac{1}{p(x)}\ \text{bit}
$$

Sự kiện càng **hiếm** thì càng mang **nhiều thông tin**. Biết rằng "mặt trời mọc hôm nay" ($p \approx 1$) cho gần 0 bit; biết kết quả xổ số độc đắc cho rất nhiều bit.

## 4. Entropy

**Entropy** của một nguồn tin là **lượng tin trung bình** của mỗi ký hiệu:

$$
H(X) = -\sum_{i=1}^{n} p_i \log_2 p_i
$$

(quy ước $0 \log 0 = 0$).

Ví dụ:

- Đồng xu cân đối: $H = -2 \times \frac{1}{2}\log_2\frac{1}{2} = 1$ bit.
- Đồng xu lệch với $p = 0{,}9$: $H = -0{,}9\log_2 0{,}9 - 0{,}1\log_2 0{,}1 \approx 0{,}469$ bit.
- Xúc xắc 6 mặt cân đối: $H = \log_2 6 \approx 2{,}585$ bit.

Entropy đạt **cực đại** $\log_2 n$ khi mọi khả năng đều đồng xác suất, và bằng **0** khi một khả năng chắc chắn xảy ra.

**Câu chuyện về tên gọi**: Theo một giai thoại được Myron Tribus kể lại, chính **John von Neumann** đã khuyên Shannon gọi đại lượng này là "entropy", vì nó có cùng dạng công thức với entropy trong cơ học thống kê (Boltzmann, Gibbs), và vì "không ai thực sự hiểu entropy là gì, nên trong tranh luận anh luôn có lợi thế". Tính xác thực của giai thoại này vẫn chưa chắc chắn.

## 5. Định lý mã hóa nguồn (nén dữ liệu)

**Định lý mã hóa nguồn của Shannon** khẳng định: với một nguồn tin có entropy $H$, không thể nén dữ liệu (không mất mát) xuống **dưới** trung bình $H$ bit mỗi ký hiệu, và có thể tiến gần tùy ý đến giới hạn đó.

$$
H(X) \le \bar{L} < H(X) + 1
$$

với $\bar{L}$ là độ dài mã trung bình của mã tối ưu cho từng ký hiệu.

Năm **1952**, **David Huffman**, khi đó là nghiên cứu sinh tại MIT, tìm ra thuật toán tạo **mã tiền tố tối ưu** — **mã Huffman** — như một bài tập thay cho thi cuối kỳ trong lớp của Robert Fano. Ký hiệu xuất hiện thường xuyên được gán mã ngắn, ký hiệu hiếm được gán mã dài (giống ý tưởng của mã Morse). Mã Huffman được dùng trong JPEG, MP3, ZIP (DEFLATE).

Các phương pháp nén hiện đại khác: **mã hóa số học (arithmetic coding)**, **Lempel–Ziv** (LZ77, LZ78 — Abraham Lempel và Jacob Ziv, 1977–1978) dùng trong gzip, PNG.

**Ứng dụng thú vị — entropy của tiếng Anh**: Năm 1951, Shannon thực hiện thí nghiệm yêu cầu người đọc đoán từng chữ cái tiếp theo của văn bản, ước tính entropy của tiếng Anh khoảng **0,6–1,3 bit mỗi ký tự** — thấp hơn nhiều so với $\log_2 27 \approx 4{,}75$ bit (26 chữ cái + khoảng trắng). Điều này cho thấy ngôn ngữ tự nhiên có **độ dư thừa** rất lớn (khoảng 75%), cho phép ta hiểu văn bản ngay cả khi có lỗi chính tả.

## 6. Định lý mã hóa kênh và dung lượng kênh

Phát hiện gây kinh ngạc nhất của Shannon: **có thể truyền thông tin qua kênh có nhiễu với tỷ lệ lỗi nhỏ tùy ý**, miễn là tốc độ truyền **nhỏ hơn dung lượng kênh** $C$. Trước Shannon, người ta nghĩ rằng muốn giảm lỗi phải giảm tốc độ truyền về gần 0.

**Thông tin tương hỗ (mutual information)** giữa đầu vào $X$ và đầu ra $Y$:

$$
I(X;Y) = H(X) - H(X \mid Y)
$$

**Dung lượng kênh** là thông tin tương hỗ cực đại trên mọi phân phối đầu vào:

$$
C = \max_{p(x)} I(X;Y)
$$

### Định lý Shannon–Hartley

Với kênh liên tục có băng thông $B$ (Hz), nhiễu Gauss trắng cộng tính, và tỷ số tín hiệu trên nhiễu $S/N$:

$$
C = B \log_2\left(1 + \frac{S}{N}\right)\ \text{bit/giây}
$$

Ví dụ: đường dây điện thoại analog có $B \approx 3000$ Hz, $S/N \approx 30$ dB ($= 1000$ lần) cho $C \approx 3000 \times \log_2(1001) \approx 30$ kbit/s. Điều này giải thích tại sao modem quay số đạt giới hạn khoảng 33,6 kbit/s (modem 56k dùng kỹ thuật đặc biệt tận dụng đường số phía nhà cung cấp).

### Hành trình tiến đến giới hạn Shannon

Định lý của Shannon chứng minh **sự tồn tại** của mã tốt nhưng **không chỉ ra cách xây dựng**. Hàng chục năm nghiên cứu mã sửa lỗi:

- **Mã Hamming** (Richard Hamming, 1950): sửa được 1 lỗi bit.
- **Mã Reed–Solomon** (1960): dùng trong CD, DVD, mã QR.
- **Mã Turbo** (Berrou, Glavieux, Thitimajshima, 1993): lần đầu tiên tiến sát giới hạn Shannon (trong khoảng 0,5 dB).
- **Mã LDPC** (Robert Gallager, 1960 — bị lãng quên, được tái phát hiện bởi MacKay & Neal năm 1996).
- **Mã Polar** (Erdal Arıkan, 2009): mã đầu tiên được **chứng minh** đạt dung lượng kênh. Mã LDPC và Polar được dùng trong chuẩn **5G**.

## 7. Ảnh hưởng đến khoa học dữ liệu và AI

Các khái niệm của Shannon có mặt khắp nơi trong học máy:

- **Cross-entropy (entropy chéo)** — hàm mất mát phổ biến nhất cho bài toán phân loại và mô hình ngôn ngữ:

$$
H(p, q) = -\sum_x p(x) \log q(x)
$$

- **Phân kỳ Kullback–Leibler** (Kullback & Leibler, 1951), đo sự khác biệt giữa hai phân phối:

$$
D_{KL}(p \,\|\, q) = \sum_x p(x)\log\frac{p(x)}{q(x)} = H(p,q) - H(p) \ge 0
$$

- **Perplexity** của mô hình ngôn ngữ: $\text{PPL} = 2^{H(p,q)}$ (hoặc $e^{H}$ nếu dùng log tự nhiên) — có thể hiểu là "số lựa chọn trung bình" mà mô hình phân vân ở mỗi bước.
- **Information gain** trong cây quyết định (ID3, C4.5): chọn thuộc tính phân chia làm giảm entropy nhiều nhất.

## 8. Con người Shannon

Shannon nổi tiếng với tính cách vui tươi và óc sáng tạo: ông đi xe đạp một bánh trong hành lang Bell Labs vừa tung hứng bóng, chế tạo chuột máy **Theseus** (1950) có thể học cách thoát mê cung — một trong những thiết bị "học máy" đầu tiên, cùng máy giải khối Rubik và "máy vô dụng" (ultimate machine) chỉ có chức năng tự tắt khi được bật. Bài báo năm 1950 "Programming a Computer for Playing Chess" của ông là một trong những công trình đầu tiên về cờ vua máy tính. Shannon cũng hợp tác với nhà toán học **Edward Thorp** chế tạo máy tính đeo được đầu tiên để dự đoán kết quả vòng quay roulette (1961).

## Tài liệu tham khảo

- Shannon, C. E. (1948). A mathematical theory of communication. *Bell System Technical Journal*, 27(3), 379–423; 27(4), 623–656.
- Shannon, C. E. (1951). Prediction and entropy of printed English. *Bell System Technical Journal*, 30(1), 50–64.
- Huffman, D. A. (1952). A method for the construction of minimum-redundancy codes. *Proceedings of the IRE*, 40(9), 1098–1101.
- Arıkan, E. (2009). Channel polarization: A method for constructing capacity-achieving codes for symmetric binary-input memoryless channels. *IEEE Transactions on Information Theory*, 55(7), 3051–3073.
- Cover, T. M., & Thomas, J. A. (2006). *Elements of Information Theory* (2nd ed.). Wiley.
- Soni, J., & Goodman, R. (2017). *A Mind at Play: How Claude Shannon Invented the Information Age*. Simon & Schuster.
