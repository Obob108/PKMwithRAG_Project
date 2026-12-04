---
title: Định lý bất khả Arrow và nghịch lý bỏ phiếu
topic: Society & Government
tags: [Arrow, lựa chọn xã hội, nghịch lý Condorcet, bỏ phiếu, Borda, Gibbard-Satterthwaite]
---

# Định lý bất khả Arrow và nghịch lý bỏ phiếu

## 1. Bài toán tổng hợp ý kiến

Dân chủ đòi hỏi biến **ý kiến của nhiều cá nhân** thành **một quyết định tập thể**. Nghe có vẻ đơn giản: cứ bỏ phiếu và chọn phương án được nhiều người ủng hộ nhất. Nhưng toán học cho thấy mọi chuyện phức tạp hơn nhiều.

**Lý thuyết lựa chọn xã hội (social choice theory)** là lĩnh vực nghiên cứu bằng toán học các phương pháp tổng hợp sở thích cá nhân thành quyết định tập thể.

## 2. Nghịch lý Condorcet (1785)

Năm **1785**, nhà toán học và triết gia Pháp **Marie Jean Antoine Nicolas de Caritat, Hầu tước de Condorcet** xuất bản *Essai sur l'application de l'analyse à la probabilité des décisions rendues à la pluralité des voix* (Tiểu luận về việc ứng dụng giải tích vào xác suất của các quyết định đa số). Ông phát hiện một hiện tượng đáng kinh ngạc.

Giả sử có **3 cử tri** và **3 ứng viên** A, B, C. Thứ tự ưu tiên của mỗi người:

| Cử tri | Lựa chọn 1 | Lựa chọn 2 | Lựa chọn 3 |
|---|---|---|---|
| Cử tri 1 | A | B | C |
| Cử tri 2 | B | C | A |
| Cử tri 3 | C | A | B |

Bây giờ so sánh **từng cặp** theo đa số:

- **A vs B**: Cử tri 1 và 3 thích A hơn B → **A thắng** (2–1).
- **B vs C**: Cử tri 1 và 2 thích B hơn C → **B thắng** (2–1).
- **C vs A**: Cử tri 2 và 3 thích C hơn A → **C thắng** (2–1).

Kết quả: $A \succ B$, $B \succ C$, nhưng $C \succ A$. Thứ tự ưu tiên **tập thể** tạo thành một **vòng tròn** — nó **không bắc cầu (intransitive)**! Mặc dù **mỗi cá nhân** đều có thứ tự ưu tiên hoàn toàn hợp lý (bắc cầu), "ý chí của đa số" lại **không nhất quán**.

Hệ quả thực tế: ai kiểm soát **thứ tự biểu quyết** (agenda) có thể quyết định kết quả. Ví dụ: nếu bỏ phiếu A vs B trước, người thắng (A) gặp C → C thắng. Nếu bỏ phiếu B vs C trước, người thắng (B) gặp A → A thắng.

Condorcet đề xuất tiêu chí: một ứng viên **thắng mọi ứng viên khác trong so sánh từng cặp** nên được chọn — gọi là **người thắng Condorcet (Condorcet winner)**. Nhưng như ví dụ trên, người thắng Condorcet **không phải lúc nào cũng tồn tại**.

### Phương pháp Borda

Cùng thời đó, nhà toán học **Jean-Charles de Borda** (1781) đề xuất **phương pháp đếm Borda**: với $n$ ứng viên, lựa chọn thứ nhất được $n-1$ điểm, thứ hai được $n-2$ điểm, ..., cuối cùng được 0 điểm. Ứng viên có tổng điểm cao nhất thắng:

$$
B(x) = \sum_{i=1}^{N} \big(n - r_i(x)\big)
$$

với $r_i(x)$ là thứ hạng của ứng viên $x$ trong bảng xếp hạng của cử tri $i$.

Condorcet phê phán phương pháp Borda vì nó có thể **không chọn người thắng Condorcet** ngay cả khi người đó tồn tại. Borda nổi tiếng trả lời rằng phương pháp của ông chỉ dành cho **người trung thực** — vì nó dễ bị thao túng bằng cách bỏ phiếu chiến thuật (đẩy đối thủ mạnh nhất xuống cuối danh sách).

## 3. Định lý bất khả Arrow (1951)

### 3.1. Kenneth Arrow

**Kenneth J. Arrow** (1921–2017), trong luận án tiến sĩ tại **Đại học Columbia**, xuất bản thành cuốn ***Social Choice and Individual Values*** năm **1951**, chứng minh một định lý đã thay đổi cách nhìn về dân chủ. Arrow nhận **Giải Nobel Kinh tế năm 1972** (cùng John Hicks) — lúc 51 tuổi, ông là người trẻ nhất từng nhận giải này vào thời điểm đó.

### 3.2. Phát biểu

Arrow hỏi: có tồn tại một **quy tắc tổng hợp (hàm phúc lợi xã hội — social welfare function)** nào biến bất kỳ tập hợp các bảng xếp hạng cá nhân thành một bảng xếp hạng xã hội, đồng thời thỏa mãn một số tiêu chí **"công bằng" tối thiểu** và **hợp lý** không?

Gọi $N = \{1, 2, \ldots, n\}$ là tập cử tri, $A$ là tập các phương án với $|A| \geq 3$. Mỗi cử tri $i$ có một thứ tự ưu tiên $\succeq_i$ trên $A$. Hàm phúc lợi xã hội $F$ ánh xạ mỗi **hồ sơ** ưu tiên $(\succeq_1, \ldots, \succeq_n)$ thành một thứ tự xã hội $\succeq$.

Các tiêu chí (phiên bản phổ biến):

1. **Miền không hạn chế (Unrestricted Domain – U)**: $F$ phải hoạt động với **mọi** tổ hợp bảng xếp hạng cá nhân có thể có.
2. **Tính bắc cầu / Lý trí tập thể**: kết quả xã hội phải là một **thứ tự đầy đủ và bắc cầu** (nếu $x \succeq y$ và $y \succeq z$ thì $x \succeq z$).
3. **Nguyên tắc Pareto yếu (Weak Pareto – P)**: nếu **mọi** cử tri thích $x$ hơn $y$, thì xã hội cũng phải xếp $x$ trên $y$:
$$
\forall i: x \succ_i y \;\Longrightarrow\; x \succ y
$$
4. **Độc lập với các phương án không liên quan (Independence of Irrelevant Alternatives – IIA)**: thứ tự xã hội giữa $x$ và $y$ **chỉ** phụ thuộc vào thứ tự của các cá nhân giữa $x$ và $y$ — không phụ thuộc vào cách họ xếp phương án thứ ba $z$.
5. **Không độc tài (Non-dictatorship – D)**: **không tồn tại** cử tri $d$ nào sao cho ưu tiên của xã hội **luôn luôn** trùng với ưu tiên của $d$, bất kể người khác nghĩ gì.

**Định lý Arrow**: Khi có **ít nhất 3 phương án** và ít nhất 2 cử tri, **không tồn tại** hàm phúc lợi xã hội nào thỏa mãn đồng thời cả 5 điều kiện trên.

Một cách phát biểu tương đương: **bất kỳ** quy tắc nào thỏa mãn U, tính bắc cầu, Pareto và IIA **bắt buộc phải là chế độ độc tài**.

### 3.3. Ý tưởng chứng minh

Một hướng chứng minh phổ biến (như của **John Geanakoplos**, 2005, chứng minh ngắn gọn trong ba trang) dựa trên khái niệm **"nhóm quyết định" (decisive set)** — nhóm cử tri mà khi họ đồng thuận thích $x$ hơn $y$ thì xã hội cũng vậy. Theo Pareto, toàn bộ tập cử tri là nhóm quyết định. Dùng IIA và tính bắc cầu, người ta chứng minh rằng nếu một nhóm là quyết định, thì có thể **thu nhỏ** nhóm đó dần dần mà nó vẫn quyết định — cho đến khi chỉ còn **một người**: kẻ độc tài.

## 4. Ví dụ vi phạm IIA

Xét một cuộc bầu cử dùng **đa số tương đối (plurality — ai nhiều phiếu nhất thắng)**, phổ biến ở Mỹ, Anh, Canada:

- 40% cử tri: A > B > C
- 35% cử tri: B > A > C
- 25% cử tri: C > B > A

Kết quả: **A thắng** (40%). Nhưng nếu ứng viên **C rút lui**, 25% phiếu của C chuyển sang B → **B thắng** (60%). Sự có mặt hay vắng mặt của C — một phương án "không liên quan" (C không thắng trong cả hai trường hợp) — đã **thay đổi** thứ tự giữa A và B. Đây là hiện tượng **"ứng viên phá đám" (spoiler effect)**.

Ví dụ lịch sử thường được nhắc đến: cuộc bầu cử Tổng thống Mỹ năm **2000**, ứng viên đảng Xanh **Ralph Nader** nhận khoảng 97.000 phiếu ở bang **Florida**, nơi **George W. Bush** thắng **Al Gore** chỉ với **537 phiếu**. Nhiều nhà phân tích cho rằng nếu Nader không tham gia, phần lớn cử tri của ông có thể đã bầu cho Gore (dù đây là giả định gây tranh luận).

## 5. Các định lý liên quan

### 5.1. Định lý Gibbard–Satterthwaite

**Allan Gibbard** (1973) và **Mark Satterthwaite** (1975) độc lập chứng minh: với **ít nhất 3 phương án**, mọi quy tắc bầu cử **chọn ra một người thắng** (không chỉ xếp hạng), không độc tài, và mọi phương án đều có thể thắng, thì **dễ bị thao túng** — tức là luôn tồn tại tình huống mà một cử tri được lợi khi **bỏ phiếu không trung thực** (bỏ phiếu chiến thuật).

### 5.2. Định lý cử tri trung vị

Một lối thoát được tìm ra bởi **Duncan Black** (1948): nếu ưu tiên của cử tri có **dạng "đỉnh đơn" (single-peaked)** — ví dụ, khi các phương án có thể xếp trên một trục **tả – hữu**, và mỗi cử tri có một điểm lý tưởng, càng xa điểm đó càng kém ưa thích — thì **không có vòng tròn Condorcet**, và phương án được **cử tri trung vị (median voter)** ưa thích nhất sẽ là người thắng Condorcet. Đây là cơ sở cho **định lý cử tri trung vị**, được **Anthony Downs** (1957) áp dụng để giải thích vì sao các đảng chính trị trong hệ thống hai đảng thường có xu hướng **hội tụ về trung tâm**.

### 5.3. Định lý Sen về tự do

Nhà kinh tế học **Amartya Sen** (Nobel Kinh tế 1998) chứng minh năm 1970 **"nghịch lý của người Paretian theo chủ nghĩa tự do"**: không có quy tắc tổng hợp nào có thể đồng thời thỏa mãn miền không hạn chế, nguyên tắc Pareto, và một điều kiện tự do tối thiểu (mỗi người có quyền quyết định ít nhất một vấn đề cá nhân của mình).

## 6. Ý nghĩa và cách hiểu đúng

### 6.1. Không có hệ thống bầu cử hoàn hảo

Định lý Arrow **không** có nghĩa là "dân chủ là bất khả thi" hay "mọi hệ thống bầu cử đều tồi tệ như nhau". Nó có nghĩa là **mọi hệ thống bầu cử đều phải đánh đổi** — phải hy sinh ít nhất một tiêu chí mong muốn. Câu hỏi thực tế là: **tiêu chí nào ít quan trọng nhất** trong bối cảnh cụ thể, và hệ thống nào hoạt động tốt nhất trong thực tế?

### 6.2. Các phương án thay thế

- **Bỏ phiếu xếp hạng (Ranked-choice / Instant-runoff voting)**: dùng ở Úc (Hạ viện, từ 1918), Ireland, Maine và Alaska (Mỹ). Giảm hiệu ứng phá đám nhưng vẫn vi phạm một số tiêu chí.
- **Bỏ phiếu chấp thuận (Approval voting)**: mỗi cử tri chọn **tất cả** các ứng viên mình chấp nhận được; dùng ở Fargo (North Dakota) và St. Louis (Missouri). Định lý Arrow không áp dụng trực tiếp vì cử tri không xếp hạng.
- **Bỏ phiếu theo điểm (Score/Range voting)**: cử tri chấm điểm từng ứng viên. Các phương pháp **dựa trên điểm số (cardinal)** nằm ngoài phạm vi của định lý Arrow (vốn chỉ xét các thứ tự ưu tiên **thứ tự – ordinal**).
- **Phương pháp Condorcet** (ví dụ: phương pháp Schulze), dùng trong một số tổ chức như Wikimedia, Debian.

### 6.3. Arrow và học máy

Lý thuyết lựa chọn xã hội ngày nay có ứng dụng trong **khoa học máy tính**: tổng hợp kết quả xếp hạng từ nhiều công cụ tìm kiếm (**rank aggregation**), hệ thống gợi ý, và gần đây là cách tổng hợp **sở thích của nhiều người** khi huấn luyện mô hình AI (ví dụ trong học tăng cường từ phản hồi của con người — RLHF), nơi các nhà nghiên cứu (như Conitzer và cộng sự, 2024) đã chỉ ra các vấn đề tương tự định lý Arrow.

## 7. Kết luận

Định lý bất khả Arrow là một trong những kết quả sâu sắc nhất của khoa học xã hội thế kỷ 20. Nó cho thấy rằng **"ý chí của nhân dân"** không phải là một thực thể đơn giản, rõ ràng có thể đo lường — mà phụ thuộc vào **cách chúng ta hỏi và cách chúng ta đếm**. Thiết kế thể chế dân chủ, vì vậy, không chỉ là vấn đề đạo đức và chính trị, mà còn là vấn đề **toán học**.

## Tài liệu tham khảo

- Arrow, K. J. (1951; 2nd ed. 1963). *Social Choice and Individual Values*. Yale University Press.
- Condorcet, Marquis de (1785). *Essai sur l'application de l'analyse à la probabilité des décisions rendues à la pluralité des voix*. Paris: Imprimerie Royale.
- Gibbard, A. (1973). Manipulation of voting schemes: A general result. *Econometrica*, 41(4), 587–601.
- Satterthwaite, M. A. (1975). Strategy-proofness and Arrow's conditions. *Journal of Economic Theory*, 10(2), 187–217.
- Black, D. (1948). On the rationale of group decision-making. *Journal of Political Economy*, 56(1), 23–34.
- Sen, A. (1970). The impossibility of a Paretian liberal. *Journal of Political Economy*, 78(1), 152–157.
- Geanakoplos, J. (2005). Three brief proofs of Arrow's impossibility theorem. *Economic Theory*, 26(1), 211–215.
- Downs, A. (1957). *An Economic Theory of Democracy*. Harper & Row.
