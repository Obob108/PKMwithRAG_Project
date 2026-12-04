---
title: Blockchain và Bitcoin – cơ chế hoạt động
topic: Technology
tags: [blockchain, Bitcoin, Satoshi Nakamoto, proof of work, hàm băm, đồng thuận]
---

# Blockchain và Bitcoin – cơ chế hoạt động

## 1. Bài báo của Satoshi Nakamoto

Ngày **31 tháng 10 năm 2008**, giữa cuộc khủng hoảng tài chính toàn cầu, một người (hoặc nhóm người) dùng bí danh **Satoshi Nakamoto** gửi đến một danh sách thư điện tử về mật mã học bài báo 9 trang: **"Bitcoin: A Peer-to-Peer Electronic Cash System"** (Bitcoin: Hệ thống tiền điện tử ngang hàng).

Bài báo giải quyết bài toán **"chi tiêu hai lần" (double-spending)**: với tiền số, dữ liệu có thể sao chép dễ dàng, vậy làm sao ngăn một người dùng cùng một đồng tiền để trả cho hai người? Các hệ thống trước đây cần một **bên trung gian tin cậy** (như ngân hàng) để ghi sổ. Nakamoto đề xuất giải pháp **không cần trung gian**, dựa trên một **sổ cái công khai, phân tán**, được bảo vệ bằng **bằng chứng công việc (proof-of-work)**.

Ngày **3 tháng 1 năm 2009**, Nakamoto khai thác **khối nguyên thủy (genesis block)**, chứa dòng chữ trích tiêu đề báo *The Times* cùng ngày: *"Chancellor on brink of second bailout for banks"* (Bộ trưởng Tài chính sắp tung gói cứu trợ thứ hai cho các ngân hàng). Danh tính thật của Satoshi Nakamoto **đến nay vẫn chưa được xác định**.

## 2. Những ý tưởng tiền thân

Bitcoin kết hợp nhiều ý tưởng đã có:

- **DigiCash** (David Chaum, 1989): tiền điện tử ẩn danh dùng chữ ký mù, nhưng vẫn tập trung.
- **Hashcash** (Adam Back, 1997): dùng proof-of-work để chống thư rác.
- **b-money** (Wei Dai, 1998) và **Bit Gold** (Nick Szabo, 1998–2005): các đề xuất tiền điện tử phi tập trung.
- **Chuỗi dấu thời gian** (Stuart Haber và W. Scott Stornetta, 1991): liên kết các tài liệu bằng hàm băm để chống sửa đổi — được trích dẫn trong bài báo Bitcoin.

## 3. Các thành phần kỹ thuật

### 3.1. Hàm băm mật mã

**Hàm băm (hash function)** $H$ biến dữ liệu đầu vào có độ dài bất kỳ thành chuỗi có độ dài cố định. Bitcoin dùng **SHA-256** (do NSA thiết kế, chuẩn hóa bởi NIST năm 2001), cho đầu ra 256 bit. Tính chất quan trọng:

- **Tất định**: cùng đầu vào cho cùng đầu ra.
- **Hiệu ứng tuyết lở**: thay đổi 1 bit đầu vào làm thay đổi khoảng một nửa số bit đầu ra.
- **Kháng tiền ảnh (preimage resistance)**: biết $y$, rất khó tìm $x$ sao cho $H(x) = y$.
- **Kháng va chạm (collision resistance)**: rất khó tìm $x \ne x'$ sao cho $H(x) = H(x')$.

Theo **nghịch lý ngày sinh**, để tìm va chạm cho hàm băm $n$ bit cần khoảng $2^{n/2}$ phép thử — với SHA-256 là $2^{128}$, quá lớn để khả thi.

### 3.2. Chuỗi khối

Mỗi **khối (block)** chứa:

- Danh sách các giao dịch.
- **Giá trị băm của khối trước** → tạo thành **chuỗi**.
- **Gốc Merkle (Merkle root)**: giá trị băm tổng hợp của tất cả giao dịch, tính bằng **cây Merkle** (Ralph Merkle, 1979) — cho phép chứng minh một giao dịch thuộc khối chỉ với $O(\log n)$ giá trị băm.
- Dấu thời gian, độ khó mục tiêu, và một số **nonce**.

Nếu ai đó sửa một giao dịch trong khối cũ, giá trị băm của khối đó thay đổi, làm "đứt" liên kết với tất cả các khối sau.

### 3.3. Bằng chứng công việc (Proof-of-Work)

Để thêm một khối mới, **thợ đào (miner)** phải tìm một giá trị **nonce** sao cho giá trị băm (SHA-256 hai lần) của tiêu đề khối **nhỏ hơn một ngưỡng mục tiêu** $T$:

$$
H(H(\text{header} \,\|\, \text{nonce})) < T
$$

Vì hàm băm không thể dự đoán, cách duy nhất là **thử ngẫu nhiên** hàng tỷ tỷ lần. Xác suất một lần thử thành công là $T / 2^{256}$, nên số lần thử kỳ vọng là $2^{256}/T$.

Độ khó được **điều chỉnh mỗi 2016 khối** (khoảng 2 tuần) để thời gian trung bình giữa hai khối giữ ở khoảng **10 phút**:

$$
T_{\text{mới}} = T_{\text{cũ}} \times \frac{\text{thời gian thực tế cho 2016 khối}}{2016 \times 10 \text{ phút}}
$$

(với giới hạn thay đổi tối đa 4 lần mỗi lần điều chỉnh).

Thợ đào thành công nhận **phần thưởng khối** (block subsidy) cộng phí giao dịch.

### 3.4. Quy tắc chuỗi dài nhất

Khi có hai phiên bản chuỗi cạnh tranh, các nút chấp nhận chuỗi có **nhiều công việc tích lũy nhất** (thường gọi đơn giản là "chuỗi dài nhất"). Để viết lại lịch sử, kẻ tấn công phải làm lại công việc của tất cả các khối sau và vượt qua phần còn lại của mạng — đòi hỏi kiểm soát hơn **50% sức mạnh tính toán** (**tấn công 51%**).

Trong bài báo, Nakamoto tính xác suất kẻ tấn công nắm tỷ lệ sức mạnh $q < 0{,}5$ bắt kịp khi đang tụt lại $z$ khối, dựa trên bài toán **người đánh bạc phá sản (gambler's ruin)**:

$$
q_z = \begin{cases} 1 & \text{nếu } p \le q \\ (q/p)^z & \text{nếu } p > q \end{cases}
$$

với $p = 1 - q$. Xác suất này **giảm theo hàm mũ** khi $z$ tăng — đó là lý do người ta thường chờ **6 xác nhận** (khoảng 1 giờ) cho các giao dịch lớn.

## 4. Chính sách tiền tệ của Bitcoin

- Phần thưởng khối ban đầu là **50 BTC**, **giảm một nửa (halving)** sau mỗi **210.000 khối** (khoảng 4 năm). Các lần halving: 2012 (25 BTC), 2016 (12,5), 2020 (6,25), **tháng 4/2024** (3,125).
- Tổng cung tối đa:

$$
\sum_{i=0}^{\infty} 210000 \times \frac{50}{2^i} = 210000 \times 50 \times 2 = 21.000.000 \text{ BTC}
$$

(thực tế ít hơn một chút do làm tròn). Đồng bitcoin cuối cùng dự kiến được đào vào khoảng năm **2140**.
- Đơn vị nhỏ nhất: **1 satoshi = $10^{-8}$ BTC**.

Giao dịch thương mại nổi tiếng đầu tiên: ngày **22/5/2010**, lập trình viên **Laszlo Hanyecz** trả **10.000 BTC** cho hai chiếc pizza — ngày này được cộng đồng gọi là **"Bitcoin Pizza Day"**.

## 5. Sau Bitcoin: Ethereum và hợp đồng thông minh

Năm **2013**, **Vitalik Buterin** đề xuất **Ethereum**, ra mắt năm **2015**. Ethereum mở rộng blockchain thành một "máy tính thế giới" có thể chạy **hợp đồng thông minh (smart contracts)** — chương trình tự thực thi trên chuỗi. Khái niệm hợp đồng thông minh do **Nick Szabo** đề xuất từ năm 1994.

Ngày **15/9/2022**, sự kiện **"The Merge"** chuyển Ethereum từ proof-of-work sang **bằng chứng cổ phần (proof-of-stake)**, giảm mức tiêu thụ năng lượng của mạng khoảng **99,95%** (theo Ethereum Foundation).

## 6. Tranh luận và hạn chế

- **Tiêu thụ năng lượng**: Theo **Chỉ số Tiêu thụ Điện năng Bitcoin của Cambridge (CBECI)**, mạng Bitcoin tiêu thụ ước tính khoảng **100–170 TWh/năm** (tùy thời điểm), tương đương mức tiêu thụ điện của một quốc gia cỡ trung bình.
- **Khả năng mở rộng**: Bitcoin chỉ xử lý khoảng **7 giao dịch/giây**, so với hàng chục nghìn của Visa. Các giải pháp lớp 2 như **Lightning Network** (Poon & Dryja, 2016) được phát triển.
- **Biến động giá** cực lớn, rủi ro đầu cơ, lừa đảo, và sự sụp đổ của các sàn giao dịch tập trung (như **FTX** năm 2022).
- **"Blockchain có cần thiết không?"**: nhiều nhà nghiên cứu chỉ ra rằng phần lớn ứng dụng doanh nghiệp được quảng bá dùng blockchain có thể làm tốt hơn bằng cơ sở dữ liệu truyền thống — blockchain chỉ thực sự có giá trị khi cần **đồng thuận giữa các bên không tin tưởng nhau** và không có bên trung gian tin cậy.
- **Pháp lý**: El Salvador là quốc gia đầu tiên công nhận Bitcoin là tiền tệ hợp pháp (2021), nhưng đã điều chỉnh chính sách này năm 2025 theo thỏa thuận với IMF. Năm 2024, Ủy ban Chứng khoán Mỹ (SEC) phê duyệt các **quỹ ETF Bitcoin giao ngay**. Tại Việt Nam, **Luật Công nghiệp công nghệ số** (thông qua tháng 6/2025, có hiệu lực từ 1/1/2026) lần đầu tiên đưa ra khái niệm pháp lý về **tài sản số** và **tài sản mã hóa**.

## Tài liệu tham khảo

- Nakamoto, S. (2008). *Bitcoin: A Peer-to-Peer Electronic Cash System*. bitcoin.org/bitcoin.pdf.
- Haber, S., & Stornetta, W. S. (1991). How to time-stamp a digital document. *Journal of Cryptology*, 3(2), 99–111.
- Merkle, R. C. (1988). A digital signature based on a conventional encryption function. *CRYPTO '87*, LNCS 293, 369–378.
- Buterin, V. (2013). *Ethereum White Paper: A Next-Generation Smart Contract and Decentralized Application Platform*.
- Narayanan, A., Bonneau, J., Felten, E., Miller, A., & Goldfeder, S. (2016). *Bitcoin and Cryptocurrency Technologies*. Princeton University Press.
- Cambridge Centre for Alternative Finance. *Cambridge Bitcoin Electricity Consumption Index* (ccaf.io/cbnsi/cbeci).
