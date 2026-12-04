---
title: Lịch sử Internet – từ ARPANET đến World Wide Web
topic: Technology
tags: [Internet, ARPANET, TCP/IP, chuyển mạch gói, World Wide Web, Berners-Lee]
---

# Lịch sử Internet – từ ARPANET đến World Wide Web

## 1. Ý tưởng chuyển mạch gói

Trước Internet, mạng viễn thông chủ yếu dùng **chuyển mạch kênh (circuit switching)**: khi hai người gọi điện, một đường truyền riêng được thiết lập và giữ nguyên suốt cuộc gọi — lãng phí khi đường truyền im lặng, và dễ bị gián đoạn nếu một nút hỏng.

Đầu những năm 1960, hai nhà nghiên cứu **độc lập** đề xuất ý tưởng **chuyển mạch gói (packet switching)**:

- **Paul Baran** tại **RAND Corporation** (Mỹ), trong loạt báo cáo *On Distributed Communications* (1964), nghiên cứu cách xây dựng mạng liên lạc **có thể tồn tại sau một cuộc tấn công hạt nhân** bằng cấu trúc phân tán, chia thông điệp thành các "khối thông điệp" định tuyến độc lập.
- **Donald Davies** tại **Phòng thí nghiệm Vật lý Quốc gia (NPL)** của Anh (1965) đề xuất ý tưởng tương tự nhằm chia sẻ tài nguyên máy tính hiệu quả hơn, và đặt ra thuật ngữ **"packet"** (gói tin).

Ngoài ra, **Leonard Kleinrock** (MIT, sau đó UCLA) phát triển lý thuyết hàng đợi cho mạng truyền dữ liệu từ đầu những năm 1960.

Trong chuyển mạch gói, dữ liệu được chia thành các **gói nhỏ**, mỗi gói mang địa chỉ đích, có thể đi theo các tuyến đường khác nhau và được ghép lại ở đích.

**Lưu ý**: Một quan niệm phổ biến cho rằng ARPANET được xây dựng **để chịu được chiến tranh hạt nhân**. Thực tế, dù nghiên cứu của Baran có động cơ quân sự, mục tiêu chính của ARPANET là **chia sẻ tài nguyên máy tính** giữa các trung tâm nghiên cứu (theo các nhân vật chủ chốt như Bob Taylor và Larry Roberts).

## 2. ARPANET (1969)

**ARPA** (Advanced Research Projects Agency, sau đổi tên thành DARPA) được thành lập năm 1958 sau sự kiện Sputnik. Năm **1966**, **Bob Taylor** tại Văn phòng Kỹ thuật Xử lý Thông tin (IPTO) của ARPA khởi xướng dự án kết nối các máy tính — ông nhận thấy trong văn phòng mình có ba thiết bị đầu cuối khác nhau để kết nối với ba máy tính ở ba nơi. **Larry Roberts** được giao thiết kế mạng.

Công ty **BBN (Bolt Beranek and Newman)** được thuê chế tạo các bộ định tuyến gọi là **IMP (Interface Message Processor)**.

- Ngày **29 tháng 10 năm 1969**, thông điệp đầu tiên được gửi từ **UCLA** (phòng thí nghiệm của Leonard Kleinrock) đến **Viện Nghiên cứu Stanford (SRI)**. Sinh viên **Charley Kline** định gõ từ "LOGIN", nhưng hệ thống bị **sập sau hai chữ cái** — vì vậy thông điệp đầu tiên trên mạng là **"LO"**.
- Đến cuối năm 1969, ARPANET có **4 nút**: UCLA, SRI, UC Santa Barbara, và Đại học Utah.
- Năm **1971**, **Ray Tomlinson** (BBN) gửi **email** đầu tiên giữa hai máy tính trên ARPANET và chọn ký hiệu **@** để phân tách tên người dùng và tên máy chủ.

## 3. TCP/IP – ngôn ngữ chung của Internet

Đầu những năm 1970, nhiều mạng chuyển mạch gói khác nhau xuất hiện (mạng vô tuyến, mạng vệ tinh, CYCLADES ở Pháp của **Louis Pouzin**). Vấn đề là làm sao kết nối **các mạng khác nhau** — "internetworking".

Năm **1974**, **Vint Cerf** (Stanford) và **Bob Kahn** (DARPA) công bố bài báo "A Protocol for Packet Network Intercommunication" trên *IEEE Transactions on Communications*, mô tả **Transmission Control Program**. Sau này giao thức được tách thành hai lớp:

- **IP (Internet Protocol)**: định địa chỉ và định tuyến gói tin — dịch vụ "nỗ lực tốt nhất" (best-effort), không đảm bảo.
- **TCP (Transmission Control Protocol)**: đảm bảo dữ liệu đến **đầy đủ, đúng thứ tự**, có kiểm soát luồng và tắc nghẽn.

Một nguyên tắc thiết kế quan trọng là **nguyên lý đầu cuối (end-to-end principle)** (Saltzer, Reed & Clark, 1984): mạng nên đơn giản, các chức năng phức tạp (như đảm bảo tin cậy) đặt ở các máy đầu cuối.

Ngày **1 tháng 1 năm 1983** ("flag day"), ARPANET chính thức chuyển sang **TCP/IP** — thường được coi là **ngày sinh của Internet**. Cerf và Kahn nhận **Giải thưởng Turing năm 2004**.

### Bắt tay ba bước

Kết nối TCP được thiết lập qua **bắt tay ba bước (three-way handshake)**:

1. Client → Server: **SYN** (số thứ tự ban đầu $x$)
2. Server → Client: **SYN-ACK** (số thứ tự $y$, xác nhận $x+1$)
3. Client → Server: **ACK** (xác nhận $y+1$)

### Kiểm soát tắc nghẽn

Năm 1986, Internet trải qua các đợt **"sụp đổ do tắc nghẽn" (congestion collapse)**, có lúc thông lượng giữa hai điểm giảm từ 32 kbps xuống chỉ 40 bps. **Van Jacobson** (1988) đề xuất các thuật toán kiểm soát tắc nghẽn, nổi bật là **AIMD (Additive Increase, Multiplicative Decrease)**: mỗi chu kỳ không mất gói, cửa sổ tắc nghẽn tăng thêm 1; khi phát hiện mất gói, cửa sổ giảm một nửa:

$$
W \leftarrow \begin{cases} W + 1 & \text{không mất gói} \\ W / 2 & \text{mất gói} \end{cases}
$$

Thông lượng TCP gần đúng theo **công thức Mathis** (Mathis và cộng sự, 1997):

$$
\text{Throughput} \approx \frac{MSS}{RTT} \cdot \frac{C}{\sqrt{p}}
$$

với $MSS$ là kích thước đoạn tối đa, $RTT$ là thời gian khứ hồi, $p$ là xác suất mất gói, $C \approx \sqrt{3/2}$.

## 4. Hệ thống tên miền (DNS)

Ban đầu, ánh xạ tên máy và địa chỉ được lưu trong một tệp duy nhất **HOSTS.TXT**, do Viện Nghiên cứu Stanford quản lý và mọi người phải tải về định kỳ. Khi mạng lớn lên, điều này không khả thi. Năm **1983**, **Paul Mockapetris** thiết kế **Hệ thống Tên miền (DNS)** — một cơ sở dữ liệu **phân tán, phân cấp**. Tên miền đầu tiên được đăng ký là **symbolics.com** (15/3/1985).

## 5. NSFNET và thương mại hóa

- Năm **1986**, **Quỹ Khoa học Quốc gia Mỹ (NSF)** xây dựng **NSFNET** làm mạng xương sống kết nối các trung tâm siêu máy tính và trường đại học.
- ARPANET chính thức ngừng hoạt động năm **1990**.
- Năm **1995**, NSFNET ngừng hoạt động và Internet chuyển hoàn toàn sang **hạ tầng thương mại**.

## 6. World Wide Web (1989–1991)

**Internet** và **World Wide Web** thường bị nhầm lẫn. Internet là **mạng lưới hạ tầng** kết nối các máy tính; Web là một **dịch vụ** chạy trên Internet (giống như email, FTP).

Tháng **3 năm 1989**, nhà khoa học máy tính người Anh **Tim Berners-Lee**, làm việc tại **CERN** (Tổ chức Nghiên cứu Hạt nhân châu Âu, Geneva), viết đề xuất "Information Management: A Proposal". Cấp trên của ông, **Mike Sendall**, ghi bên lề: *"Vague but exciting..."* (Mơ hồ nhưng thú vị...). Cùng với **Robert Cailliau**, Berners-Lee phát triển ba công nghệ nền tảng:

1. **HTML** (HyperText Markup Language): ngôn ngữ đánh dấu trang web.
2. **URL/URI**: địa chỉ định danh tài nguyên.
3. **HTTP** (HyperText Transfer Protocol): giao thức truyền siêu văn bản.

Cuối năm **1990**, ông viết trình duyệt web đầu tiên (tên là **WorldWideWeb**, sau đổi thành Nexus) và máy chủ web đầu tiên trên một máy tính **NeXT**. Trang web đầu tiên **info.cern.ch** được công khai vào tháng 8/1991.

Ngày **30 tháng 4 năm 1993**, CERN quyết định đưa phần mềm World Wide Web vào **phạm vi công cộng (public domain)**, miễn phí bản quyền — một quyết định có ý nghĩa lịch sử, giúp Web phát triển bùng nổ.

Cùng năm 1993, trình duyệt **Mosaic** (Marc Andreessen và Eric Bina, NCSA) hiển thị hình ảnh cùng văn bản, giúp Web trở nên phổ biến với công chúng. Năm 1994, Berners-Lee thành lập **World Wide Web Consortium (W3C)** để phát triển các tiêu chuẩn web. Ông nhận **Giải thưởng Turing năm 2016**.

## 7. Internet ở Việt Nam

Việt Nam **chính thức kết nối Internet toàn cầu** vào ngày **19 tháng 11 năm 1997**. Trước đó, từ năm 1992, mạng **VARENet** (Viện Công nghệ Thông tin) đã có kết nối thư điện tử với Úc. Theo DataReportal (2024), Việt Nam có khoảng **78 triệu** người dùng Internet, tương đương gần **80%** dân số.

## 8. Kết luận

Internet không phải là phát minh của một cá nhân, mà là kết quả của hàng thập kỷ hợp tác giữa các nhà khoa học, kỹ sư, chính phủ và cộng đồng — dựa trên những nguyên tắc **mở, phân tán và phân lớp**. Chính sự cởi mở đó cho phép những phát minh như World Wide Web ra đời mà không cần xin phép ai.

## Tài liệu tham khảo

- Cerf, V. G., & Kahn, R. E. (1974). A protocol for packet network intercommunication. *IEEE Transactions on Communications*, 22(5), 637–648.
- Baran, P. (1964). *On Distributed Communications* (RM-3420-PR). RAND Corporation.
- Berners-Lee, T. (1989). *Information Management: A Proposal*. CERN.
- Jacobson, V. (1988). Congestion avoidance and control. *ACM SIGCOMM Computer Communication Review*, 18(4), 314–329.
- Saltzer, J. H., Reed, D. P., & Clark, D. D. (1984). End-to-end arguments in system design. *ACM Transactions on Computer Systems*, 2(4), 277–288.
- Leiner, B. M., et al. (2009). A brief history of the Internet. *ACM SIGCOMM Computer Communication Review*, 39(5), 22–31.
- Abbate, J. (1999). *Inventing the Internet*. MIT Press.
