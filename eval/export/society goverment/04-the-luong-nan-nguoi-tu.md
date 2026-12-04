---
title: Thế lưỡng nan người tù và sự tiến hóa của hợp tác
topic: Society & Government
tags: [lý thuyết trò chơi, prisoner's dilemma, Nash, Axelrod, tit-for-tat, hợp tác]
---

# Thế lưỡng nan người tù và sự tiến hóa của hợp tác

## 1. Nguồn gốc

Năm **1950**, hai nhà toán học **Merrill Flood** và **Melvin Dresher** tại **RAND Corporation** — một viện nghiên cứu chiến lược của Mỹ thời Chiến tranh Lạnh — thiết kế một trò chơi thí nghiệm cho thấy những người chơi lý trí có thể đi đến kết quả **tệ hơn** cho cả hai so với khi hợp tác. Cùng năm, nhà toán học **Albert W. Tucker** (Đại học Princeton) khi trình bày trò chơi này cho một nhóm nhà tâm lý học tại Đại học Stanford đã đóng khung nó bằng câu chuyện về **hai tù nhân**, và đặt tên là **"Thế lưỡng nan người tù" (Prisoner's Dilemma)**.

## 2. Câu chuyện

Hai nghi phạm, A và B, bị bắt vì cùng phạm tội. Cảnh sát giam họ ở **hai phòng riêng**, không thể liên lạc. Cảnh sát không đủ bằng chứng cho tội nặng, nên đưa ra cho mỗi người một đề nghị:

- Nếu **cả hai im lặng** (hợp tác với nhau): mỗi người chỉ bị **1 năm** tù vì tội nhẹ.
- Nếu **một người khai** (phản bội) và người kia im lặng: người khai được **thả tự do**, người im lặng bị **10 năm** tù.
- Nếu **cả hai cùng khai**: mỗi người bị **5 năm** tù.

### Ma trận kết quả (số năm tù, càng ít càng tốt)

| | B im lặng | B khai |
|---|---|---|
| **A im lặng** | (1, 1) | (10, 0) |
| **A khai** | (0, 10) | (5, 5) |

## 3. Phân tích: Chiến lược trội

Xét từ góc độ của A:

- Nếu B **im lặng**: A im lặng → 1 năm; A khai → 0 năm. **Khai tốt hơn**.
- Nếu B **khai**: A im lặng → 10 năm; A khai → 5 năm. **Khai tốt hơn**.

Dù B làm gì, A khai luôn tốt hơn. **Khai** là **chiến lược trội (dominant strategy)** của A. Tương tự với B. Kết quả: **cả hai đều khai**, mỗi người ngồi tù **5 năm** — trong khi nếu cả hai cùng im lặng, mỗi người chỉ ngồi **1 năm**.

Đây là nghịch lý cốt lõi: **lý trí cá nhân dẫn đến kết quả phi lý trí cho tập thể.**

## 4. Dạng tổng quát

Trong ngôn ngữ lý thuyết trò chơi, gọi hai hành động là **Hợp tác (C – Cooperate)** và **Phản bội (D – Defect)**. Ma trận phần thưởng (càng cao càng tốt) cho người chơi hàng:

| | C | D |
|---|---|---|
| **C** | $R$ (Reward – phần thưởng hợp tác) | $S$ (Sucker – kẻ khờ) |
| **D** | $T$ (Temptation – cám dỗ) | $P$ (Punishment – hình phạt) |

Trò chơi là thế lưỡng nan người tù khi:

$$
T > R > P > S
$$

Với trò chơi **lặp lại**, người ta thường thêm điều kiện:

$$
2R > T + S
$$

để đảm bảo việc **luân phiên** hợp tác – phản bội không tốt hơn hợp tác liên tục.

Ví dụ giá trị chuẩn được Axelrod sử dụng: $T = 5$, $R = 3$, $P = 1$, $S = 0$.

## 5. Cân bằng Nash

Năm **1950**, **John Forbes Nash Jr.** — khi đó là nghiên cứu sinh 21 tuổi tại Princeton — công bố khái niệm **cân bằng Nash (Nash equilibrium)** trên *Proceedings of the National Academy of Sciences* (bài báo chỉ dài khoảng một trang): một tập hợp chiến lược mà **không người chơi nào có thể cải thiện kết quả bằng cách đơn phương thay đổi** chiến lược của mình.

Chính thức, cặp chiến lược $(s_A^*, s_B^*)$ là cân bằng Nash nếu:

$$
u_A(s_A^*, s_B^*) \geq u_A(s_A, s_B^*) \quad \forall s_A, \qquad u_B(s_A^*, s_B^*) \geq u_B(s_A^*, s_B) \quad \forall s_B
$$

Nash chứng minh (dùng **định lý điểm bất động** Kakutani, và sau đó Brouwer) rằng mọi trò chơi hữu hạn đều có ít nhất một cân bằng Nash (có thể ở dạng **chiến lược hỗn hợp**). Ông nhận **Giải Nobel Kinh tế năm 1994** (cùng **John Harsanyi** và **Reinhard Selten**). Cuộc đời ông, bao gồm cuộc đấu tranh với bệnh tâm thần phân liệt, được kể lại trong cuốn sách và bộ phim *A Beautiful Mind* (2001).

Trong thế lưỡng nan người tù, **(D, D)** là cân bằng Nash **duy nhất**. Tuy nhiên, nó **không tối ưu Pareto**: cả hai người có thể **cùng tốt hơn** ở (C, C). Đây là ví dụ kinh điển cho thấy **cân bằng không nhất thiết là tối ưu xã hội**.

## 6. Ứng dụng: thế lưỡng nan ở khắp nơi

Cấu trúc của thế lưỡng nan người tù xuất hiện trong rất nhiều tình huống thực tế:

- **Chạy đua vũ trang**: Hai quốc gia đều có lợi nếu cùng giảm vũ khí, nhưng mỗi bên đều có động cơ tiếp tục vũ trang để không bị đối phương vượt qua. Đây chính là bối cảnh **Chiến tranh Lạnh** mà RAND đang nghiên cứu.
- **Cartel và độc quyền nhóm**: Các thành viên **OPEC** đều có lợi nếu cùng giảm sản lượng dầu để đẩy giá lên, nhưng mỗi thành viên đều có động cơ **bán vượt hạn ngạch**.
- **Biến đổi khí hậu**: Mỗi quốc gia có lợi nếu **các nước khác** giảm phát thải trong khi mình tiếp tục phát triển — vấn đề **"kẻ đi xe miễn phí" (free-rider)**.
- **Bi kịch của cái chung** (Garrett Hardin, 1968): khai thác quá mức tài nguyên chung như nghề cá.
- **Quảng cáo**: Hai công ty cạnh tranh đều chi rất nhiều cho quảng cáo chỉ để giữ thị phần — nếu cùng giảm, cả hai đều có lợi nhuận cao hơn. Một ví dụ thường được nhắc đến: khi Mỹ **cấm quảng cáo thuốc lá trên truyền hình** từ năm 1971, lợi nhuận của các công ty thuốc lá được cho là **không giảm**, thậm chí có thể tăng.
- **Doping trong thể thao**, **chạy đua điểm số** trong giáo dục...

## 7. Thế lưỡng nan lặp lại và giải đấu Axelrod

### 7.1. Bóng của tương lai

Nếu trò chơi chỉ diễn ra **một lần**, phản bội là chiến lược hợp lý. Nhưng nếu hai người chơi **tương tác nhiều lần** và không biết khi nào sẽ kết thúc, tình hình thay đổi: hành động hôm nay ảnh hưởng đến phản ứng của đối phương ngày mai. Nhà khoa học chính trị **Robert Axelrod** gọi đây là **"bóng của tương lai" (the shadow of the future)**.

Gọi $w$ là xác suất trò chơi tiếp tục thêm một vòng (hoặc hệ số chiết khấu). Tổng phần thưởng kỳ vọng nếu hợp tác mãi mãi là:

$$
V = R + wR + w^2R + \cdots = \frac{R}{1-w}
$$

Khi $w$ đủ lớn, lợi ích dài hạn của hợp tác có thể vượt quá lợi ích ngắn hạn của phản bội.

### 7.2. Giải đấu máy tính (1980)

Năm **1980**, **Robert Axelrod** (Đại học Michigan) tổ chức một **giải đấu máy tính**: mời các nhà lý thuyết trò chơi, nhà kinh tế, nhà toán học, nhà tâm lý học gửi các **chương trình máy tính** (chiến lược) để thi đấu thế lưỡng nan người tù lặp lại với nhau, mỗi cặp **200 vòng**.

Vòng đầu nhận được **14** chiến lược (cộng một chiến lược ngẫu nhiên). Người chiến thắng là chiến lược **đơn giản nhất**: **"Ăn miếng trả miếng" (Tit-for-Tat)**, do nhà tâm lý học – triết gia **Anatol Rapoport** (Đại học Toronto) gửi, chỉ gồm **4 dòng** mã lệnh trong ngôn ngữ FORTRAN:

1. **Vòng đầu: hợp tác.**
2. **Sau đó: làm đúng như những gì đối phương đã làm ở vòng trước.**

Axelrod tổ chức **vòng thứ hai** với **62** chiến lược từ 6 quốc gia — những người tham gia đã biết kết quả vòng đầu và cố gắng đánh bại Tit-for-Tat. Kết quả: **Tit-for-Tat lại thắng**.

### 7.3. Bốn phẩm chất của chiến lược thành công

Trong cuốn ***The Evolution of Cooperation*** (1984), Axelrod phân tích các đặc điểm của các chiến lược thành công:

1. **Tử tế (Nice)**: không bao giờ là người **phản bội trước**. Trong giải đấu, các chiến lược "tử tế" chiếm phần lớn các thứ hạng cao.
2. **Biết trả đũa (Retaliatory / Provocable)**: phản ứng ngay khi bị phản bội — để không bị lợi dụng.
3. **Biết tha thứ (Forgiving)**: quay lại hợp tác ngay khi đối phương hợp tác — tránh vòng xoáy trả thù kéo dài.
4. **Rõ ràng (Clear)**: dễ hiểu, để đối phương nhận ra rằng hợp tác là lựa chọn tốt nhất.

Điều thú vị: Tit-for-Tat **không bao giờ thắng** trong từng cặp đấu cụ thể (nhiều nhất là hòa), nhưng đạt **tổng điểm cao nhất** vì nó tạo ra nhiều mối quan hệ hợp tác cùng có lợi.

### 7.4. Hợp tác trong chiến hào

Axelrod minh họa bằng một ví dụ lịch sử từ **Thế chiến I**: trên Mặt trận phía Tây, binh lính Anh và Đức ở các chiến hào đối diện nhau trong thời gian dài đôi khi phát triển hệ thống **"sống và để người khác sống" (live and let live)**: không bắn vào giờ ăn, bắn chệch mục tiêu một cách có chủ đích — một hình thức hợp tác **không cần giao tiếp trực tiếp**, dựa trên tương tác lặp lại (dựa theo nghiên cứu của nhà sử học **Tony Ashworth**, 1980). Bộ chỉ huy hai bên phải luân chuyển đơn vị và tổ chức các cuộc đột kích để phá vỡ sự hợp tác ngầm này.

## 8. Mở rộng và giới hạn của Tit-for-Tat

- **Nhiễu (noise)**: Khi có **sai sót** (ví dụ: hiểu lầm một hành động hợp tác là phản bội), hai người chơi Tit-for-Tat có thể rơi vào **vòng xoáy trả đũa** vô tận. Các chiến lược **"Tit-for-Tat hào phóng" (Generous Tit-for-Tat)** — thỉnh thoảng tha thứ ngẫu nhiên — hoặc **"Win-Stay, Lose-Shift"** (Pavlov) của **Martin Nowak và Karl Sigmund** (1993, *Nature*) hoạt động tốt hơn trong môi trường có nhiễu.
- **Năm cơ chế tiến hóa của hợp tác**: Năm **2006**, **Martin Nowak** (Đại học Harvard) tổng hợp trên *Science* năm cơ chế giúp hợp tác tiến hóa: **chọn lọc họ hàng** (kin selection — Hamilton, 1964), **tương hỗ trực tiếp** (direct reciprocity — như Tit-for-Tat), **tương hỗ gián tiếp** (indirect reciprocity — dựa trên **danh tiếng**), **tương hỗ mạng lưới** (network reciprocity), và **chọn lọc nhóm** (group selection).

## 9. Bằng chứng thực nghiệm với con người

Trong các thí nghiệm, con người **hợp tác nhiều hơn** so với dự đoán của lý thuyết trò chơi cổ điển, ngay cả trong trò chơi một lần. Phân tích tổng hợp của **Sally (1995)** trên 130 thí nghiệm cho thấy tỷ lệ hợp tác trung bình khoảng **47%**. Việc **giao tiếp** trước khi chơi làm tăng đáng kể tỷ lệ hợp tác. Nghiên cứu nổi tiếng của **Liberman, Samuels và Ross (2004)** cho thấy chỉ cần đổi **tên** trò chơi — "Trò chơi Cộng đồng" so với "Trò chơi Phố Wall" — cũng làm thay đổi tỷ lệ hợp tác đáng kể (khoảng 2/3 so với 1/3 ở vòng đầu).

## 10. Kết luận

Thế lưỡng nan người tù minh họa căng thẳng cơ bản giữa **lợi ích cá nhân** và **lợi ích tập thể**. Nó giải thích tại sao xã hội cần **thể chế** — luật pháp, hợp đồng, chuẩn mực, danh tiếng — để thúc đẩy hợp tác. Đồng thời, nghiên cứu của Axelrod mang lại một thông điệp lạc quan: trong các mối quan hệ lâu dài, những chiến lược **tử tế, công bằng và biết tha thứ** có thể chiến thắng.

## Tài liệu tham khảo

- Axelrod, R. (1984). *The Evolution of Cooperation*. Basic Books.
- Axelrod, R., & Hamilton, W. D. (1981). The evolution of cooperation. *Science*, 211(4489), 1390–1396.
- Nash, J. F. (1950). Equilibrium points in n-person games. *Proceedings of the National Academy of Sciences*, 36(1), 48–49.
- Nowak, M. A. (2006). Five rules for the evolution of cooperation. *Science*, 314(5805), 1560–1563.
- Nowak, M., & Sigmund, K. (1993). A strategy of win-stay, lose-shift that outperforms tit-for-tat in the Prisoner's Dilemma game. *Nature*, 364, 56–58.
- Poundstone, W. (1992). *Prisoner's Dilemma: John von Neumann, Game Theory, and the Puzzle of the Bomb*. Doubleday.
- Sally, D. (1995). Conversation and cooperation in social dilemmas: A meta-analysis of experiments from 1958 to 1992. *Rationality and Society*, 7(1), 58–92.
- Liberman, V., Samuels, S. M., & Ross, L. (2004). The name of the game: Predictive power of reputations versus situational labels in determining Prisoner's Dilemma game moves. *Personality and Social Psychology Bulletin*, 30(9), 1175–1185.
