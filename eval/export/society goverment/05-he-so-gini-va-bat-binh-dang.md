---
title: Hệ số Gini và đo lường bất bình đẳng
topic: Society & Government
tags: [Gini, đường cong Lorenz, bất bình đẳng, Kuznets, Piketty, tỷ lệ Palma]
---

# Hệ số Gini và đo lường bất bình đẳng

## 1. Tại sao cần đo bất bình đẳng?

Thu nhập bình quân đầu người (GDP/người) cho biết một quốc gia giàu đến mức nào **trung bình**, nhưng không cho biết **sự giàu có đó được phân phối ra sao**. Hai quốc gia có cùng thu nhập bình quân có thể rất khác nhau: một nước mà hầu hết mọi người có thu nhập gần mức trung bình, và một nước mà một nhóm nhỏ rất giàu trong khi đa số nghèo.

Đo lường bất bình đẳng giúp:

- Theo dõi tác động của chính sách kinh tế, thuế, phúc lợi.
- So sánh giữa các quốc gia và qua thời gian.
- Nghiên cứu mối quan hệ giữa bất bình đẳng và tăng trưởng, sức khỏe, ổn định xã hội.

## 2. Đường cong Lorenz

Năm **1905**, nhà kinh tế học người Mỹ **Max O. Lorenz**, khi còn là nghiên cứu sinh tại Đại học Wisconsin, đề xuất một công cụ đồ họa để biểu diễn sự phân phối thu nhập hoặc tài sản.

**Cách vẽ**:

1. Sắp xếp dân số từ **nghèo nhất** đến **giàu nhất**.
2. **Trục hoành** ($x$): tỷ lệ phần trăm **dân số tích lũy** (từ 0% đến 100%).
3. **Trục tung** ($y$): tỷ lệ phần trăm **thu nhập tích lũy** mà nhóm dân số đó nhận được.

Điểm $(x, y) = (0{,}4;\ 0{,}15)$ trên đường cong có nghĩa: **40% dân số nghèo nhất** nhận được **15% tổng thu nhập**.

**Đường bình đẳng tuyệt đối** là đường chéo 45° $y = x$: mỗi $x\%$ dân số nhận đúng $x\%$ thu nhập. Trong thực tế, đường cong Lorenz luôn nằm **dưới** đường chéo này; càng **cong xa** đường chéo, bất bình đẳng càng lớn.

Về mặt toán học, nếu $F(y)$ là hàm phân phối tích lũy của thu nhập và $\mu$ là thu nhập trung bình, đường cong Lorenz được định nghĩa:

$$
L(p) = \frac{1}{\mu} \int_0^{p} F^{-1}(q)\, dq, \quad p \in [0, 1]
$$

Đường cong Lorenz có các tính chất: $L(0) = 0$, $L(1) = 1$, **đơn điệu tăng** và **lồi**.

## 3. Hệ số Gini

### 3.1. Định nghĩa

Năm **1912**, nhà thống kê và xã hội học người Ý **Corrado Gini** (1884–1965) đề xuất **hệ số Gini** trong công trình *Variabilità e mutabilità* (Tính biến thiên và tính khả biến). (Gini sau này có quan hệ với chủ nghĩa phát xít Ý, và các quan điểm ưu sinh học của ông bị phê phán mạnh mẽ; nhưng công cụ thống kê của ông vẫn được sử dụng rộng rãi.)

Hệ số Gini liên hệ trực tiếp với đường cong Lorenz. Gọi:

- $A$ = diện tích giữa **đường bình đẳng tuyệt đối** và **đường cong Lorenz**.
- $B$ = diện tích **dưới** đường cong Lorenz.

Vì tổng diện tích dưới đường chéo là $A + B = \frac{1}{2}$:

$$
G = \frac{A}{A + B} = 2A = 1 - 2B = 1 - 2\int_0^1 L(p)\, dp
$$

### 3.2. Giá trị

- $G = 0$: **bình đẳng tuyệt đối** — mọi người có thu nhập như nhau.
- $G = 1$ (hay 100%): **bất bình đẳng tuyệt đối** — một người có toàn bộ thu nhập, những người còn lại không có gì.

Hệ số Gini thường được biểu diễn dưới dạng số thập phân (0,35) hoặc phần trăm (35), đôi khi gọi là **chỉ số Gini**.

### 3.3. Công thức từ dữ liệu rời rạc

Với $n$ cá nhân có thu nhập $y_1, y_2, \ldots, y_n$ và thu nhập trung bình $\bar{y}$, hệ số Gini bằng **một nửa chênh lệch tuyệt đối trung bình tương đối**:

$$
G = \frac{\sum_{i=1}^{n}\sum_{j=1}^{n} |y_i - y_j|}{2n^2 \bar{y}}
$$

Cách hiểu trực quan: lấy **ngẫu nhiên hai người**, hệ số Gini bằng **một nửa** chênh lệch thu nhập kỳ vọng giữa họ, chia cho thu nhập trung bình.

Khi dữ liệu đã được **sắp xếp tăng dần** ($y_1 \leq y_2 \leq \cdots \leq y_n$), có công thức tính nhanh hơn với độ phức tạp $O(n \log n)$:

$$
G = \frac{2\sum_{i=1}^{n} i \cdot y_i}{n \sum_{i=1}^{n} y_i} - \frac{n+1}{n}
$$

### 3.4. Ví dụ

Một làng có 5 hộ với thu nhập (triệu đồng/tháng): **2, 3, 5, 10, 30**. Tổng = 50, trung bình = 10.

$$
\sum i \cdot y_i = 1(2) + 2(3) + 3(5) + 4(10) + 5(30) = 2 + 6 + 15 + 40 + 150 = 213
$$

$$
G = \frac{2 \times 213}{5 \times 50} - \frac{6}{5} = \frac{426}{250} - 1{,}2 = 1{,}704 - 1{,}2 = 0{,}504
$$

Hệ số Gini ≈ **0,50** — mức bất bình đẳng khá cao.

## 4. Gini trên thế giới

Theo dữ liệu của **Ngân hàng Thế giới** (Gini dựa trên thu nhập hoặc chi tiêu, các năm gần nhất có sẵn):

| Nhóm / Quốc gia | Gini (xấp xỉ) |
|---|---|
| Các nước Bắc Âu, Slovakia, Slovenia, Bỉ | 0,24 – 0,28 |
| Đức, Pháp | khoảng 0,30 – 0,32 |
| **Việt Nam** | khoảng **0,36 – 0,37** |
| Trung Quốc | khoảng 0,36 – 0,38 |
| Hoa Kỳ | khoảng 0,39 – 0,41 |
| Brazil | khoảng 0,52 |
| **Nam Phi** | khoảng **0,63** — thuộc hàng **cao nhất thế giới** |

Lưu ý quan trọng khi so sánh:

- Gini dựa trên **thu nhập** hay **chi tiêu**: Gini theo chi tiêu (dùng ở nhiều nước đang phát triển, bao gồm Việt Nam) thường **thấp hơn** Gini theo thu nhập, vì người giàu tiết kiệm một phần lớn thu nhập.
- Gini **trước** hay **sau thuế và chuyển giao**: Ở các nước OECD, thuế và phúc lợi thường làm giảm Gini đáng kể. Ví dụ, nhiều nước châu Âu có Gini thu nhập thị trường (trước thuế) tương tự Mỹ, nhưng Gini thu nhập khả dụng (sau thuế và chuyển giao) thấp hơn nhiều.
- Bất bình đẳng về **tài sản (wealth)** thường **cao hơn nhiều** so với bất bình đẳng thu nhập — Gini tài sản ở nhiều nước vượt **0,7–0,8**.

## 5. Hạn chế của hệ số Gini

1. **Cùng Gini, khác phân phối**: Hai đường cong Lorenz khác nhau (**cắt nhau**) có thể cho cùng một giá trị Gini. Ví dụ, một xã hội mà người nghèo rất nghèo và một xã hội mà người giàu rất giàu có thể có cùng Gini.
2. **Nhạy cảm nhất với phần giữa**: Hệ số Gini nhạy cảm hơn với thay đổi ở **giữa** phân phối so với ở hai đầu (rất giàu và rất nghèo).
3. **Không phân rã được hoàn toàn**: Gini của toàn quốc **không thể** tách gọn gàng thành phần "bất bình đẳng giữa các vùng" và "bất bình đẳng trong từng vùng" (khác với chỉ số Theil).
4. **Phụ thuộc chất lượng dữ liệu**: Khảo sát hộ gia đình thường **bỏ sót người rất giàu** (họ ít tham gia khảo sát, khai báo thiếu thu nhập từ vốn). Các nhà nghiên cứu như **Thomas Piketty** và **Emmanuel Saez** đã kết hợp dữ liệu **thuế** để ước tính chính xác hơn phần thu nhập của nhóm giàu nhất.
5. **Không phản ánh cấu trúc dân số**: Một xã hội có nhiều sinh viên và người về hưu có thể có Gini cao hơn dù cơ hội suốt đời là như nhau.

## 6. Các chỉ số thay thế

- **Tỷ lệ Palma** (nhà kinh tế **José Gabriel Palma**, 2011): tỷ lệ giữa phần thu nhập của **10% giàu nhất** và **40% nghèo nhất**. Palma quan sát rằng ở hầu hết các quốc gia, **50% ở giữa** (từ phân vị thứ 5 đến 9) nhận khoảng **một nửa** tổng thu nhập khá ổn định; sự khác biệt chủ yếu đến từ phân phối giữa hai nhóm cực.

$$
\text{Palma} = \frac{S_{\text{top }10\%}}{S_{\text{bottom }40\%}}
$$

- **Tỷ lệ phân vị S80/S20**: thu nhập của 20% giàu nhất so với 20% nghèo nhất.
- **Chỉ số Theil** và **chỉ số Atkinson** (có tham số "ác cảm bất bình đẳng" $\varepsilon$ phản ánh mức độ xã hội quan tâm đến nhóm nghèo).
- **Tỷ phần thu nhập của 1% giàu nhất (Top 1% share)**: được phổ biến bởi Piketty, Saez và **Cơ sở dữ liệu Bất bình đẳng Thế giới (World Inequality Database – WID)**.

## 7. Những cuộc tranh luận lớn

### 7.1. Đường cong Kuznets

Năm **1955**, nhà kinh tế học **Simon Kuznets** (Nobel Kinh tế 1971) đề xuất giả thuyết rằng khi một nền kinh tế phát triển, bất bình đẳng ban đầu **tăng** (khi lao động chuyển từ nông nghiệp sang công nghiệp có năng suất cao hơn), sau đó **giảm** (khi phần lớn dân số đã chuyển đổi và giáo dục mở rộng) — tạo thành đường cong hình **chữ U ngược**. Tuy nhiên, Kuznets chỉ dựa trên dữ liệu hạn chế và tự thừa nhận rằng nghiên cứu của mình chỉ có thể gồm khoảng 5% dữ liệu thực nghiệm và 95% suy đoán.

### 7.2. Piketty và "Tư bản thế kỷ 21"

Năm **2013**, nhà kinh tế học Pháp **Thomas Piketty** xuất bản ***Le Capital au XXIe siècle*** (bản tiếng Anh 2014), dựa trên dữ liệu thuế lịch sử của nhiều quốc gia. Ông lập luận rằng sự giảm bất bình đẳng ở các nước phương Tây giữa thế kỷ 20 phần lớn là do các **cú sốc đặc biệt** (hai cuộc thế chiến, Đại Suy thoái, thuế lũy tiến cao) chứ không phải xu hướng tự nhiên của phát triển. Ông đề xuất bất đẳng thức nổi tiếng:

$$
r > g
$$

với $r$ là **tỷ suất lợi nhuận trên vốn** và $g$ là **tốc độ tăng trưởng kinh tế**. Khi $r > g$ trong thời gian dài, của cải thừa kế tích lũy nhanh hơn thu nhập từ lao động, có xu hướng làm **tập trung tài sản** ngày càng tăng. Cuốn sách gây tiếng vang lớn nhưng cũng bị phê bình về dữ liệu và lý thuyết (ví dụ: Acemoglu & Robinson, 2015; Rognlie, 2015).

### 7.3. Đường cong voi

**Branko Milanović** và **Christoph Lakner** (2016) phân tích sự thay đổi thu nhập toàn cầu giai đoạn **1988–2008** và vẽ ra **"đường cong voi" (elephant curve)**: tăng trưởng thu nhập rất cao ở **tầng lớp trung lưu mới nổi** của châu Á (đặc biệt Trung Quốc), rất cao ở nhóm **1% giàu nhất toàn cầu**, nhưng gần như **dậm chân tại chỗ** ở **tầng lớp trung lưu và lao động** của các nước giàu (phân vị khoảng 75–90 toàn cầu). Phát hiện này góp phần giải thích sự bất mãn chính trị ở nhiều nước phát triển, dù hình dạng đường cong phụ thuộc một phần vào cách xử lý dữ liệu.

## 8. Kết luận

Hệ số Gini là thước đo bất bình đẳng phổ biến nhất nhờ tính đơn giản và trực quan: một con số duy nhất từ 0 đến 1. Tuy nhiên, như mọi chỉ số tổng hợp, nó **che giấu** nhiều thông tin. Để hiểu đầy đủ bất bình đẳng, cần kết hợp nhiều thước đo, xem xét cả **thu nhập** và **tài sản**, **trước** và **sau** chính sách tái phân phối, cũng như các chiều cạnh khác như **bất bình đẳng cơ hội**, giáo dục và sức khỏe.

## Tài liệu tham khảo

- Lorenz, M. O. (1905). Methods of measuring the concentration of wealth. *Publications of the American Statistical Association*, 9(70), 209–219.
- Gini, C. (1912). *Variabilità e mutabilità*. Bologna: Tipografia di Paolo Cuppini.
- Kuznets, S. (1955). Economic growth and income inequality. *American Economic Review*, 45(1), 1–28.
- Piketty, T. (2014). *Capital in the Twenty-First Century*. Harvard University Press.
- Lakner, C., & Milanović, B. (2016). Global income distribution: From the fall of the Berlin Wall to the Great Recession. *World Bank Economic Review*, 30(2), 203–232.
- Palma, J. G. (2011). Homogeneous middles vs. heterogeneous tails, and the end of the 'Inverted-U'. *Development and Change*, 42(1), 87–153.
- Cowell, F. A. (2011). *Measuring Inequality* (3rd ed.). Oxford University Press.
- World Bank. *Poverty and Inequality Platform* (pip.worldbank.org).
