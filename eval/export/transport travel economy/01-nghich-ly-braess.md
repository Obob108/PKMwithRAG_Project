---
title: Nghịch lý Braess – khi thêm đường lại làm tắc đường hơn
topic: Transport, Travel & Economy
tags: [Braess, giao thông, cân bằng Wardrop, lý thuyết trò chơi, cái giá của sự vô chính phủ]
---

# Nghịch lý Braess – khi thêm đường lại làm tắc đường hơn

## 1. Một kết quả phản trực giác

Trực giác thông thường cho rằng: nếu giao thông bị tắc nghẽn, hãy **xây thêm đường**. Thêm lựa chọn thì người lái xe chỉ có thể **tốt hơn** hoặc **không thay đổi** — không thể **tệ hơn**, đúng không?

Năm **1968**, nhà toán học người Đức **Dietrich Braess** (Đại học Ruhr Bochum) công bố bài báo "Über ein Paradoxon aus der Verkehrsplanung" (Về một nghịch lý trong quy hoạch giao thông) trên tạp chí *Unternehmensforschung*. Ông chứng minh rằng trong một số mạng lưới, **thêm một con đường mới** có thể khiến **thời gian di chuyển của tất cả mọi người tăng lên**. Hiện tượng này được gọi là **nghịch lý Braess (Braess's paradox)**.

## 2. Cân bằng Wardrop

Để hiểu nghịch lý, cần biết cách người lái xe lựa chọn đường đi. Năm **1952**, kỹ sư giao thông người Anh **John Glen Wardrop** đề xuất hai nguyên tắc:

- **Nguyên tắc thứ nhất (cân bằng người dùng – user equilibrium)**: Mỗi người lái xe **ích kỷ** chọn tuyến đường **nhanh nhất cho mình**. Ở trạng thái cân bằng, **mọi tuyến đường đang được sử dụng** giữa hai điểm có **cùng thời gian di chuyển**, và **không tuyến nào chưa được dùng** có thời gian ngắn hơn. Không ai có thể giảm thời gian di chuyển của mình bằng cách **đơn phương** đổi tuyến — đây chính là một dạng **cân bằng Nash**.
- **Nguyên tắc thứ hai (tối ưu hệ thống – system optimum)**: Tổng thời gian di chuyển của **tất cả** mọi người là **nhỏ nhất**. Điều này thường đòi hỏi một số người phải đi tuyến **chậm hơn** để giảm tắc nghẽn chung — chỉ có thể đạt được nếu có **điều phối trung tâm**.

Nghịch lý Braess xảy ra chính vì **khoảng cách** giữa hai trạng thái này.

## 3. Ví dụ kinh điển

Có **4.000** xe cần đi từ điểm **A** đến điểm **B**. Có hai tuyến đường:

- **Tuyến 1**: A → C → B
- **Tuyến 2**: A → D → B

Thời gian di chuyển trên mỗi đoạn:

| Đoạn | Thời gian (phút) | Loại đường |
|---|---|---|
| A → C | $T/100$ (với $T$ là số xe đi qua) | Đường hẹp, phụ thuộc lưu lượng |
| C → B | 45 | Đường cao tốc rộng, cố định |
| A → D | 45 | Đường cao tốc rộng, cố định |
| D → B | $T/100$ | Đường hẹp, phụ thuộc lưu lượng |

### 3.1. Trước khi có đường mới

Do tính đối xứng, ở trạng thái cân bằng, xe chia đều: **2.000** xe đi mỗi tuyến.

Thời gian mỗi tuyến:

$$
t_1 = \frac{2000}{100} + 45 = 20 + 45 = 65 \text{ phút}
$$

$$
t_2 = 45 + \frac{2000}{100} = 65 \text{ phút}
$$

Mỗi người mất **65 phút**. Không ai có lý do đổi tuyến (nếu một người đổi, tuyến kia đông hơn một chút → chậm hơn).

### 3.2. Sau khi có đường mới

Chính quyền xây một **đường tắt siêu tốc** từ **C** đến **D** với thời gian di chuyển **gần như bằng 0** (giả sử = 0).

Bây giờ có tuyến thứ 3: **A → C → D → B**.

Xét từ góc độ một người lái xe: đoạn A → C mất tối đa $4000/100 = 40$ phút, **luôn ≤ 45 phút** của A → D. Tương tự, D → B mất tối đa 40 phút, **luôn ≤ 45 phút** của C → B. Vì vậy, với **mỗi người**, tuyến **A → C → D → B** luôn **tốt hơn hoặc bằng** các tuyến khác. Chọn tuyến này là **chiến lược trội**.

Kết quả: **tất cả 4.000 xe** đều đi tuyến A → C → D → B:

$$
t_3 = \frac{4000}{100} + 0 + \frac{4000}{100} = 40 + 40 = 80 \text{ phút}
$$

**Mỗi người mất 80 phút** — chậm hơn **15 phút** so với trước khi có đường mới!

Và không ai có động cơ thay đổi: nếu một người chuyển sang tuyến A → C → B, họ mất $40 + 45 = 85$ phút — tệ hơn. Đây là **cân bằng Nash** nhưng **không tối ưu**.

Nếu **phá bỏ** con đường mới, mọi người lại quay về 65 phút. Đây là bản chất của nghịch lý: **thêm lựa chọn vào một hệ thống mà mỗi cá nhân tối ưu hóa ích kỷ có thể làm tệ đi kết quả chung**. Có thể thấy sự tương đồng với **thế lưỡng nan người tù**.

## 4. Cái giá của sự vô chính phủ

Năm **1999**, hai nhà khoa học máy tính **Elias Koutsoupias** và **Christos Papadimitriou** đề xuất khái niệm **"cái giá của sự vô chính phủ" (price of anarchy – PoA)**: tỷ lệ giữa **chi phí xã hội** ở trạng thái **cân bằng tệ nhất** (khi mỗi người hành động ích kỷ) và chi phí ở trạng thái **tối ưu xã hội**:

$$
\text{PoA} = \frac{C(\text{cân bằng Nash tệ nhất})}{C(\text{tối ưu xã hội})}
$$

Năm **2002**, **Tim Roughgarden** và **Éva Tardos** chứng minh một kết quả quan trọng trên *Journal of the ACM*: trong các mạng giao thông mà thời gian di chuyển trên mỗi đoạn là **hàm tuyến tính** của lưu lượng, cái giá của sự vô chính phủ **không bao giờ vượt quá $4/3$**:

$$
\text{PoA} \leq \frac{4}{3}
$$

Nghĩa là: trong trường hợp xấu nhất, định tuyến ích kỷ chỉ làm tổng thời gian di chuyển tăng **tối đa 33%** so với tối ưu. Trong ví dụ Braess ở trên, tối ưu xã hội (với đường mới, có điều phối) vẫn là 65 phút, còn cân bằng là 80 phút: tỷ lệ $80/65 \approx 1{,}23 < 4/3$. Roughgarden nhận **Giải thưởng Gödel** năm 2012 (cùng các tác giả khác) cho các công trình liên quan.

## 5. Bằng chứng thực tế

Dù là một mô hình toán học, nghịch lý Braess đã được ghi nhận (hoặc nghi ngờ) trong nhiều trường hợp thực tế:

- **Stuttgart, Đức (1969)**: Sau khi đầu tư nâng cấp mạng lưới đường quanh quảng trường Schlossplatz, tình trạng giao thông **không cải thiện** cho đến khi **một đoạn đường mới xây bị đóng lại** (theo mô tả của Knödel, 1969, được trích dẫn rộng rãi).
- **Seoul, Hàn Quốc (2003–2005)**: Thành phố **phá bỏ đường cao tốc trên cao Cheonggye** (một tuyến đường quan trọng với khoảng 168.000 xe mỗi ngày) để khôi phục **dòng suối Cheonggyecheon** chảy qua trung tâm. Nhiều người lo ngại sẽ gây tắc nghẽn nghiêm trọng, nhưng giao thông trong khu vực **không trở nên tệ hơn** đáng kể, một phần do người dân chuyển sang giao thông công cộng và các tuyến khác. Dự án được thực hiện dưới thời Thị trưởng **Lee Myung-bak** (sau này là Tổng thống Hàn Quốc).
- **New York, Mỹ (1990)**: Vào **Ngày Trái Đất 1990**, **đường 42** ở Manhattan bị đóng cửa. Tờ *The New York Times* đưa tin rằng giao thông trong khu vực dường như **thông thoáng hơn** thay vì tắc nghẽn hơn (Kolata, 1990).
- **Nghiên cứu mô phỏng**: **Youn, Gastner và Jeong (2008)** trên *Physical Review Letters* phân tích mạng lưới đường ở **Boston, New York và London**, và xác định những con đường mà nếu **đóng lại** có thể **giảm** thời gian di chuyển tổng thể.

**Lưu ý**: Các ví dụ thực tế thường khó chứng minh chắc chắn là do nghịch lý Braess, vì có nhiều yếu tố khác (thay đổi hành vi, chuyển sang phương tiện khác, giảm nhu cầu đi lại).

## 6. Nghịch lý Braess ngoài giao thông

Nghịch lý xuất hiện trong mọi hệ thống mà các "tác nhân" chọn đường đi một cách độc lập trong mạng lưới có tắc nghẽn:

- **Mạng điện**: Năm **2012**, **Witthaut và Timme** (*New Journal of Physics*) chỉ ra rằng thêm đường dây truyền tải trong lưới điện có thể làm **giảm** sự ổn định hoặc gây **quá tải** ở các đường dây khác.
- **Mạng máy tính và Internet**: định tuyến gói tin ích kỷ.
- **Cơ học**: Năm **1991**, **Joel Cohen và Paul Horowitz** công bố trên *Nature* một hệ **lò xo và dây** mô phỏng nghịch lý: một vật nặng treo bằng hai lò xo nối với nhau bởi một sợi dây ngắn. **Cắt** sợi dây nối ở giữa, vật nặng lại **dâng lên cao hơn** thay vì rơi xuống — vì cấu hình chuyển từ **nối tiếp** sang **song song**.
- **Mạch điện**: hiện tượng tương tự trong mạch điện có điện trở phi tuyến.
- **Sinh học**: các mạng lưới mạch máu và trao đổi chất.
- **Thể thao**: Một số phân tích về bóng rổ (Skinner, 2010) cho rằng một đội đôi khi chơi **tốt hơn** khi thiếu cầu thủ ngôi sao, vì các "đường chuyền" được phân bổ hiệu quả hơn — một ví dụ tranh cãi về "nghịch lý Braess trong bóng rổ".

## 7. Ý nghĩa cho chính sách

- **Không phải lúc nào xây thêm đường cũng là giải pháp**: Các nhà quy hoạch cần **mô phỏng** mạng lưới trước khi đầu tư.
- **Định giá tắc nghẽn (congestion pricing)**: Một cách để **"căn chỉnh"** cân bằng người dùng với tối ưu hệ thống là thu **phí** trên những đoạn đường gây tắc nghẽn, buộc người lái xe chịu **chi phí ngoại tác** mà họ gây ra cho người khác — ý tưởng của nhà kinh tế **Arthur Pigou** (*The Economics of Welfare*, 1920) và **William Vickrey** (Nobel Kinh tế 1996). Về lý thuyết, với **thuế Pigou** đặt đúng mức bằng chi phí biên mà mỗi xe gây ra cho những xe khác, cân bằng mới trùng với tối ưu xã hội. Các thành phố như **Singapore** (từ 1975, điện tử từ 1998), **London** (2003), **Stockholm** (2007) và **New York** (tháng 1/2025) đã áp dụng phí tắc nghẽn.
- **Thông tin và ứng dụng chỉ đường**: Các ứng dụng như **Google Maps**, **Waze** giúp mỗi người chọn tuyến nhanh nhất cho **mình** — có thể vô tình đẩy hệ thống về **cân bằng ích kỷ**, và đôi khi dồn xe vào các khu dân cư nhỏ.

## Tài liệu tham khảo

- Braess, D. (1968). Über ein Paradoxon aus der Verkehrsplanung. *Unternehmensforschung*, 12, 258–268. Bản dịch tiếng Anh: Braess, D., Nagurney, A., & Wakolbinger, T. (2005). On a paradox of traffic planning. *Transportation Science*, 39(4), 446–450.
- Wardrop, J. G. (1952). Some theoretical aspects of road traffic research. *Proceedings of the Institution of Civil Engineers*, 1(3), 325–362.
- Roughgarden, T., & Tardos, É. (2002). How bad is selfish routing? *Journal of the ACM*, 49(2), 236–259.
- Koutsoupias, E., & Papadimitriou, C. (1999). Worst-case equilibria. *Proceedings of STACS 99*, LNCS 1563, 404–413.
- Cohen, J. E., & Horowitz, P. (1991). Paradoxical behaviour of mechanical and electrical networks. *Nature*, 352, 699–701.
- Youn, H., Gastner, M. T., & Jeong, H. (2008). Price of anarchy in transportation networks: Efficiency and optimality control. *Physical Review Letters*, 101(12), 128701.
- Easley, D., & Kleinberg, J. (2010). *Networks, Crowds, and Markets: Reasoning About a Highly Connected World* (Chương 8). Cambridge University Press.
