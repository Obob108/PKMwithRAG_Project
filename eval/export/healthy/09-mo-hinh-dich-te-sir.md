---
title: Mô hình dịch tễ học SIR và hệ số lây nhiễm R₀
topic: Health
tags: [SIR, Kermack-McKendrick, R0, dịch tễ học, phương trình vi phân, COVID-19]
---

# Mô hình dịch tễ học SIR và hệ số lây nhiễm R₀

## 1. Toán học gặp dịch bệnh

Việc dùng toán học để hiểu dịch bệnh có lịch sử lâu đời. Năm **1760**, nhà toán học Thụy Sĩ **Daniel Bernoulli** xây dựng mô hình để đánh giá lợi ích của việc **chủng đậu** phòng bệnh đậu mùa, ước tính rằng nếu xóa bỏ đậu mùa, tuổi thọ trung bình khi sinh sẽ tăng khoảng ba năm.

Năm **1906**, **William Hamer** đề xuất rằng tốc độ lây nhiễm tỷ lệ với **tích** số người dễ nhiễm và số người nhiễm bệnh — nguyên lý **tác dụng khối lượng (mass action)**, mượn từ hóa học. Bác sĩ **Ronald Ross** (Nobel 1902 cho phát hiện muỗi truyền sốt rét) xây dựng các mô hình toán học về lây truyền sốt rét đầu thế kỷ 20.

Năm **1927**, hai nhà khoa học tại Edinburgh — **William Ogilvy Kermack** (nhà hóa sinh, người bị mù hoàn toàn từ năm 26 tuổi do tai nạn trong phòng thí nghiệm) và **Anderson Gray McKendrick** (bác sĩ quân y) — công bố bài báo nền tảng "A Contribution to the Mathematical Theory of Epidemics" trên *Proceedings of the Royal Society A*. Mô hình **SIR** là trường hợp đặc biệt đơn giản nhất trong lý thuyết tổng quát của họ.

## 2. Mô hình SIR

Dân số $N$ được chia thành ba **ngăn (compartments)**:

- **S (Susceptible)**: người **dễ nhiễm**, chưa mắc bệnh và chưa có miễn dịch.
- **I (Infectious)**: người **đang nhiễm** và có khả năng lây bệnh.
- **R (Removed/Recovered)**: người **đã khỏi** (có miễn dịch) hoặc **tử vong** — không còn tham gia vào quá trình lây truyền.

$$
S \xrightarrow{\;\beta S I / N\;} I \xrightarrow{\;\gamma I\;} R
$$

### Hệ phương trình vi phân

$$
\frac{dS}{dt} = -\beta \frac{S I}{N}
$$

$$
\frac{dI}{dt} = \beta \frac{S I}{N} - \gamma I
$$

$$
\frac{dR}{dt} = \gamma I
$$

với $S + I + R = N$ (dân số không đổi — bỏ qua sinh, tử tự nhiên và di cư).

**Ý nghĩa các tham số**:

- $\beta$: **tốc độ lây truyền** — số tiếp xúc trung bình mỗi người mỗi ngày nhân với xác suất lây nhiễm mỗi lần tiếp xúc.
- $\gamma$: **tốc độ hồi phục** — nghịch đảo của thời gian lây nhiễm trung bình $D = 1/\gamma$. Ví dụ: nếu người bệnh lây nhiễm trung bình 5 ngày, $\gamma = 0{,}2$/ngày.

Giả định quan trọng của mô hình cơ bản: **trộn lẫn đồng nhất (homogeneous mixing)** — mỗi người có khả năng tiếp xúc với bất kỳ ai khác như nhau.

## 3. Hệ số lây nhiễm cơ bản $R_0$

### 3.1. Định nghĩa

**Hệ số lây nhiễm cơ bản** $R_0$ (đọc là "R không") là **số ca nhiễm mới trung bình** do **một người nhiễm bệnh** gây ra trong một quần thể **hoàn toàn dễ nhiễm**. Với mô hình SIR:

$$
R_0 = \frac{\beta}{\gamma} = \beta \cdot D
$$

### 3.2. Ngưỡng dịch bệnh

Tại thời điểm đầu, $S \approx N$, phương trình cho $I$ trở thành:

$$
\frac{dI}{dt} \approx (\beta - \gamma) I = \gamma (R_0 - 1) I
$$

- Nếu $R_0 > 1$: $I$ tăng theo hàm mũ → **dịch bùng phát**.
- Nếu $R_0 < 1$: $I$ giảm → dịch **tự tắt**.

Đây là **định lý ngưỡng** của Kermack–McKendrick. Trong giai đoạn đầu, số ca tăng theo $I(t) \approx I_0 e^{rt}$ với tốc độ tăng trưởng $r = \gamma(R_0 - 1)$. **Thời gian nhân đôi** là $T_d = \ln 2 / r$.

### 3.3. Hệ số lây nhiễm hiệu dụng $R_t$

Khi dịch tiến triển, số người dễ nhiễm giảm, và các biện pháp can thiệp được áp dụng. **Hệ số lây nhiễm hiệu dụng (effective reproduction number)**:

$$
R_t = R_0 \cdot \frac{S(t)}{N}
$$

(trong mô hình đơn giản không có can thiệp). Mục tiêu kiểm soát dịch là đưa $R_t < 1$.

### 3.4. Giá trị $R_0$ của một số bệnh (ước tính)

| Bệnh | $R_0$ (khoảng ước tính) |
|---|---|
| Sởi | 12–18 |
| Thủy đậu | 10–12 |
| Bại liệt | 5–7 |
| Đậu mùa | 5–7 |
| COVID-19 (chủng gốc) | 2–3 |
| COVID-19 (Omicron) | Cao hơn nhiều, ước tính khoảng 8–10 hoặc hơn |
| Cúm mùa | 1,2–1,8 |
| Ebola (2014) | 1,5–2,5 |

**Lưu ý**: $R_0$ **không phải** hằng số sinh học cố định của mầm bệnh — nó phụ thuộc vào **mật độ dân số, hành vi xã hội, môi trường**. Cùng một bệnh có thể có $R_0$ khác nhau ở các bối cảnh khác nhau. Một phân tích của Guerra và cộng sự (2017) cho thấy các ước tính $R_0$ của sởi trong tài liệu dao động rất rộng, nhiều nghiên cứu nằm ngoài khoảng 12–18 thường được trích dẫn.

## 4. Kết quả quan trọng của mô hình SIR

### 4.1. Đỉnh dịch

Số ca nhiễm đạt **đỉnh** khi $\frac{dI}{dt} = 0$, tức là khi:

$$
\frac{S}{N} = \frac{1}{R_0}
$$

Với $R_0 = 2{,}5$, đỉnh dịch xảy ra khi 60% dân số đã không còn dễ nhiễm.

### 4.2. Quy mô dịch cuối cùng

Một kết quả nổi tiếng: dịch bệnh **không** lây nhiễm cho toàn bộ dân số. Gọi $r_\infty = R(\infty)/N$ là tỷ lệ dân số cuối cùng bị nhiễm (giả sử ban đầu gần như toàn bộ dễ nhiễm). Nó thỏa mãn **phương trình quy mô cuối cùng (final size equation)**:

$$
1 - r_\infty = e^{-R_0 r_\infty}
$$

Đây là phương trình siêu việt, giải bằng phương pháp số (hoặc dùng hàm Lambert W). Một số giá trị:

| $R_0$ | Tỷ lệ cuối cùng bị nhiễm $r_\infty$ |
|---|---|
| 1,5 | ≈ 58% |
| 2,0 | ≈ 80% |
| 2,5 | ≈ 89% |
| 3,0 | ≈ 94% |

### 4.3. Hiện tượng "vượt quá" (overshoot)

Ngưỡng miễn dịch cộng đồng là $1 - 1/R_0$ (ví dụ: 60% với $R_0 = 2{,}5$). Nhưng nếu để dịch tự diễn biến không kiểm soát, quán tính của dịch khiến tổng số ca nhiễm (89%) **vượt xa** ngưỡng này — đây là lý do quan trọng để **"làm phẳng đường cong" (flatten the curve)**: kiểm soát dịch không chỉ giảm áp lực lên hệ thống y tế mà còn giảm tổng số ca nhiễm.

### 4.4. Miễn dịch cộng đồng và vaccine

Nếu một tỷ lệ $p$ dân số được tiêm vaccine (hiệu quả hoàn toàn) trước khi dịch xảy ra, $R_t = R_0(1-p)$. Để ngăn dịch: $R_0(1-p) < 1$, tức là:

$$
p > p_c = 1 - \frac{1}{R_0}
$$

## 5. Các mở rộng của mô hình

- **SEIR**: thêm ngăn **E (Exposed)** — người đã nhiễm nhưng **chưa** lây (thời kỳ ủ bệnh / tiềm ẩn). Phù hợp với COVID-19, sởi.
- **SIS**: không có miễn dịch lâu dài, người khỏi bệnh trở lại dễ nhiễm (ví dụ: một số bệnh lây qua đường tình dục do vi khuẩn).
- **SIRS**: miễn dịch suy giảm theo thời gian.
- **Mô hình có cấu trúc tuổi**: dùng **ma trận tiếp xúc** giữa các nhóm tuổi (dữ liệu từ nghiên cứu **POLYMOD**, Mossong và cộng sự, 2008).
- **Mô hình mạng lưới và mô hình dựa trên cá thể (agent-based)**: mô phỏng từng cá nhân và các mối quan hệ cụ thể.
- **Mô hình ngẫu nhiên (stochastic)**: quan trọng khi số ca ít, vì dịch có thể **tự tắt ngẫu nhiên** ngay cả khi $R_0 > 1$. Xác suất một ca đơn lẻ dẫn đến dịch lớn (với phân bố số ca thứ phát dạng Poisson) xấp xỉ bằng $r_\infty$, tức là cũng thỏa mãn phương trình quy mô cuối cùng.

### Siêu lây nhiễm

Mô hình cơ bản giả định mỗi người lây trung bình cho $R_0$ người, nhưng thực tế phân bố rất **không đồng đều**. Nghiên cứu của **Lloyd-Smith và cộng sự (2005)** trên *Nature* đề xuất dùng **phân bố nhị thức âm** với **tham số phân tán** $k$. Với SARS (2003), $k \approx 0{,}16$ — nghĩa là phần lớn ca lây nhiễm do một số ít **"người siêu lây nhiễm"** gây ra. Với COVID-19, các ước tính cũng cho thấy $k$ nhỏ (khoảng 0,1–0,5), gợi ý rằng khoảng **10–20% số ca** gây ra khoảng **80% số ca** lây nhiễm thứ phát (Endo và cộng sự, 2020).

## 6. Mô hình trong đại dịch COVID-19

Tháng **3 năm 2020**, **Báo cáo số 9** của nhóm **Imperial College London** do **Neil Ferguson** dẫn đầu sử dụng mô hình dựa trên cá thể ước tính rằng nếu không có biện pháp can thiệp, COVID-19 có thể gây khoảng **510.000** ca tử vong ở Anh và **2,2 triệu** ở Mỹ. Báo cáo này có ảnh hưởng lớn đến quyết định phong tỏa ở Anh và Mỹ.

Kinh nghiệm từ đại dịch cho thấy cả **giá trị** và **giới hạn** của mô hình: chúng giúp tư duy về các kịch bản và tác động của can thiệp, nhưng phụ thuộc mạnh vào **giả định đầu vào** và chất lượng dữ liệu, và không thể dự báo chính xác hành vi con người. Như nhà thống kê **George Box** từng nói: *"Mọi mô hình đều sai, nhưng một số mô hình hữu ích."*

## Tài liệu tham khảo

- Kermack, W. O., & McKendrick, A. G. (1927). A contribution to the mathematical theory of epidemics. *Proceedings of the Royal Society of London. Series A*, 115(772), 700–721.
- Anderson, R. M., & May, R. M. (1991). *Infectious Diseases of Humans: Dynamics and Control*. Oxford University Press.
- Lloyd-Smith, J. O., Schreiber, S. J., Kopp, P. E., & Getz, W. M. (2005). Superspreading and the effect of individual variation on disease emergence. *Nature*, 438, 355–359.
- Ferguson, N. M., et al. (2020). *Report 9: Impact of non-pharmaceutical interventions (NPIs) to reduce COVID-19 mortality and healthcare demand*. Imperial College London.
- Guerra, F. M., et al. (2017). The basic reproduction number (R₀) of measles: A systematic review. *The Lancet Infectious Diseases*, 17(12), e420–e428.
- Mossong, J., et al. (2008). Social contacts and mixing patterns relevant to the spread of infectious diseases. *PLOS Medicine*, 5(3), e74.
- Bernoulli, D. (1766). Essai d'une nouvelle analyse de la mortalité causée par la petite vérole. *Mémoires de l'Académie Royale des Sciences* (trình bày năm 1760).
