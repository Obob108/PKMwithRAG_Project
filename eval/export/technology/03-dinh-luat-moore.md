---
title: Định luật Moore và tương lai của chip bán dẫn
topic: Technology
tags: [Moore's law, transistor, Dennard scaling, bán dẫn, TSMC, EUV]
---

# Định luật Moore và tương lai của chip bán dẫn

## 1. Từ transistor đến mạch tích hợp

Ngày **16 tháng 12 năm 1947**, **John Bardeen** và **Walter Brattain**, dưới sự chỉ đạo của **William Shockley** tại Phòng thí nghiệm Bell, chế tạo thành công **transistor tiếp điểm điểm (point-contact transistor)** đầu tiên. Ba người cùng nhận **Giải Nobel Vật lý năm 1956**. Transistor thay thế đèn chân không cồng kềnh, tốn điện và dễ hỏng.

Năm **1958**, **Jack Kilby** tại Texas Instruments tạo ra **mạch tích hợp (IC)** đầu tiên trên germanium (Kilby nhận Nobel Vật lý năm 2000). Gần như cùng lúc, năm **1959**, **Robert Noyce** tại Fairchild Semiconductor phát triển IC trên silicon dùng **quy trình phẳng (planar process)** của **Jean Hoerni** — thiết kế dễ sản xuất hàng loạt hơn.

## 2. Bài báo năm 1965 của Gordon Moore

**Gordon Moore**, khi đó là Giám đốc Nghiên cứu và Phát triển của Fairchild Semiconductor (sau này đồng sáng lập **Intel** cùng Robert Noyce năm 1968), được tạp chí *Electronics* mời viết dự đoán về ngành bán dẫn trong 10 năm tới. Bài báo "Cramming more components onto integrated circuits" (Nhồi nhét nhiều linh kiện hơn vào mạch tích hợp) xuất bản ngày **19 tháng 4 năm 1965**.

Dựa trên chỉ **vài điểm dữ liệu** (từ 1959 đến 1965), Moore quan sát rằng số linh kiện trên một chip ở mức **chi phí tối thiểu cho mỗi linh kiện** đã **tăng gấp đôi mỗi năm**, và dự đoán xu hướng này sẽ tiếp tục ít nhất 10 năm — đến năm 1975, một chip có thể chứa **65.000 linh kiện**.

Năm **1975**, tại Hội nghị IEEE International Electron Devices Meeting, Moore **điều chỉnh** dự đoán: số transistor sẽ tăng gấp đôi khoảng **mỗi hai năm**. Con số **"18 tháng"** thường được trích dẫn thực ra do **David House**, một giám đốc của Intel, đưa ra khi tính thêm cả việc transistor chạy nhanh hơn (tức **hiệu năng** tăng gấp đôi mỗi 18 tháng).

Về mặt toán học, định luật Moore mô tả **tăng trưởng hàm mũ**:

$$
N(t) = N_0 \cdot 2^{(t - t_0)/T}
$$

với $T \approx 2$ năm. Trong 50 năm, điều này tương ứng với hệ số tăng $2^{25} \approx 3{,}4 \times 10^7$ — hơn 30 triệu lần.

Thuật ngữ **"Moore's Law"** được giáo sư **Carver Mead** (Caltech) đặt ra vào khoảng năm 1975.

## 3. Bằng chứng thực tế

| Năm | Bộ xử lý | Số transistor (xấp xỉ) |
|---|---|---|
| 1971 | Intel 4004 | 2.300 |
| 1978 | Intel 8086 | 29.000 |
| 1993 | Intel Pentium | 3,1 triệu |
| 2006 | Intel Core 2 Duo | 291 triệu |
| 2020 | Apple M1 | 16 tỷ |
| 2022 | NVIDIA H100 | 80 tỷ |
| 2024 | NVIDIA B200 (2 die) | 208 tỷ |

Từ 2.300 lên khoảng 208 tỷ là tăng khoảng $9 \times 10^7$ lần trong hơn 50 năm — gần với dự đoán của Moore. Cần lưu ý định luật Moore **không phải định luật vật lý** mà là **quan sát thực nghiệm** và, trên thực tế, trở thành một **"lời tiên tri tự ứng nghiệm"** — ngành công nghiệp dùng nó làm mục tiêu lập kế hoạch thông qua **Lộ trình Công nghệ Quốc tế cho Bán dẫn (ITRS)**.

## 4. Định luật Dennard và "bức tường công suất"

Năm **1974**, **Robert Dennard** (IBM, người phát minh ra DRAM một transistor) cùng cộng sự công bố quy tắc **thu nhỏ Dennard (Dennard scaling)**: khi kích thước transistor giảm theo hệ số $k$, nếu điện áp và dòng điện cũng giảm theo $k$, thì **mật độ công suất giữ nguyên**.

Công suất động của mạch CMOS:

$$
P = \alpha C V^2 f
$$

với $\alpha$ là hệ số hoạt động, $C$ là điện dung, $V$ là điện áp, $f$ là tần số. Khi thu nhỏ: $C \to C/k$, $V \to V/k$, $f \to kf$, nên công suất mỗi transistor giảm $k^2$ lần, trong khi diện tích mỗi transistor cũng giảm $k^2$ lần → mật độ công suất không đổi.

Nhờ Dennard scaling, chip vừa có nhiều transistor hơn, vừa **chạy nhanh hơn** mà không nóng hơn. Tuy nhiên, khoảng **năm 2005–2006**, quy luật này **sụp đổ**: điện áp không thể giảm tiếp do **dòng rò** (leakage current) tăng mạnh khi transistor quá nhỏ (dòng rò dưới ngưỡng tăng theo hàm mũ khi điện áp ngưỡng giảm). Kết quả là **"bức tường công suất" (power wall)**: tần số CPU dừng lại ở khoảng **3–4 GHz**. Ngành công nghiệp chuyển sang thiết kế **đa lõi (multi-core)** — Intel từ bỏ dòng Pentium 4 tần số cao (dự án Tejas, 2004) để chuyển sang Core 2.

Hệ quả cho lập trình viên: "bữa trưa miễn phí đã hết" (*The Free Lunch Is Over*, Herb Sutter, 2005) — phần mềm không còn tự động chạy nhanh hơn trên chip mới, mà cần được viết để **song song hóa**. **Định luật Amdahl** (1967) giới hạn mức tăng tốc khi một phần $s$ của chương trình phải chạy tuần tự:

$$
S(n) = \frac{1}{s + \frac{1-s}{n}} \xrightarrow{n\to\infty} \frac{1}{s}
$$

Ví dụ: nếu 10% chương trình là tuần tự, dù có vô số lõi, tốc độ tối đa chỉ tăng 10 lần.

## 5. Các đột phá để duy trì định luật Moore

- **Quang khắc**: Kích thước nhỏ nhất có thể in được tỷ lệ với bước sóng ánh sáng theo công thức Rayleigh:

$$
CD = k_1 \frac{\lambda}{NA}
$$

với $CD$ là kích thước tới hạn, $NA$ là khẩu độ số, $k_1$ là hệ số quy trình. Ngành chuyển từ ánh sáng 193 nm (laser ArF, kết hợp **quang khắc ngâm nước** và **đa mẫu**) sang **cực tím xa (EUV)** với bước sóng **13,5 nm**. Công ty **ASML** (Hà Lan) là nhà sản xuất **duy nhất** máy quang khắc EUV thương mại, mỗi máy có giá trên 150 triệu USD; thế hệ **High-NA EUV** (NA = 0,55) có giá khoảng 350–400 triệu USD.
- **Kiến trúc transistor mới**: từ transistor phẳng sang **FinFET** (Intel thương mại hóa năm 2011 ở tiến trình 22 nm; ý tưởng do Chenming Hu và cộng sự tại UC Berkeley phát triển cuối những năm 1990), và tiếp theo là **GAAFET** (Gate-All-Around, Samsung đưa vào sản xuất ở 3 nm năm 2022).
- **Chiplet và đóng gói 3D**: ghép nhiều chip nhỏ trên một đế (AMD Ryzen, Apple M1 Ultra), xếp chồng bộ nhớ (HBM).

**Lưu ý về tên gọi tiến trình**: các tên như "5 nm", "3 nm" ngày nay **không còn tương ứng** với bất kỳ kích thước vật lý cụ thể nào của transistor; chúng chủ yếu là **tên thương mại**. Ví dụ, chiều dài cổng thực tế của tiến trình "3 nm" lớn hơn nhiều so với 3 nm.

## 6. Định luật Moore đã chết?

Từ khoảng giữa thập niên 2010, tốc độ thu nhỏ **chậm lại** và **chi phí** tăng vọt. **Định luật Rock** (Arthur Rock) quan sát rằng chi phí xây dựng một nhà máy chip tăng gấp đôi mỗi 4 năm — một nhà máy tiên tiến ngày nay có thể tốn trên **20 tỷ USD**. Năm 2016, **ITRS** ngừng hoạt động. CEO NVIDIA **Jensen Huang** tuyên bố "Định luật Moore đã chết" (2022), trong khi Intel khẳng định nó vẫn tiếp tục.

Bất kể quan điểm nào, động lực tăng hiệu năng hiện nay đến nhiều hơn từ **kiến trúc chuyên dụng** (GPU, TPU, NPU cho AI), **đồng thiết kế phần cứng – phần mềm**, và **đóng gói tiên tiến** — điều mà **John Hennessy và David Patterson** (Turing Award 2017) gọi là **"Kỷ nguyên vàng mới của kiến trúc máy tính"** (2019).

## Tài liệu tham khảo

- Moore, G. E. (1965). Cramming more components onto integrated circuits. *Electronics*, 38(8), 114–117.
- Moore, G. E. (1975). Progress in digital integrated electronics. *IEEE International Electron Devices Meeting*, 11–13.
- Dennard, R. H., et al. (1974). Design of ion-implanted MOSFET's with very small physical dimensions. *IEEE Journal of Solid-State Circuits*, 9(5), 256–268.
- Amdahl, G. M. (1967). Validity of the single processor approach to achieving large scale computing capabilities. *AFIPS Conference Proceedings*, 30, 483–485.
- Hennessy, J. L., & Patterson, D. A. (2019). A new golden age for computer architecture. *Communications of the ACM*, 62(2), 48–60.
- Sutter, H. (2005). The free lunch is over: A fundamental turn toward concurrency in software. *Dr. Dobb's Journal*, 30(3).
- Miller, C. (2022). *Chip War: The Fight for the World's Most Critical Technology*. Scribner.
