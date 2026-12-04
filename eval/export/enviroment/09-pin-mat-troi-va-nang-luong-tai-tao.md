---
title: Pin mặt trời và cuộc cách mạng năng lượng tái tạo
topic: Environment
tags: [quang điện, Shockley-Queisser, LCOE, định luật Swanson, năng lượng tái tạo]
---

# Pin mặt trời và cuộc cách mạng năng lượng tái tạo

## 1. Hiệu ứng quang điện: từ phòng thí nghiệm đến mái nhà

Năm **1839**, nhà vật lý Pháp 19 tuổi **Edmond Becquerel** phát hiện **hiệu ứng quang điện (photovoltaic effect)**: khi chiếu sáng vào các điện cực trong dung dịch điện phân, một dòng điện nhỏ xuất hiện. Năm **1883**, nhà phát minh Mỹ **Charles Fritts** chế tạo pin mặt trời đầu tiên từ selen phủ lớp vàng mỏng, với hiệu suất chưa tới 1%.

Năm **1905**, **Albert Einstein** giải thích **hiệu ứng quang điện ngoài** (photoelectric effect) bằng khái niệm lượng tử ánh sáng: ánh sáng gồm các hạt (photon) mang năng lượng

$$
E = h\nu = \frac{hc}{\lambda}
$$

trong đó $h \approx 6{,}626 \times 10^{-34}$ J·s là hằng số Planck, $\nu$ là tần số, $\lambda$ là bước sóng. Công trình này mang lại cho Einstein **Giải Nobel Vật lý năm 1921**.

Bước ngoặt xảy ra năm **1954**, khi ba nhà khoa học tại **Phòng thí nghiệm Bell** — **Daryl Chapin, Calvin Fuller và Gerald Pearson** — chế tạo pin mặt trời **silicon** thực dụng đầu tiên với hiệu suất khoảng **6%**. Báo *The New York Times* khi đó viết rằng phát minh này có thể đánh dấu sự khởi đầu của một kỷ nguyên mới. Ứng dụng quan trọng đầu tiên là vệ tinh **Vanguard 1** (1958), được cấp điện bằng pin mặt trời và là vệ tinh nhân tạo lâu đời nhất vẫn còn trên quỹ đạo.

## 2. Pin mặt trời hoạt động như thế nào?

### 2.1. Chất bán dẫn và vùng cấm

Pin mặt trời phổ biến nhất được làm từ **silicon**, một chất bán dẫn. Trong chất bán dẫn, electron có thể ở **vùng hóa trị** (liên kết với nguyên tử) hoặc **vùng dẫn** (tự do di chuyển). Khoảng năng lượng giữa hai vùng gọi là **vùng cấm (band gap)** $E_g$. Với silicon, $E_g \approx 1{,}12$ eV.

Khi một photon có năng lượng $E \ge E_g$ chiếu vào, nó có thể kích thích một electron nhảy lên vùng dẫn, để lại một **lỗ trống (hole)** mang điện tích dương — tạo thành một **cặp electron – lỗ trống**.

### 2.2. Lớp tiếp giáp p–n

Pin mặt trời gồm hai lớp silicon được **pha tạp (doping)**:

- **Loại n**: pha tạp phốt pho (5 electron hóa trị), dư electron.
- **Loại p**: pha tạp boron (3 electron hóa trị), dư lỗ trống.

Tại **mặt tiếp giáp p–n**, electron và lỗ trống khuếch tán và tái hợp, tạo ra một **vùng nghèo (depletion region)** với **điện trường nội**. Khi ánh sáng tạo ra cặp electron – lỗ trống, điện trường này **tách** chúng ra: electron bị đẩy về phía n, lỗ trống về phía p. Nối hai cực bằng dây dẫn tạo thành dòng điện.

### 2.3. Đặc tính dòng – áp

Dòng điện của pin mặt trời lý tưởng được mô tả bởi phương trình diode:

$$
I = I_L - I_0\left(e^{\frac{qV}{n k_B T}} - 1\right)
$$

với $I_L$ là dòng quang điện, $I_0$ là dòng bão hòa ngược, $q$ là điện tích electron, $k_B$ là hằng số Boltzmann, $n$ là hệ số lý tưởng. Hiệu suất chuyển đổi:

$$
\eta = \frac{P_{\max}}{P_{\text{in}}} = \frac{V_{oc} \cdot I_{sc} \cdot FF}{P_{\text{in}}}
$$

trong đó $V_{oc}$ là điện áp hở mạch, $I_{sc}$ là dòng ngắn mạch, $FF$ là **hệ số lấp đầy (fill factor)**. Điều kiện thử nghiệm tiêu chuẩn (STC) dùng bức xạ $P_{\text{in}} = 1000\ \text{W/m}^2$, phổ AM1.5, nhiệt độ pin 25 °C.

## 3. Giới hạn Shockley–Queisser

Năm **1961**, **William Shockley** (đồng phát minh transistor, Nobel 1956) và **Hans-Joachim Queisser** tính toán **hiệu suất tối đa lý thuyết** của một pin mặt trời **một lớp tiếp giáp**. Các tổn thất chính:

1. **Photon có năng lượng nhỏ hơn vùng cấm** không được hấp thụ (đi xuyên qua).
2. **Photon có năng lượng lớn hơn vùng cấm**: phần năng lượng thừa $E - E_g$ bị mất dưới dạng nhiệt (thermalization).
3. **Tái hợp bức xạ**: electron và lỗ trống tái hợp và phát ra photon — không thể tránh khỏi theo nguyên lý cân bằng chi tiết.

Kết quả: với phổ Mặt Trời tiêu chuẩn, hiệu suất tối đa khoảng **33,7%** tại vùng cấm tối ưu khoảng **1,34 eV**. Với silicon ($E_g = 1{,}12$ eV), giới hạn thực tế (tính cả tái hợp Auger) khoảng **29,4%** (Richter, Hermle & Glunz, 2013).

### Vượt giới hạn

- **Pin đa lớp tiếp giáp (multi-junction/tandem)**: xếp chồng nhiều lớp vật liệu với vùng cấm khác nhau, mỗi lớp hấp thụ một dải phổ. Pin đa lớp trong phòng thí nghiệm (dưới ánh sáng hội tụ) đã vượt **47%** (Fraunhofer ISE, 2022). Giới hạn lý thuyết với vô số lớp dưới ánh sáng hội tụ tối đa là khoảng 86%.
- **Perovskite**: vật liệu có cấu trúc tinh thể ABX₃ (ví dụ CH₃NH₃PbI₃), được dùng cho pin mặt trời lần đầu bởi **Kojima, Miyasaka và cộng sự (2009)** với hiệu suất 3,8%. Chỉ trong khoảng 15 năm, hiệu suất pin perovskite đơn lớp đã tăng lên **trên 26%**, và pin **tandem perovskite–silicon** đạt **trên 33–34%** (các kỷ lục được LONGi công bố năm 2023–2024). Thách thức lớn nhất là **độ bền** (perovskite dễ phân hủy bởi độ ẩm, nhiệt) và việc dùng chì.

## 4. Chi phí giảm mạnh

### 4.1. Định luật Swanson

**Định luật Swanson**, đặt theo tên **Richard Swanson** (nhà sáng lập công ty SunPower), là quan sát thực nghiệm rằng **giá mô-đun pin mặt trời giảm khoảng 20% mỗi khi sản lượng tích lũy toàn cầu tăng gấp đôi**. Đây là một ví dụ của **đường cong học tập (learning curve)**, hay **định luật Wright** (Theodore Wright, 1936, quan sát trong ngành sản xuất máy bay):

$$
C(x) = C_0 \left(\frac{x}{x_0}\right)^{-b}, \qquad \text{tỷ lệ học tập} = 1 - 2^{-b}
$$

Theo dữ liệu tổng hợp (ví dụ của Our World in Data, IRENA), giá mô-đun pin mặt trời đã giảm từ khoảng **106 USD/W** năm 1976 xuống còn **dưới 0,3 USD/W** vào đầu những năm 2020 — giảm hơn **99%**.

### 4.2. LCOE

**Chi phí điện quy dẫn (Levelized Cost of Electricity – LCOE)** là tổng chi phí trọn đời chia cho tổng sản lượng điện, có chiết khấu:

$$
\text{LCOE} = \frac{\sum_{t=0}^{n} \frac{I_t + M_t + F_t}{(1+r)^t}}{\sum_{t=0}^{n} \frac{E_t}{(1+r)^t}}
$$

với $I_t$ là chi phí đầu tư, $M_t$ là chi phí vận hành bảo dưỡng, $F_t$ là chi phí nhiên liệu, $E_t$ là sản lượng điện năm $t$, $r$ là tỷ lệ chiết khấu.

Theo **IRENA** (*Renewable Power Generation Costs in 2023*), LCOE trung bình toàn cầu của điện mặt trời quy mô lớn đã giảm khoảng **90%** từ năm 2010 đến 2023, xuống khoảng **0,044 USD/kWh** — rẻ hơn điện từ nhiên liệu hóa thạch mới ở phần lớn thế giới. **Cơ quan Năng lượng Quốc tế (IEA)**, trong *World Energy Outlook 2020*, gọi điện mặt trời là nguồn cung cấp "điện rẻ nhất trong lịch sử" ở những nơi có chính sách và tài chính thuận lợi.

## 5. Thách thức

- **Tính gián đoạn**: chỉ phát điện ban ngày, phụ thuộc thời tiết. Khi tỷ trọng điện mặt trời cao, xuất hiện hiện tượng **"đường cong con vịt" (duck curve)** — được Cơ quan Vận hành Hệ thống Độc lập California (CAISO) mô tả năm 2013: nhu cầu ròng giảm sâu vào buổi trưa và tăng vọt vào chiều tối.
- **Lưu trữ**: cần pin lưu trữ (giá pin lithium-ion cũng giảm khoảng 90% trong thập kỷ 2010), thủy điện tích năng, lưới điện thông minh.
- **Diện tích đất** và tác động đến hệ sinh thái.
- **Chuỗi cung ứng**: Trung Quốc chiếm hơn **80%** công suất sản xuất ở hầu hết các khâu của chuỗi cung ứng pin mặt trời (IEA, 2022).
- **Tái chế tấm pin** khi hết tuổi thọ (khoảng 25–30 năm).

## 6. Việt Nam: bùng nổ điện mặt trời

Nhờ cơ chế **giá mua điện ưu đãi (FIT)** theo Quyết định 11/2017/QĐ-TTg (9,35 US cent/kWh) và Quyết định 13/2020/QĐ-TTg, Việt Nam chứng kiến sự bùng nổ điện mặt trời: từ gần như bằng 0 năm 2018 lên khoảng **16.500 MW** (bao gồm khoảng 9.000 MW điện mặt trời mái nhà) vào cuối năm 2020 — một trong những tốc độ tăng trưởng nhanh nhất thế giới. Tuy nhiên, sự phát triển nóng cũng gây ra tình trạng **quá tải lưới truyền tải** và **cắt giảm công suất**, đặc biệt ở Ninh Thuận và Bình Thuận.

## Tài liệu tham khảo

- Shockley, W., & Queisser, H. J. (1961). Detailed balance limit of efficiency of p–n junction solar cells. *Journal of Applied Physics*, 32(3), 510–519.
- Chapin, D. M., Fuller, C. S., & Pearson, G. L. (1954). A new silicon p–n junction photocell for converting solar radiation into electrical power. *Journal of Applied Physics*, 25(5), 676–677.
- Kojima, A., Teshima, K., Shirai, Y., & Miyasaka, T. (2009). Organometal halide perovskites as visible-light sensitizers for photovoltaic cells. *Journal of the American Chemical Society*, 131(17), 6050–6051.
- Richter, A., Hermle, M., & Glunz, S. W. (2013). Reassessment of the limiting efficiency for crystalline silicon solar cells. *IEEE Journal of Photovoltaics*, 3(4), 1184–1191.
- IRENA (2024). *Renewable Power Generation Costs in 2023*. International Renewable Energy Agency.
- IEA (2022). *Special Report on Solar PV Global Supply Chains*. International Energy Agency.
- NREL. *Best Research-Cell Efficiency Chart* (cập nhật liên tục).
