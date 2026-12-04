---
title: Lạm phát và thuyết số lượng tiền tệ
topic: Transport, Travel & Economy
tags: [lạm phát, MV=PQ, Fisher, Friedman, siêu lạm phát, CPI, ngân hàng trung ương, đường cong Phillips]
---

# Lạm phát và thuyết số lượng tiền tệ

## 1. Lạm phát là gì?

**Lạm phát (inflation)** là sự **tăng liên tục của mức giá chung** của hàng hóa và dịch vụ trong một nền kinh tế theo thời gian — đồng nghĩa với việc **sức mua** của đồng tiền **giảm** đi. Ngược lại, **giảm phát (deflation)** là sự giảm liên tục của mức giá chung.

Lưu ý: giá **một mặt hàng** tăng (ví dụ: giá xăng tăng) chưa phải là lạm phát; lạm phát là khi **mặt bằng giá chung** tăng.

### 1.1. Đo lường: Chỉ số giá tiêu dùng (CPI)

Cách đo phổ biến nhất là **Chỉ số Giá Tiêu dùng (Consumer Price Index – CPI)**: theo dõi giá của một **"giỏ hàng hóa"** đại diện mà các hộ gia đình thường mua (lương thực, nhà ở, điện nước, đi lại, y tế, giáo dục...).

CPI thường được tính theo **công thức Laspeyres** với quyền số cố định từ kỳ gốc:

$$
\text{CPI}_t = \frac{\sum_i p_{i,t} \, q_{i,0}}{\sum_i p_{i,0} \, q_{i,0}} \times 100
$$

với $p_{i,t}$ là giá mặt hàng $i$ ở kỳ $t$, $q_{i,0}$ là lượng tiêu dùng ở kỳ gốc.

**Tỷ lệ lạm phát**:

$$
\pi_t = \frac{\text{CPI}_t - \text{CPI}_{t-1}}{\text{CPI}_{t-1}} \times 100\%
$$

Tại Việt Nam, CPI được **Tổng cục Thống kê** (từ 3/2025 là **Cục Thống kê**, Bộ Tài chính) tính hằng tháng, với giỏ hàng gồm **11 nhóm** hàng hóa và dịch vụ chính.

CPI có một số hạn chế đã biết: Báo cáo của **Ủy ban Boskin** (Mỹ, 1996) ước tính CPI của Mỹ khi đó **phóng đại** lạm phát khoảng **1,1 điểm phần trăm** mỗi năm do: **thiên lệch thay thế** (người tiêu dùng chuyển sang mặt hàng rẻ hơn khi giá tăng), **thiên lệch chất lượng** (sản phẩm tốt hơn nhưng giá chỉ được ghi nhận là tăng), và **thiên lệch sản phẩm mới**.

### 1.2. Các chỉ số khác

- **Lạm phát cơ bản (core inflation)**: loại bỏ các mặt hàng biến động mạnh như **lương thực, thực phẩm** và **năng lượng**.
- **Chỉ số giảm phát GDP (GDP deflator)**: tỷ lệ GDP danh nghĩa trên GDP thực.
- **Chỉ số PCE** (Personal Consumption Expenditures): được **Cục Dự trữ Liên bang Mỹ (Fed)** ưa dùng.

## 2. Phương trình trao đổi

### 2.1. Irving Fisher

Ý tưởng rằng **số lượng tiền** ảnh hưởng đến **giá cả** đã có từ lâu. Nhà triết học **David Hume** (*Of Money*, 1752) và nhà tư tưởng Tây Ban Nha **Martín de Azpilcueta** (thuộc **Trường phái Salamanca**, 1556) — người quan sát thấy giá cả ở Tây Ban Nha tăng mạnh sau khi **vàng bạc từ châu Mỹ** đổ về — là những người đi trước.

Năm **1911**, nhà kinh tế học người Mỹ **Irving Fisher** (Đại học Yale) xuất bản *The Purchasing Power of Money*, trình bày **phương trình trao đổi (equation of exchange)**:

$$
M \cdot V = P \cdot Q
$$

trong đó:

- $M$: **khối lượng tiền** trong lưu thông (cung tiền).
- $V$: **vòng quay (tốc độ lưu thông) của tiền** — số lần trung bình một đơn vị tiền được dùng để mua hàng hóa, dịch vụ cuối cùng trong một năm.
- $P$: **mức giá chung**.
- $Q$ (hoặc $Y$): **sản lượng thực** (GDP thực).

Về bản chất, đây là một **đẳng thức kế toán**: vế phải $P \cdot Q$ là **GDP danh nghĩa** (tổng giá trị chi tiêu), vế trái $M \cdot V$ là tổng số tiền được chi tiêu. Phương trình **luôn đúng** theo định nghĩa (vì $V$ được định nghĩa là $PQ/M$).

### 2.2. Thuyết số lượng tiền tệ

Phương trình trở thành một **lý thuyết** khi thêm các **giả định**:

1. **$V$ ổn định** (hoặc thay đổi chậm, có thể dự đoán) — vì nó phụ thuộc vào thói quen thanh toán, công nghệ ngân hàng.
2. **$Q$ được quyết định bởi các yếu tố thực** (lao động, vốn, công nghệ) — không phụ thuộc vào cung tiền trong **dài hạn**.

Với các giả định này, **tăng cung tiền $M$ sẽ dẫn đến tăng mức giá $P$** tương ứng.

Lấy logarit và vi phân theo thời gian (biến phương trình nhân thành phương trình cộng các tốc độ tăng trưởng):

$$
\frac{\dot{M}}{M} + \frac{\dot{V}}{V} = \frac{\dot{P}}{P} + \frac{\dot{Q}}{Q}
$$

hay gần đúng:

$$
\pi \approx g_M + g_V - g_Q
$$

Nếu $g_V \approx 0$: **Tỷ lệ lạm phát ≈ Tốc độ tăng cung tiền − Tốc độ tăng trưởng kinh tế thực**.

Ví dụ: Nếu cung tiền tăng **15%/năm**, kinh tế tăng trưởng thực **6%/năm**, vòng quay tiền không đổi, thì lạm phát khoảng **9%/năm**.

### 2.3. Milton Friedman

Nhà kinh tế học **Milton Friedman** (Đại học Chicago, **Nobel Kinh tế 1976**) là người phục hưng thuyết số lượng tiền tệ trong thế kỷ 20, sáng lập trường phái **Chủ nghĩa Tiền tệ (Monetarism)**. Câu nói nổi tiếng nhất của ông (1963): *"Lạm phát luôn luôn và ở mọi nơi là một hiện tượng tiền tệ"* (*Inflation is always and everywhere a monetary phenomenon*).

Trong cuốn ***A Monetary History of the United States, 1867–1960*** (1963) viết cùng **Anna Schwartz**, Friedman lập luận rằng **Đại Suy thoái** (1929–1933) trở nên tồi tệ chủ yếu do **Fed** để cung tiền **giảm khoảng một phần ba** — một luận điểm có ảnh hưởng lớn. Năm 2002, **Ben Bernanke** (khi đó là thành viên Hội đồng Thống đốc Fed, sau này là Chủ tịch Fed và đoạt Nobel Kinh tế 2022) phát biểu tại lễ mừng sinh nhật 90 tuổi của Friedman: *"Ông nói đúng, chúng tôi đã gây ra nó. Chúng tôi rất xin lỗi."*

### 2.4. Bằng chứng và hạn chế

- **Dài hạn**: Mối quan hệ giữa tăng trưởng tiền và lạm phát **rất mạnh** khi so sánh giữa các quốc gia và trong thời gian dài, đặc biệt ở các nước có **lạm phát cao**. Nghiên cứu của **McCandless và Weber (1995)** cho 110 quốc gia trong 30 năm cho thấy tương quan giữa tăng trưởng cung tiền và lạm phát gần bằng **0,95**.
- **Ngắn hạn và lạm phát thấp**: Mối quan hệ **yếu hơn nhiều**. Từ những năm 1980, **vòng quay tiền** ($V$) ở nhiều nước trở nên **bất ổn**, do đổi mới tài chính. Sau **khủng hoảng tài chính 2008**, Fed tăng mạnh cơ sở tiền tệ qua **nới lỏng định lượng (QE)**, nhưng lạm phát ở Mỹ vẫn **thấp** trong nhiều năm — một phần vì $V$ **giảm mạnh** (ngân hàng giữ tiền làm dự trữ thay vì cho vay).
- Do đó, các ngân hàng trung ương hiện đại chủ yếu điều hành chính sách bằng **lãi suất** thay vì nhắm mục tiêu cung tiền trực tiếp.

## 3. Siêu lạm phát

**Siêu lạm phát (hyperinflation)** theo định nghĩa kinh điển của nhà kinh tế **Phillip Cagan** (1956) là khi lạm phát vượt quá **50% mỗi tháng** — tương đương khoảng **13.000%** mỗi năm:

$$
(1 + 0{,}5)^{12} - 1 \approx 128{,}7 \;\Rightarrow\; \approx 12.875\%/\text{năm}
$$

Siêu lạm phát gần như luôn xuất phát từ việc chính phủ **in tiền** để tài trợ **thâm hụt ngân sách** khổng lồ, thường trong bối cảnh chiến tranh, khủng hoảng chính trị, hoặc sụp đổ sản xuất.

| Quốc gia | Thời gian | Đặc điểm |
|---|---|---|
| **Đức (Cộng hòa Weimar)** | 1921–1923 | Đỉnh điểm tháng 10/1923: giá tăng gấp đôi khoảng mỗi **3–4 ngày**; 1 USD = **4,2 nghìn tỷ** Mark. Người ta dùng tiền giấy để nhóm lửa, dán tường |
| **Hungary** | 1945–1946 | **Kỷ lục thế giới**: tháng 7/1946, giá tăng gấp đôi khoảng mỗi **15 giờ**; lạm phát tháng khoảng $4{,}19 \times 10^{16}$%. Tờ tiền mệnh giá lớn nhất từng phát hành: **100 triệu tỷ (10²⁰) pengő** |
| **Zimbabwe** | 2007–2009 | Tháng 11/2008: lạm phát tháng ước tính khoảng **79,6 tỷ %**; giá tăng gấp đôi khoảng mỗi **25 giờ**; tờ tiền **100 nghìn tỷ đô la Zimbabwe** |
| **Venezuela** | 2016–2021 | Lạm phát năm 2018 ước tính khoảng **65.000% – 130.000%** (theo các nguồn khác nhau) |

Siêu lạm phát ở Đức được nhiều nhà sử học coi là một trong những yếu tố góp phần làm **mất ổn định xã hội**, tạo điều kiện cho sự trỗi dậy của chủ nghĩa cực đoan sau này — dù tác động trực tiếp hơn đến sự lên nắm quyền của Đảng Quốc xã năm 1933 là **Đại Suy thoái** và **giảm phát** dưới thời Thủ tướng **Heinrich Brüning**.

## 4. Nguyên nhân khác của lạm phát

Ngoài nguyên nhân **tiền tệ**, các nhà kinh tế còn phân biệt:

- **Lạm phát do cầu kéo (demand-pull)**: tổng cầu (tiêu dùng, đầu tư, chi tiêu chính phủ) tăng vượt quá khả năng sản xuất của nền kinh tế.
- **Lạm phát do chi phí đẩy (cost-push)**: chi phí sản xuất tăng — ví dụ, **cú sốc giá dầu** năm **1973** (OPEC cấm vận) và **1979** (Cách mạng Iran) dẫn đến **"lạm phát đình trệ" (stagflation)** — vừa lạm phát cao, vừa thất nghiệp cao — ở các nước phương Tây.
- **Lạm phát kỳ vọng**: Nếu mọi người **kỳ vọng** giá sẽ tăng, họ sẽ đòi tăng lương, doanh nghiệp tăng giá trước — tạo ra **vòng xoáy giá – lương**.

### Lạm phát 2021–2023

Sau đại dịch COVID-19, thế giới chứng kiến làn sóng lạm phát cao nhất trong khoảng **40 năm**. CPI của Mỹ đạt đỉnh **9,1%** (tháng 6/2022); khu vực đồng euro đạt **10,6%** (tháng 10/2022). Nguyên nhân là sự kết hợp của: **gói kích thích tài khóa** khổng lồ, **nới lỏng tiền tệ**, **đứt gãy chuỗi cung ứng**, **cầu phục hồi mạnh**, và **cú sốc giá năng lượng, lương thực** sau khi **Nga tấn công Ukraine** (tháng 2/2022). Các ngân hàng trung ương phản ứng bằng cách **tăng lãi suất** nhanh nhất trong nhiều thập kỷ: Fed tăng lãi suất từ gần **0%** lên **5,25–5,5%** trong khoảng 16 tháng (3/2022 – 7/2023).

## 5. Đường cong Phillips

Năm **1958**, nhà kinh tế học người New Zealand **William Phillips** (tại LSE) công bố nghiên cứu dữ liệu nước Anh giai đoạn **1861–1957**, phát hiện **mối quan hệ nghịch** giữa **tỷ lệ thất nghiệp** và **tốc độ tăng lương danh nghĩa** — sau đó được mở rộng thành quan hệ giữa thất nghiệp và **lạm phát**: **đường cong Phillips**.

Năm **1960**, **Paul Samuelson** và **Robert Solow** gợi ý rằng các nhà hoạch định chính sách có thể **đánh đổi**: chấp nhận lạm phát cao hơn để có thất nghiệp thấp hơn.

Năm **1967–1968**, **Milton Friedman** và **Edmund Phelps** (Nobel 2006) **độc lập** phản bác: sự đánh đổi chỉ tồn tại trong **ngắn hạn**. Trong **dài hạn**, khi người lao động điều chỉnh **kỳ vọng lạm phát**, thất nghiệp sẽ quay về **"tỷ lệ thất nghiệp tự nhiên"** — đường cong Phillips dài hạn là **thẳng đứng**. Đường cong Phillips được **mở rộng bằng kỳ vọng**:

$$
\pi_t = \pi_t^e - \beta (u_t - u^*) + \varepsilon_t
$$

với $\pi^e$ là lạm phát kỳ vọng, $u$ là tỷ lệ thất nghiệp, $u^*$ là tỷ lệ thất nghiệp tự nhiên. Dự đoán của họ được xác nhận bởi tình trạng **lạm phát đình trệ** những năm 1970.

## 6. Ngân hàng trung ương và mục tiêu lạm phát

Năm **1990**, **New Zealand** trở thành nước đầu tiên chính thức áp dụng chính sách **"lạm phát mục tiêu" (inflation targeting)**, với Ngân hàng Dự trữ New Zealand có **mục tiêu lạm phát rõ ràng** (ban đầu 0–2%). Sau đó, nhiều ngân hàng trung ương áp dụng, với mục tiêu phổ biến khoảng **2%** (Fed chính thức công bố năm 2012; ECB có mục tiêu 2% đối xứng từ 2021).

Tại sao mục tiêu là **2%** mà không phải **0%**?

- CPI có xu hướng **phóng đại** lạm phát thực tế.
- Một chút lạm phát giúp **tránh giảm phát** — vốn rất nguy hiểm (người tiêu dùng trì hoãn mua sắm, gánh nặng nợ thực tăng — như **Nhật Bản** trong "**những thập kỷ mất mát**").
- Tạo **dư địa** để ngân hàng trung ương **giảm lãi suất** khi suy thoái (lãi suất danh nghĩa khó giảm dưới 0).
- **"Bôi trơn"** thị trường lao động: giúp điều chỉnh lương thực tế mà không cần cắt lương danh nghĩa (vốn gặp nhiều phản kháng).

### Việt Nam

Việt Nam từng trải qua **lạm phát phi mã** trong những năm **1980**: lạm phát năm **1986** khoảng **774,7%**, sau cuộc **cải cách giá – lương – tiền** thất bại năm 1985 (đổi tiền: 1 đồng mới = 10 đồng cũ). Nhờ **Đổi Mới** và các biện pháp ổn định vĩ mô (thả nổi giá, tăng lãi suất thực dương năm 1989), lạm phát giảm mạnh xuống khoảng **34,7%** năm 1989. Các đợt lạm phát cao gần đây là năm **2008** (khoảng **23%**) và năm **2011** (khoảng **18,6%**). Từ năm 2012, lạm phát được kiểm soát ở mức thấp (thường dưới **4%**); năm **2024**, CPI bình quân tăng khoảng **3,63%**.

## 7. Kết luận

Lạm phát là một trong những vấn đề kinh tế ảnh hưởng **trực tiếp** đến đời sống mỗi người: nó làm **xói mòn** giá trị tiết kiệm, ảnh hưởng đến thu nhập thực, và có tác động **tái phân phối** (thường bất lợi cho người có thu nhập cố định và người nghèo). Phương trình trao đổi $MV = PQ$ tuy đơn giản nhưng chứa đựng một chân lý quan trọng: **trong dài hạn, in quá nhiều tiền sẽ dẫn đến lạm phát**. Tuy nhiên, trong ngắn hạn, lạm phát là hiện tượng **phức tạp** chịu ảnh hưởng của nhiều yếu tố — cung, cầu, kỳ vọng và cú sốc bên ngoài.

## Tài liệu tham khảo

- Fisher, I. (1911). *The Purchasing Power of Money*. Macmillan.
- Friedman, M., & Schwartz, A. J. (1963). *A Monetary History of the United States, 1867–1960*. Princeton University Press.
- Friedman, M. (1968). The role of monetary policy. *American Economic Review*, 58(1), 1–17.
- Phillips, A. W. (1958). The relation between unemployment and the rate of change of money wage rates in the United Kingdom, 1861–1957. *Economica*, 25(100), 283–299.
- Cagan, P. (1956). The monetary dynamics of hyperinflation. In M. Friedman (Ed.), *Studies in the Quantity Theory of Money*. University of Chicago Press.
- McCandless, G. T., & Weber, W. E. (1995). Some monetary facts. *Federal Reserve Bank of Minneapolis Quarterly Review*, 19(3), 2–11.
- Hanke, S. H., & Krus, N. (2013). World hyperinflations. In *The Handbook of Major Events in Economic History*. Routledge.
- Mankiw, N. G. (2021). *Macroeconomics* (11th ed.). Worth Publishers.
- Tổng cục Thống kê. *Niên giám thống kê Việt Nam* (các năm).
