---
title: Lãi kép và giá trị thời gian của tiền
topic: Transport, Travel & Economy
tags: [lãi kép, giá trị thời gian của tiền, số e, quy tắc 72, NPV, niên kim, tài chính cá nhân]
---

# Lãi kép và giá trị thời gian của tiền

## 1. Giá trị thời gian của tiền

**Một đồng hôm nay có giá trị hơn một đồng trong tương lai.** Đây là nguyên lý nền tảng của tài chính, gọi là **giá trị thời gian của tiền (time value of money)**. Lý do:

1. **Chi phí cơ hội**: tiền hôm nay có thể được **đầu tư** để sinh lời.
2. **Lạm phát**: sức mua của tiền giảm theo thời gian.
3. **Rủi ro và bất định**: khoản tiền hứa hẹn trong tương lai có thể không được nhận.
4. **Sở thích thời gian**: con người thường thích **tiêu dùng sớm** hơn muộn.

## 2. Lãi đơn và lãi kép

### 2.1. Lãi đơn

Với **lãi đơn (simple interest)**, tiền lãi chỉ được tính trên **số vốn gốc** ban đầu:

$$
FV = PV \cdot (1 + r \cdot n)
$$

trong đó $PV$ là **giá trị hiện tại** (vốn gốc), $r$ là **lãi suất** mỗi kỳ, $n$ là **số kỳ**, $FV$ là **giá trị tương lai**.

### 2.2. Lãi kép

Với **lãi kép (compound interest)**, tiền lãi của mỗi kỳ được **cộng vào vốn** để tiếp tục **sinh lãi** ở các kỳ sau — "**lãi mẹ đẻ lãi con**":

$$
FV = PV \cdot (1 + r)^n
$$

Lãi kép tạo ra **tăng trưởng theo hàm mũ**, trong khi lãi đơn chỉ tạo ra **tăng trưởng tuyến tính**.

### Ví dụ

Gửi **100 triệu đồng** với lãi suất **8%/năm**:

| Số năm | Lãi đơn (triệu) | Lãi kép (triệu) |
|---|---|---|
| 10 | 180 | 215,9 |
| 20 | 260 | 466,1 |
| 30 | 340 | 1.006,3 |
| 40 | 420 | 2.172,5 |

Sau **30 năm**, với lãi kép, số tiền tăng lên **hơn 10 lần**; sau **40 năm**, **gần 22 lần** — trong khi lãi đơn chỉ tăng khoảng **3–4 lần**.

### 2.3. Lịch sử

Khái niệm lãi kép đã có từ rất lâu:

- Các **bảng đất sét** của người **Babylon** (khoảng 2000–1600 TCN) đã có các bài toán về lãi suất, bao gồm câu hỏi: **mất bao lâu để một khoản tiền tăng gấp đôi** với lãi suất 20%/năm.
- Nhà toán học **Leonardo xứ Pisa (Fibonacci)**, trong cuốn ***Liber Abaci*** (1202), trình bày các bài toán lãi kép.
- Năm **1613**, **Richard Witt** xuất bản ở London cuốn *Arithmeticall Questions* — được coi là cuốn sách đầu tiên chuyên về lãi kép, kèm **bảng tính sẵn**.

Một câu nói rất nổi tiếng thường được gán cho **Albert Einstein**: *"Lãi kép là kỳ quan thứ tám của thế giới. Ai hiểu nó sẽ kiếm được nó; ai không hiểu sẽ phải trả nó."* Tuy nhiên, các nhà nghiên cứu về trích dẫn (như trang **Quote Investigator**) **không tìm thấy bằng chứng** nào cho thấy Einstein từng nói câu này; nó có lẽ là một trích dẫn **gán nhầm**, xuất hiện từ khoảng những năm 1980.

## 3. Số e và lãi kép liên tục

### 3.1. Bài toán của Bernoulli

Năm **1683**, nhà toán học Thụy Sĩ **Jacob Bernoulli** nghiên cứu câu hỏi: Nếu gửi **1 đồng** với lãi suất **100%/năm**, giá trị cuối năm sẽ là bao nhiêu nếu lãi được ghép **ngày càng thường xuyên** hơn?

- Ghép lãi **1 lần/năm**: $\left(1 + 1\right)^1 = 2$
- Ghép lãi **2 lần/năm** (mỗi nửa năm 50%): $\left(1 + \frac{1}{2}\right)^2 = 2{,}25$
- Ghép lãi **12 lần/năm** (hằng tháng): $\left(1 + \frac{1}{12}\right)^{12} \approx 2{,}6130$
- Ghép lãi **365 lần/năm** (hằng ngày): $\left(1 + \frac{1}{365}\right)^{365} \approx 2{,}7146$

Khi số lần ghép lãi $m$ tiến đến **vô cùng** (**lãi kép liên tục**), giá trị **không tăng vô hạn** mà tiến đến một **giới hạn**:

$$
e = \lim_{m \to \infty} \left(1 + \frac{1}{m}\right)^m \approx 2{,}718281828\ldots
$$

Đây chính là **số e** — một trong những hằng số quan trọng nhất của toán học. Bernoulli nhận ra giới hạn này nằm giữa 2 và 3. Ký hiệu **e** được **Leonhard Euler** đưa ra (trong thư từ khoảng năm 1731, và trong cuốn *Mechanica*, 1736), và ông cũng là người tính ra giá trị của nó đến 18 chữ số thập phân.

### 3.2. Công thức tổng quát

Với lãi suất danh nghĩa năm $r$, ghép lãi $m$ lần mỗi năm, trong $t$ năm:

$$
FV = PV \cdot \left(1 + \frac{r}{m}\right)^{m t}
$$

Khi ghép lãi **liên tục** ($m \to \infty$):

$$
FV = PV \cdot e^{r t}
$$

### 3.3. Lãi suất hiệu dụng

Do ghép lãi nhiều lần trong năm, **lãi suất thực tế** nhận được (gọi là **lãi suất hiệu dụng hằng năm – EAR** hay **APY**) cao hơn **lãi suất danh nghĩa (APR)**:

$$
\text{EAR} = \left(1 + \frac{r}{m}\right)^m - 1
$$

Ví dụ: lãi suất danh nghĩa **12%/năm**, ghép lãi **hằng tháng**: $\text{EAR} = (1{,}01)^{12} - 1 \approx 12{,}68\%$. Đây là lý do khi so sánh các khoản vay hay tiết kiệm, cần xem **lãi suất hiệu dụng**.

## 4. Quy tắc 72

Một mẹo nhẩm nhanh: **thời gian để một khoản đầu tư tăng gấp đôi** (tính bằng năm) xấp xỉ bằng:

$$
T_{\text{gấp đôi}} \approx \frac{72}{r\,(\%)}
$$

Ví dụ:

- Lãi suất **6%** → khoảng $72/6 = 12$ năm.
- Lãi suất **8%** → khoảng $72/8 = 9$ năm.
- Lãi suất **12%** → khoảng $72/12 = 6$ năm.

### Tại sao là 72?

Thời gian gấp đôi chính xác là nghiệm của $(1 + r)^T = 2$:

$$
T = \frac{\ln 2}{\ln(1 + r)}
$$

Với $r$ nhỏ, $\ln(1+r) \approx r$, nên $T \approx \frac{\ln 2}{r} \approx \frac{0{,}693}{r} = \frac{69{,}3}{r\,(\%)}$.

Do đó, với **lãi kép liên tục**, **quy tắc 69,3** (hoặc **70**) chính xác hơn. Nhưng với lãi kép **hằng năm**, vì $\ln(1+r) < r$, thời gian thực tế **dài hơn** một chút, nên con số **72** cho kết quả **chính xác hơn** ở khoảng lãi suất phổ biến **6–10%**. Ngoài ra, **72** có **nhiều ước số** (1, 2, 3, 4, 6, 8, 9, 12, 18, 24, 36, 72), giúp **tính nhẩm dễ dàng**.

Quy tắc này được ghi nhận sớm nhất trong cuốn ***Summa de arithmetica*** (**1494**) của nhà toán học Ý **Luca Pacioli** — người cũng nổi tiếng là "**cha đẻ của kế toán kép**". Pacioli trình bày quy tắc mà không giải thích, gợi ý rằng nó đã được biết đến trước đó.

Quy tắc 72 cũng áp dụng cho các đại lượng tăng trưởng khác: với **lạm phát 6%/năm**, giá cả **tăng gấp đôi** (sức mua của tiền **giảm một nửa**) sau khoảng **12 năm**. Với **GDP** tăng 7%/năm, nền kinh tế gấp đôi sau khoảng **10 năm**.

## 5. Giá trị hiện tại và chiết khấu

### 5.1. Giá trị hiện tại

**Đảo ngược** công thức lãi kép, ta tính được **giá trị hiện tại (Present Value – PV)** của một khoản tiền nhận được trong tương lai:

$$
PV = \frac{FV}{(1 + r)^n}
$$

Quá trình này gọi là **chiết khấu (discounting)**, và $r$ được gọi là **tỷ lệ chiết khấu (discount rate)**.

Ví dụ: Với tỷ lệ chiết khấu 8%/năm, **1 tỷ đồng** nhận được sau **10 năm** có giá trị hiện tại:

$$
PV = \frac{1.000}{1{,}08^{10}} \approx \frac{1.000}{2{,}159} \approx 463 \text{ triệu đồng}
$$

### 5.2. Giá trị hiện tại ròng (NPV)

Trong **thẩm định dự án đầu tư**, **giá trị hiện tại ròng (Net Present Value – NPV)** là tổng giá trị hiện tại của **tất cả các dòng tiền** (vào và ra):

$$
\text{NPV} = \sum_{t=0}^{n} \frac{CF_t}{(1 + r)^t}
$$

với $CF_t$ là dòng tiền ròng ở năm $t$ ($CF_0$ thường là **âm** — vốn đầu tư ban đầu).

- **NPV > 0**: dự án tạo ra giá trị → **nên** đầu tư.
- **NPV < 0**: dự án phá hủy giá trị → **không nên** đầu tư.

**Tỷ suất hoàn vốn nội bộ (Internal Rate of Return – IRR)** là tỷ lệ chiết khấu làm cho **NPV = 0**.

### 5.3. Niên kim

**Niên kim (annuity)** là chuỗi các khoản thanh toán **bằng nhau** $C$ đều đặn qua $n$ kỳ. Đây là cơ sở để tính **khoản trả góp** khi vay mua nhà, mua xe, hay khi tiết kiệm định kỳ.

**Giá trị hiện tại của niên kim**:

$$
PV = C \cdot \frac{1 - (1 + r)^{-n}}{r}
$$

**Giá trị tương lai của niên kim** (tiết kiệm đều đặn):

$$
FV = C \cdot \frac{(1 + r)^n - 1}{r}
$$

**Ví dụ – Khoản vay mua nhà**: Vay **1 tỷ đồng**, lãi suất **9%/năm** (0,75%/tháng), trả góp đều trong **20 năm** (240 tháng). Khoản trả hằng tháng:

$$
C = PV \cdot \frac{r}{1 - (1 + r)^{-n}} = 1.000.000.000 \times \frac{0{,}0075}{1 - 1{,}0075^{-240}} \approx 9{,}0 \text{ triệu đồng/tháng}
$$

Tổng số tiền phải trả trong 20 năm: khoảng $9{,}0 \times 240 \approx 2{,}16$ tỷ đồng — tức là tiền lãi **hơn 1,1 tỷ**, **vượt quá** số tiền vay ban đầu.

(Lưu ý: ở Việt Nam, nhiều khoản vay mua nhà có lãi suất **thả nổi** sau thời gian ưu đãi ban đầu, và thường tính theo phương pháp **dư nợ giảm dần** với tiền gốc trả đều — cách tính khác với niên kim nêu trên.)

## 6. Sức mạnh của thời gian trong đầu tư

### 6.1. Bắt đầu sớm

So sánh hai người, giả sử lợi suất đầu tư **7%/năm**:

- **An** bắt đầu đầu tư **2 triệu đồng/tháng** từ năm **25 tuổi**, đầu tư **10 năm** (đến 35 tuổi) rồi **ngừng hẳn**, để tiền tiếp tục sinh lãi đến **65 tuổi**. Tổng vốn bỏ ra: **240 triệu**.
- **Bình** bắt đầu đầu tư **2 triệu đồng/tháng** từ năm **35 tuổi** và đầu tư liên tục **30 năm** đến **65 tuổi**. Tổng vốn bỏ ra: **720 triệu**.

Kết quả gần đúng ở tuổi 65 (ghép lãi hằng tháng):

- **An**: khoảng **2,8 tỷ đồng** (sau 10 năm góp được khoảng 346 triệu, rồi tăng thêm khoảng 8 lần trong 30 năm).
- **Bình**: khoảng **2,4 tỷ đồng**.

**An** chỉ bỏ ra **một phần ba** số vốn nhưng có **nhiều tiền hơn** — nhờ **thời gian** cho lãi kép phát huy tác dụng. Đây là lý do các chuyên gia tài chính thường nhấn mạnh tầm quan trọng của việc **bắt đầu tiết kiệm sớm**.

### 6.2. Mặt trái: Nợ lãi kép

Lãi kép cũng hoạt động **chống lại** người đi vay. **Thẻ tín dụng** thường có lãi suất rất cao (ở Việt Nam thường khoảng **25–40%/năm**). Nếu chỉ trả **khoản thanh toán tối thiểu**, khoản nợ có thể kéo dài nhiều năm và tổng tiền lãi có thể vượt xa khoản nợ gốc. Các khoản **"vay nóng", "tín dụng đen"** với lãi suất hàng trăm, thậm chí hàng nghìn phần trăm một năm có thể nhanh chóng trở thành **bẫy nợ** — **Bộ luật Dân sự 2015** của Việt Nam (Điều 468) giới hạn lãi suất cho vay theo thỏa thuận giữa các bên **không vượt quá 20%/năm** (trừ trường hợp luật khác có liên quan quy định khác).

## 7. Lãi kép trong tự nhiên và xã hội

Tăng trưởng theo hàm mũ — bản chất của lãi kép — xuất hiện ở khắp nơi:

- **Dân số** (mô hình Malthus, 1798).
- **Vi khuẩn sinh sôi**, **dịch bệnh** lây lan trong giai đoạn đầu (mô hình SIR).
- **Định luật Moore** trong công nghệ.
- **Học tập và kỹ năng**: cải thiện **1%** mỗi ngày trong một năm cho kết quả $1{,}01^{365} \approx 37{,}8$ lần, trong khi kém đi 1% mỗi ngày cho $0{,}99^{365} \approx 0{,}026$ — một phép so sánh được phổ biến bởi **James Clear** trong cuốn *Atomic Habits* (2018) như một **ẩn dụ** (không phải mô hình khoa học chính xác về học tập).

Truyền thuyết về **người phát minh ra cờ vua** xin vua ban thưởng: đặt **1 hạt thóc** vào ô thứ nhất, **2 hạt** vào ô thứ hai, **4 hạt** vào ô thứ ba... gấp đôi mỗi ô cho đến ô thứ 64. Tổng số hạt:

$$
\sum_{k=0}^{63} 2^k = 2^{64} - 1 \approx 1{,}8 \times 10^{19}
$$

— tương đương hàng trăm tỷ tấn thóc, gấp **hàng trăm lần** sản lượng lúa gạo toàn thế giới hiện nay mỗi năm. Câu chuyện minh họa sức mạnh khó hình dung của tăng trưởng hàm mũ — và con người thường **đánh giá thấp** nó (hiện tượng được các nhà tâm lý học gọi là **"thiên lệch tăng trưởng hàm mũ" – exponential growth bias**; Stango & Zinman, 2009).

## Tài liệu tham khảo

- Bernoulli, J. (1690). Quæstiones nonnullæ de usuris, cum solutione problematis de sorte alearum. *Acta Eruditorum*.
- Pacioli, L. (1494). *Summa de arithmetica, geometria, proportioni et proportionalità*. Venice.
- Maor, E. (1994). *e: The Story of a Number*. Princeton University Press.
- Brealey, R. A., Myers, S. C., & Allen, F. (2022). *Principles of Corporate Finance* (14th ed.). McGraw-Hill.
- Stango, V., & Zinman, J. (2009). Exponential growth bias and household finance. *Journal of Finance*, 64(6), 2807–2849.
- Quốc hội Việt Nam (2015). *Bộ luật Dân sự số 91/2015/QH13*, Điều 468.
- O'Toole, G. (2011). Compound interest is the most powerful force in the universe. *Quote Investigator*.
