---
title: Máy tính lượng tử – nguyên lý và thực trạng
topic: Technology
tags: [quantum computing, qubit, Shor, Grover, chồng chập, vướng víu, sửa lỗi lượng tử]
---

# Máy tính lượng tử – nguyên lý và thực trạng

## 1. Ý tưởng của Feynman

Năm **1981**, tại hội nghị "Physics of Computation" ở MIT, nhà vật lý **Richard Feynman** đặt ra câu hỏi: liệu máy tính cổ điển có thể mô phỏng hiệu quả các hệ lượng tử không? Câu trả lời là **không**: trạng thái của $n$ hạt lượng tử cần $2^n$ số phức để mô tả, nên chi phí mô phỏng tăng theo hàm mũ. Bài phát biểu, xuất bản năm 1982 với tiêu đề "Simulating Physics with Computers", đề xuất: **"Tự nhiên không phải cổ điển, và nếu muốn mô phỏng tự nhiên, tốt hơn hết ta nên dùng cơ học lượng tử."** Năm 1985, **David Deutsch** (Đại học Oxford) mô tả **máy Turing lượng tử phổ quát**, đặt nền móng lý thuyết cho tính toán lượng tử.

## 2. Qubit

Bit cổ điển chỉ có thể là **0 hoặc 1**. **Qubit** (quantum bit) có thể ở trạng thái **chồng chập (superposition)** của cả hai:

$$
|\psi\rangle = \alpha|0\rangle + \beta|1\rangle, \qquad |\alpha|^2 + |\beta|^2 = 1
$$

với $\alpha, \beta$ là các **số phức** gọi là **biên độ xác suất**. Khi **đo** qubit, ta nhận được 0 với xác suất $|\alpha|^2$ và 1 với xác suất $|\beta|^2$; sau khi đo, trạng thái "sụp đổ" về kết quả nhận được.

Trạng thái của một qubit có thể biểu diễn trực quan như một điểm trên **mặt cầu Bloch**:

$$
|\psi\rangle = \cos\frac{\theta}{2}|0\rangle + e^{i\varphi}\sin\frac{\theta}{2}|1\rangle
$$

**Hiểu lầm phổ biến**: Máy tính lượng tử **không** đơn giản là "thử tất cả các đáp án cùng lúc rồi chọn đáp án đúng". Khi đo, ta chỉ nhận được **một** kết quả ngẫu nhiên. Sức mạnh thực sự đến từ việc **điều khiển giao thoa (interference)** của các biên độ: thuật toán được thiết kế sao cho biên độ của đáp án sai **triệt tiêu** lẫn nhau và biên độ của đáp án đúng **khuếch đại**.

### Hệ nhiều qubit

Trạng thái của $n$ qubit là một vector trong không gian $2^n$ chiều:

$$
|\psi\rangle = \sum_{x \in \{0,1\}^n} c_x |x\rangle
$$

Với 300 qubit, số biên độ là $2^{300}$ — lớn hơn số nguyên tử ước tính trong vũ trụ quan sát được (khoảng $10^{80} \approx 2^{266}$).

## 3. Vướng víu lượng tử

**Vướng víu (entanglement)** là hiện tượng trạng thái của nhiều qubit **không thể mô tả độc lập** từng qubit. Ví dụ trạng thái **Bell**:

$$
|\Phi^+\rangle = \frac{1}{\sqrt{2}}\left(|00\rangle + |11\rangle\right)
$$

Khi đo qubit thứ nhất được 0, qubit thứ hai **chắc chắn** là 0 và ngược lại, bất kể khoảng cách. Einstein gọi hiện tượng này là "tác động ma quái từ xa" (spooky action at a distance). Tuy nhiên, vướng víu **không** cho phép truyền thông tin nhanh hơn ánh sáng.

**Giải Nobel Vật lý năm 2022** được trao cho **Alain Aspect, John Clauser và Anton Zeilinger** cho các thí nghiệm với photon vướng víu, chứng minh sự vi phạm **bất đẳng thức Bell** (John Bell, 1964), và mở đường cho khoa học thông tin lượng tử.

## 4. Cổng lượng tử

Tính toán lượng tử được thực hiện bằng các **cổng lượng tử** — các ma trận **unita** ($U^\dagger U = I$), đảm bảo phép biến đổi có thể đảo ngược.

- **Cổng Hadamard** tạo chồng chập đồng đều:

$$
H = \frac{1}{\sqrt{2}}\begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix}, \quad H|0\rangle = \frac{|0\rangle + |1\rangle}{\sqrt{2}}
$$

- **Cổng Pauli-X** (tương đương NOT): $X = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}$
- **Cổng CNOT** (2 qubit): đảo qubit đích nếu qubit điều khiển là $|1\rangle$. Áp dụng $H$ lên qubit đầu rồi CNOT vào $|00\rangle$ tạo ra trạng thái Bell.

Bộ cổng $\{H, T, \text{CNOT}\}$ là **phổ quát**: có thể xấp xỉ mọi phép biến đổi unita với độ chính xác tùy ý.

## 5. Các thuật toán lượng tử nổi tiếng

### 5.1. Thuật toán Shor (1994)

**Peter Shor** (Bell Labs) tìm ra thuật toán phân tích số nguyên $N$ thành thừa số nguyên tố trong thời gian **đa thức**, khoảng $O((\log N)^3)$, trong khi thuật toán cổ điển tốt nhất được biết (sàng trường số tổng quát – GNFS) có độ phức tạp **dưới hàm mũ**:

$$
\exp\left( \left(\sqrt[3]{64/9} + o(1)\right) (\ln N)^{1/3} (\ln \ln N)^{2/3} \right)
$$

Thuật toán Shor quy bài toán phân tích về **tìm chu kỳ** của hàm $f(x) = a^x \bmod N$, sử dụng **biến đổi Fourier lượng tử (QFT)**. Điều này đe dọa trực tiếp mật mã **RSA** và **mật mã đường cong elliptic**. Shor nhận **Giải Breakthrough Prize** về Vật lý Cơ bản năm 2023.

Ước tính của **Craig Gidney và Martin Ekerå** (2019) cho thấy phá RSA-2048 cần khoảng **20 triệu qubit vật lý** nhiễu trong khoảng 8 giờ. Năm 2025, Gidney công bố ước tính mới giảm xuống **dưới 1 triệu qubit** vật lý trong khoảng một tuần.

### 5.2. Thuật toán Grover (1996)

**Lov Grover** (Bell Labs) tìm ra thuật toán tìm kiếm trong cơ sở dữ liệu **không có cấu trúc** gồm $N$ phần tử với $O(\sqrt{N})$ truy vấn, so với $O(N)$ của máy tính cổ điển — tăng tốc **bậc hai**. Hệ quả cho mật mã đối xứng: độ an toàn hiệu dụng của khóa giảm một nửa (AES-128 chỉ còn tương đương 64 bit), nên giải pháp đơn giản là dùng **AES-256**.

### 5.3. Mô phỏng lượng tử

Đúng như ý tưởng của Feynman, ứng dụng hứa hẹn nhất trong ngắn hạn có lẽ là **mô phỏng phân tử và vật liệu**: thiết kế chất xúc tác (như quá trình cố định nitơ), pin, thuốc mới.

## 6. Thực trạng phần cứng

### 6.1. Các nền tảng vật lý

| Nền tảng | Đơn vị tiêu biểu | Đặc điểm |
|---|---|---|
| Mạch siêu dẫn (transmon) | Google, IBM | Cần làm lạnh ~10–15 mK; tốc độ cổng nhanh |
| Ion bẫy | Quantinuum, IonQ | Độ chính xác cao, kết nối toàn phần; chậm hơn |
| Nguyên tử trung hòa | QuEra, Pasqal, Atom Computing | Mở rộng số lượng lớn bằng nhíp quang học |
| Photon | PsiQuantum, Xanadu | Hoạt động ở nhiệt độ cao hơn |
| Qubit topo | Microsoft (Majorana 1, 2025) | Bảo vệ lỗi nội tại — còn gây tranh luận |

### 6.2. "Ưu thế lượng tử"

Tháng **10 năm 2019**, Google công bố trên *Nature* rằng bộ xử lý **Sycamore** 53 qubit thực hiện một tác vụ lấy mẫu mạch ngẫu nhiên trong **200 giây**, trong khi ước tính siêu máy tính mạnh nhất cần **10.000 năm**. Đây là tuyên bố **"ưu thế lượng tử" (quantum supremacy)** đầu tiên. Tuy nhiên, IBM phản bác rằng với kỹ thuật tối ưu, tác vụ có thể chỉ mất 2,5 ngày, và các nhà nghiên cứu sau đó đã mô phỏng lại tác vụ nhanh hơn nhiều bằng các thuật toán mạng tensor. Lưu ý tác vụ này **không có ứng dụng thực tế**.

### 6.3. Thời kỳ NISQ và sửa lỗi lượng tử

**John Preskill** (Caltech) năm 2018 đặt tên cho giai đoạn hiện nay là **NISQ (Noisy Intermediate-Scale Quantum)** — máy tính lượng tử có vài chục đến vài trăm (nay là hàng nghìn) qubit **nhiễu**, chưa sửa lỗi được hoàn toàn.

Qubit rất dễ bị **mất kết hợp (decoherence)** do tương tác với môi trường. Giải pháp là **sửa lỗi lượng tử**: mã hóa một **qubit logic** bằng nhiều **qubit vật lý**. Mã phổ biến nhất là **mã bề mặt (surface code)**. Theo **định lý ngưỡng**, nếu tỷ lệ lỗi vật lý thấp hơn một ngưỡng nhất định (khoảng 1% với surface code), tăng số qubit vật lý sẽ giảm lỗi logic theo hàm mũ:

$$
\varepsilon_L \propto \left(\frac{p}{p_{\text{th}}}\right)^{(d+1)/2}
$$

với $d$ là khoảng cách mã.

Tháng **12 năm 2024**, Google công bố trên *Nature* kết quả với chip **Willow** (105 qubit): lần đầu tiên chứng minh hoạt động **"dưới ngưỡng" (below threshold)** — khi tăng khoảng cách mã surface code từ 3 lên 5 rồi 7, tỷ lệ lỗi logic **giảm khoảng một nửa** mỗi bước. Đây được coi là cột mốc quan trọng hướng tới máy tính lượng tử chịu lỗi.

## 7. Kết luận

Máy tính lượng tử **không** thay thế máy tính cổ điển cho mọi tác vụ, mà chỉ có lợi thế cho một số lớp bài toán đặc biệt. Con đường đến máy tính lượng tử **hữu ích và chịu lỗi** vẫn còn dài, nhưng tiến bộ trong sửa lỗi những năm gần đây cho thấy đây không còn là khoa học viễn tưởng.

## Tài liệu tham khảo

- Feynman, R. P. (1982). Simulating physics with computers. *International Journal of Theoretical Physics*, 21(6–7), 467–488.
- Shor, P. W. (1997). Polynomial-time algorithms for prime factorization and discrete logarithms on a quantum computer. *SIAM Journal on Computing*, 26(5), 1484–1509.
- Grover, L. K. (1996). A fast quantum mechanical algorithm for database search. *Proceedings of STOC '96*, 212–219.
- Arute, F., et al. (2019). Quantum supremacy using a programmable superconducting processor. *Nature*, 574, 505–510.
- Google Quantum AI (2025). Quantum error correction below the surface code threshold. *Nature*, 638, 920–926.
- Preskill, J. (2018). Quantum computing in the NISQ era and beyond. *Quantum*, 2, 79.
- Nielsen, M. A., & Chuang, I. L. (2010). *Quantum Computation and Quantum Information* (10th Anniversary ed.). Cambridge University Press.
- Gidney, C., & Ekerå, M. (2021). How to factor 2048 bit RSA integers in 8 hours using 20 million noisy qubits. *Quantum*, 5, 433.
