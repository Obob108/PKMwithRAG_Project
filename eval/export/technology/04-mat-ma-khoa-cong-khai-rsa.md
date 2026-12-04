---
title: Mật mã khóa công khai và thuật toán RSA
topic: Technology
tags: [RSA, Diffie-Hellman, mật mã, số nguyên tố, chữ ký số, bảo mật]
---

# Mật mã khóa công khai và thuật toán RSA

## 1. Bài toán phân phối khóa

Trong hàng nghìn năm, mật mã đều là **mật mã đối xứng (symmetric cryptography)**: người gửi và người nhận dùng **cùng một khóa bí mật** để mã hóa và giải mã — từ mật mã Caesar thời La Mã đến máy Enigma trong Thế chiến II, và các thuật toán hiện đại như **DES** (1977) và **AES** (2001).

Vấn đề cốt lõi: **làm sao hai bên trao đổi khóa bí mật một cách an toàn** khi chưa từng gặp nhau? Nếu gửi khóa qua kênh không an toàn, kẻ nghe lén sẽ lấy được. Với $n$ người muốn liên lạc bí mật từng cặp, cần $\binom{n}{2} = \frac{n(n-1)}{2}$ khóa khác nhau — với 1.000 người là gần 500.000 khóa.

## 2. Cuộc cách mạng năm 1976: Diffie–Hellman

Năm **1976**, **Whitfield Diffie** và **Martin Hellman** (Đại học Stanford), dựa trên các ý tưởng của **Ralph Merkle**, công bố bài báo "New Directions in Cryptography" trên *IEEE Transactions on Information Theory*. Họ đề xuất hai ý tưởng đột phá:

1. **Trao đổi khóa qua kênh công khai** (giao thức Diffie–Hellman).
2. Khái niệm **mật mã khóa công khai (public-key cryptography)** — mỗi người có **hai khóa**: **khóa công khai** (ai cũng biết) để mã hóa, và **khóa bí mật** (chỉ mình biết) để giải mã.

### Giao thức trao đổi khóa Diffie–Hellman

Alice và Bob thống nhất công khai một số nguyên tố lớn $p$ và một phần tử sinh $g$.

1. Alice chọn bí mật số $a$, gửi $A = g^a \bmod p$.
2. Bob chọn bí mật số $b$, gửi $B = g^b \bmod p$.
3. Alice tính $s = B^a \bmod p = g^{ab} \bmod p$.
4. Bob tính $s = A^b \bmod p = g^{ab} \bmod p$.

Cả hai có cùng khóa chung $s$. Kẻ nghe lén biết $p, g, A, B$ nhưng để tìm $s$ phải giải **bài toán logarit rời rạc** (tìm $a$ từ $g^a \bmod p$) — được cho là rất khó khi $p$ đủ lớn.

Diffie và Hellman nhận **Giải thưởng Turing năm 2015**.

## 3. Thuật toán RSA (1977)

Diffie–Hellman chưa cung cấp một hệ mã hóa khóa công khai hoàn chỉnh. Năm **1977**, ba nhà khoa học tại **MIT** — **Ron Rivest, Adi Shamir và Leonard Adleman** — tìm ra thuật toán đầu tiên, đặt theo chữ cái đầu tên họ: **RSA**. Theo kể lại, Rivest nghĩ ra ý tưởng chính sau một bữa tối Lễ Vượt Qua. Bài báo chính thức xuất bản năm **1978** trên *Communications of the ACM*. Ba người nhận **Giải thưởng Turing năm 2002**.

### 3.1. Nền tảng toán học

RSA dựa trên một quan sát: **nhân hai số nguyên tố lớn thì dễ**, nhưng **phân tích một số lớn thành thừa số nguyên tố thì cực kỳ khó** (với thuật toán cổ điển tốt nhất hiện nay).

### 3.2. Sinh khóa

1. Chọn hai số nguyên tố lớn khác nhau $p$ và $q$ (mỗi số khoảng 1024 bit hoặc hơn).
2. Tính $n = p \cdot q$ (gọi là **modulus**).
3. Tính **hàm phi Euler**: $\varphi(n) = (p-1)(q-1)$.
4. Chọn số mũ công khai $e$ sao cho $1 < e < \varphi(n)$ và $\gcd(e, \varphi(n)) = 1$. Thông dụng: $e = 65537 = 2^{16}+1$.
5. Tính số mũ bí mật $d$ là **nghịch đảo modulo** của $e$:

$$
d \equiv e^{-1} \pmod{\varphi(n)}, \quad \text{tức là} \quad e \cdot d \equiv 1 \pmod{\varphi(n)}
$$

(tìm bằng **thuật toán Euclid mở rộng**).

- **Khóa công khai**: $(n, e)$
- **Khóa bí mật**: $d$ (và giữ bí mật $p, q, \varphi(n)$)

### 3.3. Mã hóa và giải mã

Với thông điệp $m$ (biểu diễn dưới dạng số, $0 \le m < n$):

$$
\text{Mã hóa:}\quad c = m^e \bmod n
$$

$$
\text{Giải mã:}\quad m = c^d \bmod n
$$

### 3.4. Tại sao giải mã đúng?

Vì $ed = 1 + k\varphi(n)$ với số nguyên $k$ nào đó:

$$
c^d = m^{ed} = m^{1 + k\varphi(n)} = m \cdot \left(m^{\varphi(n)}\right)^k \equiv m \cdot 1^k = m \pmod{n}
$$

dựa trên **định lý Euler**: nếu $\gcd(m, n) = 1$ thì $m^{\varphi(n)} \equiv 1 \pmod n$. (Trường hợp $\gcd(m,n) \neq 1$ cũng đúng, có thể chứng minh bằng định lý số dư Trung Hoa.)

### 3.5. Ví dụ với số nhỏ

- $p = 61$, $q = 53$ → $n = 3233$
- $\varphi(n) = 60 \times 52 = 3120$
- Chọn $e = 17$ ($\gcd(17, 3120) = 1$)
- Tìm $d$: $17d \equiv 1 \pmod{3120}$ → $d = 2753$ (kiểm tra: $17 \times 2753 = 46801 = 15 \times 3120 + 1$ ✓)
- Mã hóa $m = 65$: $c = 65^{17} \bmod 3233 = 2790$
- Giải mã: $m = 2790^{2753} \bmod 3233 = 65$ ✓

Trong thực tế, phép lũy thừa modulo được tính hiệu quả bằng thuật toán **bình phương và nhân (square-and-multiply)** với độ phức tạp $O(\log d)$ phép nhân.

## 4. Chữ ký số

RSA còn cho phép **chữ ký số**: Alice dùng **khóa bí mật** để "ký" (thường ký lên giá trị băm của thông điệp):

$$
\sigma = H(m)^d \bmod n
$$

Bất kỳ ai cũng có thể dùng **khóa công khai** của Alice để xác minh: kiểm tra $\sigma^e \bmod n = H(m)$. Điều này đảm bảo **tính xác thực** (đúng là Alice ký) và **toàn vẹn** (thông điệp không bị sửa đổi), và **chống chối bỏ**.

Trong thực tế, RSA "sách giáo khoa" (textbook RSA) như trên **không an toàn**; cần dùng các lược đồ đệm (padding) như **OAEP** cho mã hóa và **PSS** cho chữ ký.

## 5. Câu chuyện bí mật ở GCHQ

Năm **1997**, chính phủ Anh giải mật thông tin rằng các nhà toán học tại **GCHQ** (Trụ sở Truyền thông Chính phủ Anh) đã phát hiện ra những ý tưởng này **sớm hơn**: **James Ellis** đề xuất khái niệm "mã hóa không bí mật" năm 1970; **Clifford Cocks** tìm ra thuật toán tương đương RSA năm **1973**; **Malcolm Williamson** tìm ra phương pháp tương đương Diffie–Hellman năm 1974. Tuy nhiên, công trình của họ bị xếp vào diện **tối mật** và không được ứng dụng.

## 6. Ứng dụng

- **HTTPS/TLS**: khi bạn truy cập một trang web có biểu tượng ổ khóa, trình duyệt xác minh **chứng chỉ số** của máy chủ (được ký bởi tổ chức chứng thực – CA) và thiết lập khóa phiên. Phiên bản **TLS 1.3** (2018) chỉ dùng trao đổi khóa Diffie–Hellman tạm thời (ECDHE) để đảm bảo **tính bí mật chuyển tiếp (forward secrecy)**, còn RSA chủ yếu dùng cho chữ ký.
- **SSH**, email mã hóa (**PGP** — Phil Zimmermann, 1991), ký mã phần mềm, chữ ký số trong giao dịch điện tử.
- **Mật mã đường cong elliptic (ECC)** (Koblitz và Miller, độc lập năm 1985) cung cấp mức bảo mật tương đương với khóa ngắn hơn nhiều: khóa ECC 256 bit tương đương RSA khoảng 3072 bit.

## 7. Mối đe dọa lượng tử

Năm **1994**, **Peter Shor** chứng minh rằng một **máy tính lượng tử** đủ mạnh có thể phân tích thừa số nguyên tố và giải logarit rời rạc trong **thời gian đa thức**, phá vỡ RSA, Diffie–Hellman và ECC. Dù máy tính lượng tử như vậy chưa tồn tại, rủi ro **"thu thập ngay, giải mã sau" (harvest now, decrypt later)** khiến việc chuẩn bị là cấp thiết.

Tháng **8 năm 2024**, **NIST** (Viện Tiêu chuẩn và Công nghệ Quốc gia Mỹ) công bố ba tiêu chuẩn **mật mã hậu lượng tử (Post-Quantum Cryptography)** đầu tiên: **FIPS 203** (ML-KEM, dựa trên CRYSTALS-Kyber), **FIPS 204** (ML-DSA, dựa trên CRYSTALS-Dilithium), và **FIPS 205** (SLH-DSA, dựa trên SPHINCS+). Phần lớn dựa trên các bài toán trên **lưới (lattice)**, được cho là khó ngay cả với máy tính lượng tử.

## Tài liệu tham khảo

- Diffie, W., & Hellman, M. E. (1976). New directions in cryptography. *IEEE Transactions on Information Theory*, 22(6), 644–654.
- Rivest, R. L., Shamir, A., & Adleman, L. (1978). A method for obtaining digital signatures and public-key cryptosystems. *Communications of the ACM*, 21(2), 120–126.
- Shor, P. W. (1994). Algorithms for quantum computation: Discrete logarithms and factoring. *Proceedings 35th Annual Symposium on Foundations of Computer Science*, 124–134.
- Singh, S. (1999). *The Code Book*. Fourth Estate.
- Katz, J., & Lindell, Y. (2020). *Introduction to Modern Cryptography* (3rd ed.). CRC Press.
- NIST (2024). *FIPS 203, 204, 205: Post-Quantum Cryptography Standards*.
