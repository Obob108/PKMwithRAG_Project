---
title: Hiệu ứng nhà kính và cân bằng bức xạ của Trái Đất
topic: Environment
tags: [hiệu ứng nhà kính, Stefan-Boltzmann, Fourier, Tyndall, Arrhenius, độ nhạy khí hậu]
---

# Hiệu ứng nhà kính và cân bằng bức xạ của Trái Đất

## 1. Trái Đất nhận và mất năng lượng như thế nào?

Trái Đất nhận năng lượng gần như hoàn toàn từ **Mặt Trời** dưới dạng bức xạ, chủ yếu là ánh sáng nhìn thấy và tia cực tím, hồng ngoại gần (bước sóng ngắn). Đồng thời, Trái Đất **phát xạ** năng lượng trở lại không gian dưới dạng **bức xạ hồng ngoại** (bước sóng dài). Nhiệt độ trung bình của hành tinh được quyết định bởi **sự cân bằng** giữa năng lượng nhận vào và năng lượng phát ra.

## 2. Mô hình cân bằng năng lượng đơn giản

### 2.1. Năng lượng nhận vào

Ở khoảng cách trung bình từ Mặt Trời đến Trái Đất, cường độ bức xạ Mặt Trời trên một mặt phẳng vuông góc với tia sáng gọi là **hằng số Mặt Trời**, $S_0 \approx 1361\ \text{W/m}^2$.

Trái Đất chặn ánh sáng trên một tiết diện hình tròn diện tích $\pi R^2$, nhưng diện tích bề mặt của nó là $4\pi R^2$. Ngoài ra, một phần ánh sáng bị phản xạ ngược lại — tỷ lệ này gọi là **albedo** $\alpha \approx 0{,}30$ (do mây, băng tuyết, sa mạc...). Năng lượng hấp thụ trung bình trên mỗi mét vuông bề mặt:

$$
\frac{S_0 (1-\alpha)\pi R^2}{4\pi R^2} = \frac{S_0(1-\alpha)}{4} \approx \frac{1361 \times 0{,}7}{4} \approx 238\ \text{W/m}^2
$$

### 2.2. Năng lượng phát ra

Theo **định luật Stefan–Boltzmann**, một vật đen tuyệt đối ở nhiệt độ $T$ (kelvin) phát xạ công suất trên mỗi đơn vị diện tích:

$$
j = \sigma T^4, \qquad \sigma \approx 5{,}67 \times 10^{-8}\ \text{W m}^{-2}\text{K}^{-4}
$$

### 2.3. Nhiệt độ cân bằng

Cho năng lượng vào bằng năng lượng ra:

$$
\sigma T_e^4 = \frac{S_0(1-\alpha)}{4} \quad\Rightarrow\quad T_e = \left(\frac{S_0(1-\alpha)}{4\sigma}\right)^{1/4} \approx 255\ \text{K} \approx -18\,^\circ\text{C}
$$

Đây là **nhiệt độ phát xạ hiệu dụng** của Trái Đất. Tuy nhiên, nhiệt độ trung bình bề mặt thực tế khoảng **288 K (≈ 15 °C)**. Chênh lệch khoảng **33 °C** chính là do **hiệu ứng nhà kính tự nhiên**. Không có nó, phần lớn Trái Đất sẽ bị đóng băng.

## 3. Cơ chế của hiệu ứng nhà kính

Khí quyển gần như **trong suốt** với ánh sáng Mặt Trời bước sóng ngắn, nhưng một số chất khí **hấp thụ mạnh bức xạ hồng ngoại** bước sóng dài. Những khí này gọi là **khí nhà kính**: hơi nước (H₂O), carbon dioxide (CO₂), methane (CH₄), nitrous oxide (N₂O), ozone (O₃) và các khí công nghiệp như CFC.

Nitơ (N₂) và oxy (O₂), chiếm khoảng 99% khí quyển khô, **không** phải khí nhà kính vì phân tử hai nguyên tử giống nhau không có mô-men lưỡng cực thay đổi khi dao động, nên gần như không hấp thụ hồng ngoại.

Khi khí nhà kính hấp thụ bức xạ hồng ngoại từ bề mặt, chúng phát xạ lại **theo mọi hướng**, trong đó một phần đi **xuống** bề mặt. Một cách hiểu chính xác hơn: khí nhà kính khiến bức xạ thoát ra không gian xuất phát từ **các lớp khí quyển cao hơn**, nơi lạnh hơn. Vì lạnh hơn nên chúng phát xạ ít hơn ($\propto T^4$), buộc toàn bộ hệ thống phải nóng lên để khôi phục cân bằng.

**Mô hình một lớp khí quyển** đơn giản: giả sử một lớp khí quyển hấp thụ hoàn toàn hồng ngoại. Giải hệ cân bằng cho bề mặt và lớp khí quyển cho kết quả:

$$
T_s = 2^{1/4}\, T_e \approx 1{,}19 \times 255 \approx 303\ \text{K}
$$

Con số này cao hơn thực tế vì khí quyển thật không hấp thụ hoàn toàn và còn có đối lưu, nhưng nó minh họa nguyên lý.

**Lưu ý**: Tên gọi "nhà kính" không hoàn toàn chính xác. Nhà kính trồng cây giữ ấm chủ yếu bằng cách **ngăn đối lưu** (không cho không khí nóng bay đi), như thí nghiệm của R. W. Wood năm 1909 đã gợi ý, trong khi khí quyển giữ ấm bằng **hấp thụ và phát xạ bức xạ**.

## 4. Lịch sử khám phá

- **Joseph Fourier** (1824, nhà toán học Pháp): tính toán rằng Trái Đất ở khoảng cách đó so với Mặt Trời lẽ ra phải lạnh hơn nhiều, và đề xuất khí quyển đóng vai trò như một lớp cách nhiệt.
- **Eunice Newton Foote** (1856, nhà khoa học Mỹ): thí nghiệm với các bình chứa khí khác nhau dưới ánh nắng, thấy bình chứa CO₂ nóng lên nhiều nhất, và suy đoán rằng nồng độ CO₂ cao hơn sẽ làm Trái Đất ấm hơn. Đóng góp của bà bị lãng quên trong hơn một thế kỷ.
- **John Tyndall** (1859–1861, nhà vật lý Ireland): đo chính xác khả năng hấp thụ bức xạ nhiệt của nhiều chất khí, chỉ ra rằng hơi nước và CO₂ hấp thụ mạnh, trong khi O₂ và N₂ gần như không.
- **Svante Arrhenius** (1896, nhà hóa học Thụy Điển, Nobel Hóa học 1903): lần đầu tiên **tính toán định lượng**: nếu nồng độ CO₂ tăng gấp đôi, nhiệt độ Trái Đất sẽ tăng khoảng 5–6 °C.
- **Guy Stewart Callendar** (1938, kỹ sư Anh): chỉ ra bằng dữ liệu rằng nồng độ CO₂ và nhiệt độ toàn cầu đang tăng, gắn với đốt nhiên liệu hóa thạch.
- **Syukuro Manabe và Richard Wetherald** (1967): xây dựng mô hình khí hậu một chiều có tính đến đối lưu, ước tính tăng gấp đôi CO₂ làm ấm khoảng 2,3 °C. Manabe nhận **Giải Nobel Vật lý 2021** (cùng Klaus Hasselmann và Giorgio Parisi) cho công trình mô hình hóa khí hậu.

## 5. Cưỡng bức bức xạ và độ nhạy khí hậu

**Cưỡng bức bức xạ (radiative forcing)** $\Delta F$ là sự thay đổi cân bằng năng lượng do một yếu tố gây ra. Với CO₂, công thức gần đúng (Myhre và cộng sự, 1998):

$$
\Delta F \approx 5{,}35 \ln\left(\frac{C}{C_0}\right)\ \text{W/m}^2
$$

trong đó $C_0 \approx 280$ ppm là nồng độ thời tiền công nghiệp. Tăng gấp đôi CO₂ cho $\Delta F \approx 5{,}35 \ln 2 \approx 3{,}7\ \text{W/m}^2$. Quan hệ **logarit** nghĩa là mỗi lần **nhân đôi** nồng độ gây ra cùng một mức cưỡng bức.

Nhiệt độ cân bằng thay đổi theo:

$$
\Delta T = \lambda \, \Delta F
$$

với $\lambda$ là **tham số độ nhạy khí hậu**. **Độ nhạy khí hậu cân bằng (ECS)** là mức tăng nhiệt độ khi CO₂ tăng gấp đôi và hệ thống đạt cân bằng mới. Báo cáo Đánh giá lần thứ 6 (AR6, 2021) của **IPCC** đưa ra khoảng **"có khả năng" (likely) là 2,5–4 °C**, với giá trị ước tính tốt nhất là **3 °C**.

Nếu chỉ tính vật lý thuần túy (không có phản hồi), mức tăng chỉ khoảng 1,2 °C. Con số lớn hơn là do các **cơ chế phản hồi (feedbacks)**:

- **Phản hồi hơi nước** (dương): không khí ấm hơn chứa nhiều hơi nước hơn (khoảng 7% mỗi độ C, theo phương trình Clausius–Clapeyron), mà hơi nước lại là khí nhà kính.
- **Phản hồi băng–albedo** (dương): băng tan để lộ mặt đất/nước tối màu hơn, hấp thụ nhiều ánh sáng hơn.
- **Phản hồi mây**: phức tạp, là nguồn bất định lớn nhất.
- **Phản hồi Planck** (âm): vật nóng hơn phát xạ nhiều hơn — cơ chế ổn định cơ bản.

## 6. Hiện trạng

Theo IPCC AR6, nhiệt độ bề mặt toàn cầu giai đoạn 2011–2020 cao hơn khoảng **1,1 °C** so với giai đoạn 1850–1900, và **"không thể chối cãi" (unequivocal)** rằng ảnh hưởng của con người đã làm ấm khí quyển, đại dương và đất liền. Năm **2024** được Tổ chức Khí tượng Thế giới (WMO) xác nhận là năm nóng nhất trong lịch sử đo đạc, với nhiệt độ trung bình cao hơn khoảng 1,55 °C so với thời kỳ tiền công nghiệp — lần đầu tiên một năm dương lịch vượt ngưỡng 1,5 °C (dù mục tiêu của Thỏa thuận Paris đề cập đến mức trung bình dài hạn qua nhiều năm).

## Tài liệu tham khảo

- IPCC (2021). *Climate Change 2021: The Physical Science Basis. Contribution of Working Group I to the Sixth Assessment Report*. Cambridge University Press.
- Arrhenius, S. (1896). On the influence of carbonic acid in the air upon the temperature of the ground. *Philosophical Magazine*, 41(251), 237–276.
- Tyndall, J. (1861). On the absorption and radiation of heat by gases and vapours. *Philosophical Transactions of the Royal Society*, 151, 1–36.
- Foote, E. (1856). Circumstances affecting the heat of the sun's rays. *American Journal of Science and Arts*, 22, 382–383.
- Manabe, S., & Wetherald, R. T. (1967). Thermal equilibrium of the atmosphere with a given distribution of relative humidity. *Journal of the Atmospheric Sciences*, 24(3), 241–259.
- Myhre, G., Highwood, E. J., Shine, K. P., & Stordal, F. (1998). New estimates of radiative forcing due to well mixed greenhouse gases. *Geophysical Research Letters*, 25(14), 2715–2718.
- WMO (2025). *State of the Global Climate 2024*. World Meteorological Organization.
