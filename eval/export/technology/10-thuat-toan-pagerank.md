---
title: Thuật toán PageRank và nền tảng toán học của Google
topic: Technology
tags: [PageRank, Google, chuỗi Markov, vector riêng, power iteration, đồ thị]
---

# Thuật toán PageRank và nền tảng toán học của Google

## 1. Bài toán xếp hạng trang web read 

Vào giữa những năm 1990, World Wide Web phát triển bùng nổ. Các công cụ tìm kiếm thời đó như **AltaVista**, **Lycos**, **Excite** chủ yếu xếp hạng trang web dựa trên **nội dung văn bản**: trang nào chứa từ khóa nhiều lần, ở vị trí nổi bật thì được xếp cao. Cách làm này dễ bị thao túng — người làm web chỉ cần lặp lại từ khóa hàng trăm lần, thậm chí viết chữ trắng trên nền trắng.

Năm **1996**, hai nghiên cứu sinh tiến sĩ tại **Đại học Stanford**, **Larry Page** và **Sergey Brin**, bắt đầu dự án **BackRub** — phân tích **cấu trúc liên kết** giữa các trang web. Ý tưởng được trình bày trong bài báo **"The Anatomy of a Large-Scale Hypertextual Web Search Engine"** tại hội nghị **WWW7** (Brisbane, tháng 4/1998), và báo cáo kỹ thuật "The PageRank Citation Ranking: Bringing Order to the Web" (Page, Brin, Motwani, Winograd, 1999). Tháng **9 năm 1998**, họ thành lập công ty **Google**.

Tên **PageRank** vừa có nghĩa là "xếp hạng trang", vừa là chơi chữ với tên của **Larry Page**. Bằng sáng chế PageRank (US 6,285,999) thuộc về Đại học Stanford, cấp phép độc quyền cho Google — Stanford nhận cổ phiếu Google, sau này bán được khoảng 336 triệu USD.

## 2. Ý tưởng: liên kết như phiếu bầu

PageRank lấy cảm hứng từ **phân tích trích dẫn khoa học (bibliometrics)**: một bài báo được nhiều bài khác trích dẫn có lẽ là quan trọng. Tương tự, một trang web được nhiều trang khác **liên kết đến** có lẽ là quan trọng.

Nhưng không phải phiếu bầu nào cũng ngang nhau:

1. Liên kết từ một trang **quan trọng** có giá trị hơn liên kết từ một trang ít quan trọng.
2. Một trang có **nhiều liên kết ra** thì "chia nhỏ" sự ủng hộ của nó cho từng trang được liên kết.

Đây là định nghĩa **đệ quy**: tầm quan trọng của một trang phụ thuộc vào tầm quan trọng của các trang liên kết đến nó.

## 3. Công thức

### 3.1. Phiên bản đơn giản

Gọi $PR(p)$ là PageRank của trang $p$, $B(p)$ là tập các trang liên kết **đến** $p$, $L(q)$ là số liên kết **ra** từ trang $q$:

$$
PR(p) = \sum_{q \in B(p)} \frac{PR(q)}{L(q)}
$$

### 3.2. Mô hình "người lướt web ngẫu nhiên"

Brin và Page diễn giải PageRank qua mô hình **người lướt web ngẫu nhiên (random surfer)**: một người bắt đầu ở một trang bất kỳ và liên tục nhấp vào một liên kết **ngẫu nhiên** trên trang hiện tại. PageRank của một trang là **xác suất dài hạn** người đó đang ở trang đó.

Tuy nhiên, có hai vấn đề:

- **Trang cụt (dangling nodes)**: trang không có liên kết ra — người lướt bị "kẹt".
- **Bẫy (spider traps)**: nhóm trang chỉ liên kết với nhau — người lướt quanh quẩn mãi, hút hết PageRank.

Giải pháp: **hệ số giảm chấn (damping factor)** $d$. Ở mỗi bước, với xác suất $d$ người lướt nhấp vào một liên kết, và với xác suất $1-d$ người đó **"dịch chuyển tức thời" (teleport)** đến một trang ngẫu nhiên bất kỳ:

$$
PR(p) = \frac{1-d}{N} + d \sum_{q \in B(p)} \frac{PR(q)}{L(q)}
$$

với $N$ là tổng số trang. Bài báo gốc đề xuất $d = 0{,}85$, tức là trung bình người lướt nhấp khoảng $1/(1-0{,}85) \approx 6{,}7$ liên kết trước khi chuyển sang trang ngẫu nhiên.

## 4. Diễn giải đại số tuyến tính

### 4.1. Chuỗi Markov

Định nghĩa **ma trận chuyển** $M$ với $M_{ij} = 1/L(j)$ nếu trang $j$ liên kết đến trang $i$, và 0 nếu không. Các trang cụt được thay bằng cột đồng đều $1/N$. Khi đó $M$ là **ma trận ngẫu nhiên theo cột (column-stochastic)**: các phần tử không âm, mỗi cột có tổng bằng 1.

**Ma trận Google**:

$$
G = dM + \frac{1-d}{N}\mathbf{1}\mathbf{1}^\top
$$

Vector PageRank $\mathbf{r}$ thỏa mãn:

$$
\mathbf{r} = G\mathbf{r}, \qquad \sum_i r_i = 1, \quad r_i \ge 0
$$

Tức là $\mathbf{r}$ là **vector riêng** của $G$ ứng với **giá trị riêng 1** — hay chính là **phân phối dừng (stationary distribution)** của chuỗi Markov.

### 4.2. Tại sao nghiệm tồn tại và duy nhất?

Vì mọi phần tử của $G$ đều **dương** (nhờ thành phần teleport), theo **định lý Perron–Frobenius** (Oskar Perron, 1907; Georg Frobenius, 1912):

- Giá trị riêng lớn nhất là $\lambda_1 = 1$, **đơn**.
- Vector riêng tương ứng có thể chọn với mọi phần tử **dương**.
- Mọi giá trị riêng khác có $|\lambda| < 1$.

Về mặt chuỗi Markov, $G$ là **bất khả quy (irreducible)** và **không tuần hoàn (aperiodic)**, nên chuỗi có phân phối dừng duy nhất.

### 4.3. Phương pháp lặp lũy thừa (Power Iteration)

Với hàng tỷ trang, không thể giải trực tiếp. Thay vào đó, dùng **phương pháp lũy thừa**:

$$
\mathbf{r}^{(0)} = \frac{1}{N}\mathbf{1}, \qquad \mathbf{r}^{(k+1)} = G\mathbf{r}^{(k)}
$$

Lặp đến khi $\|\mathbf{r}^{(k+1)} - \mathbf{r}^{(k)}\|_1 < \varepsilon$.

Tốc độ hội tụ phụ thuộc vào giá trị riêng lớn thứ hai. **Haveliwala và Kamvar (2003)** chứng minh rằng với ma trận Google, $|\lambda_2| \le d$. Do đó sai số giảm khoảng $d^k = 0{,}85^k$ sau $k$ vòng lặp. Để đạt sai số $10^{-8}$: $k \approx \frac{\ln 10^{-8}}{\ln 0{,}85} \approx 113$ vòng. Bài báo gốc báo cáo khoảng **52 vòng lặp** là đủ để hội tụ ở mức chấp nhận được cho 322 triệu liên kết.

**Điểm hay**: dù $G$ là ma trận **đặc**, ta không bao giờ cần lưu nó. Vì $M$ rất **thưa** (mỗi trang chỉ có vài chục liên kết), phép nhân có thể tính hiệu quả:

$$
G\mathbf{r} = dM\mathbf{r} + \frac{1-d}{N}\mathbf{1}
$$

(khi $\sum r_i = 1$).

## 5. Ví dụ nhỏ

Xét 4 trang: A → B, A → C, B → C, C → A, D → C. Với $d = 0{,}85$, $N = 4$:

- C nhận liên kết từ A (chia đôi), B, và D → C có PageRank **cao nhất**.
- A nhận toàn bộ "phiếu" của C → A đứng thứ hai.
- D không có ai liên kết đến → chỉ nhận phần teleport $(1-d)/N = 0{,}0375$.

Giải hệ phương trình cho kết quả xấp xỉ: $PR(C) \approx 0{,}394$, $PR(A) \approx 0{,}373$, $PR(B) \approx 0{,}196$, $PR(D) = 0{,}0375$ (tổng bằng 1).

## 6. Ứng dụng ngoài tìm kiếm web

Ý tưởng PageRank — **tầm quan trọng lan truyền qua mạng lưới** — được áp dụng rộng rãi (xem tổng quan "PageRank Beyond the Web" của David Gleich, 2015):

- **Mạng trích dẫn**: xếp hạng bài báo khoa học, tạp chí (chỉ số **Eigenfactor**).
- **Sinh học**: xác định gen, protein quan trọng trong mạng tương tác (**GeneRank**).
- **Mạng xã hội**: Twitter dùng biến thể **"Who to Follow"** (Gupta và cộng sự, 2013).
- **Xử lý ngôn ngữ**: **TextRank** (Mihalcea & Tarau, 2004) trích xuất từ khóa và tóm tắt văn bản.
- **Thể thao**: xếp hạng đội bóng dựa trên kết quả đối đầu.
- **Phát hiện gian lận**, phân tích mạng lưới giao thông.

Một ý tưởng gần gũi là **thuật toán HITS** (Hubs and Authorities) của **Jon Kleinberg** (1999), phân biệt "trung tâm" (trang liên kết đến nhiều trang tốt) và "thẩm quyền" (trang được nhiều trung tâm tốt liên kết đến).

## 7. PageRank ngày nay

PageRank chỉ là **một trong hàng trăm tín hiệu** Google dùng để xếp hạng. Google ngừng công khai chỉ số **"Toolbar PageRank"** (thang 0–10) năm **2016**, một phần vì nó khuyến khích hành vi **mua bán liên kết** và spam liên kết (**link farms**). Để chống lại, Google giới thiệu thuộc tính **rel="nofollow"** (2005) và các thuật toán như **Penguin** (2012). Các hệ thống xếp hạng hiện đại kết hợp học máy, như **RankBrain** (2015) và **BERT** (2019).

Dù vậy, PageRank vẫn là một ví dụ kinh điển về sức mạnh của **toán học thuần túy** — đại số tuyến tính và xác suất — trong việc tạo ra một trong những công ty có ảnh hưởng nhất thế giới. Bài báo nổi tiếng của **Kurt Bryan và Tanya Leise** (2006) mô tả PageRank là "vector riêng trị giá 25 tỷ đô la".

## Tài liệu tham khảo

- Brin, S., & Page, L. (1998). The anatomy of a large-scale hypertextual Web search engine. *Computer Networks and ISDN Systems*, 30(1–7), 107–117.
- Page, L., Brin, S., Motwani, R., & Winograd, T. (1999). *The PageRank Citation Ranking: Bringing Order to the Web*. Stanford InfoLab Technical Report.
- Bryan, K., & Leise, T. (2006). The $25,000,000,000 eigenvector: The linear algebra behind Google. *SIAM Review*, 48(3), 569–581.
- Haveliwala, T. H., & Kamvar, S. D. (2003). *The Second Eigenvalue of the Google Matrix*. Stanford University Technical Report.
- Langville, A. N., & Meyer, C. D. (2006). *Google's PageRank and Beyond: The Science of Search Engine Rankings*. Princeton University Press.
- Gleich, D. F. (2015). PageRank beyond the Web. *SIAM Review*, 57(3), 321–363.
- Kleinberg, J. M. (1999). Authoritative sources in a hyperlinked environment. *Journal of the ACM*, 46(5), 604–632.
