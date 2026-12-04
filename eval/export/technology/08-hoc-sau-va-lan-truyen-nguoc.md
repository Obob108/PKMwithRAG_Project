---
title: Học sâu và thuật toán lan truyền ngược
topic: Technology
tags: [deep learning, backpropagation, perceptron, AlexNet, ImageNet, gradient descent]
---

# Học sâu và thuật toán lan truyền ngược

## 1. Từ nơ-ron sinh học đến perceptron

Năm **1943**, nhà thần kinh học **Warren McCulloch** và nhà logic học **Walter Pitts** đề xuất mô hình toán học đầu tiên của nơ-ron: một đơn vị nhận nhiều tín hiệu đầu vào nhị phân, tính tổng có trọng số và "bắn" (đầu ra 1) nếu tổng vượt ngưỡng.

Năm **1958**, nhà tâm lý học **Frank Rosenblatt** tại Phòng thí nghiệm Hàng không Cornell phát minh **perceptron** — mô hình nơ-ron có khả năng **học** trọng số từ dữ liệu:

$$
\hat{y} = \text{sign}\left(\sum_{i} w_i x_i + b\right)
$$

với quy tắc cập nhật khi dự đoán sai: $w_i \leftarrow w_i + \eta (y - \hat{y}) x_i$. Báo *The New York Times* năm 1958 đưa tin đầy lạc quan rằng Hải quân Mỹ kỳ vọng thiết bị này một ngày nào đó có thể đi lại, nói chuyện, nhìn, viết và tự nhận thức về sự tồn tại của mình.

## 2. Mùa đông AI đầu tiên

Năm **1969**, **Marvin Minsky** và **Seymour Papert** (MIT) xuất bản cuốn *Perceptrons*, chứng minh chặt chẽ rằng perceptron một lớp **không thể** học các hàm không khả tách tuyến tính, như hàm **XOR**:

| $x_1$ | $x_2$ | XOR |
|---|---|---|
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

Không có đường thẳng nào tách được các điểm có nhãn 1 khỏi các điểm có nhãn 0. Mạng **nhiều lớp** có thể giải quyết vấn đề này, nhưng khi đó chưa ai biết cách **huấn luyện** chúng hiệu quả. Cuốn sách, cùng với các yếu tố khác, góp phần khiến nguồn tài trợ cho nghiên cứu mạng nơ-ron giảm mạnh trong những năm 1970.

## 3. Lan truyền ngược (Backpropagation)

### 3.1. Lịch sử

Thuật toán lan truyền ngược có lịch sử phức tạp với nhiều phát hiện độc lập:

- **Seppo Linnainmaa** (1970, luận văn thạc sĩ, Phần Lan) mô tả **vi phân tự động chế độ ngược (reverse-mode automatic differentiation)** — nền tảng toán học của backpropagation.
- **Paul Werbos** (1974, luận án tiến sĩ Harvard) đề xuất áp dụng cho mạng nơ-ron.
- Năm **1986**, **David Rumelhart, Geoffrey Hinton và Ronald Williams** công bố trên tạp chí *Nature* bài báo "Learning representations by back-propagating errors", chứng minh thực nghiệm rằng backpropagation giúp mạng nhiều lớp học được các **biểu diễn nội tại** hữu ích. Bài báo này làm cho phương pháp trở nên phổ biến rộng rãi.

### 3.2. Ý tưởng cốt lõi

Huấn luyện mạng nơ-ron là bài toán **tối ưu hóa**: tìm trọng số $\theta$ để **cực tiểu hóa hàm mất mát** $\mathcal{L}(\theta)$. Phương pháp cơ bản là **hạ gradient (gradient descent)**:

$$
\theta \leftarrow \theta - \eta \nabla_\theta \mathcal{L}
$$

với $\eta$ là **tốc độ học (learning rate)**. Vấn đề là tính $\nabla_\theta \mathcal{L}$ cho **hàng triệu tham số** một cách hiệu quả.

Backpropagation dùng **quy tắc dây chuyền (chain rule)** của giải tích, tính gradient **từ lớp cuối ngược về lớp đầu**, tái sử dụng các kết quả trung gian.

### 3.3. Công thức

Xét mạng với lớp $l$: $z^{(l)} = W^{(l)} a^{(l-1)} + b^{(l)}$, $a^{(l)} = \sigma(z^{(l)})$.

Định nghĩa **sai số** tại lớp $l$: $\delta^{(l)} = \dfrac{\partial \mathcal{L}}{\partial z^{(l)}}$.

**Lớp đầu ra** $L$:

$$
\delta^{(L)} = \nabla_{a^{(L)}} \mathcal{L} \odot \sigma'(z^{(L)})
$$

**Lan truyền ngược** về lớp trước:

$$
\delta^{(l)} = \left( (W^{(l+1)})^\top \delta^{(l+1)} \right) \odot \sigma'(z^{(l)})
$$

**Gradient theo tham số**:

$$
\frac{\partial \mathcal{L}}{\partial W^{(l)}} = \delta^{(l)} (a^{(l-1)})^\top, \qquad \frac{\partial \mathcal{L}}{\partial b^{(l)}} = \delta^{(l)}
$$

trong đó $\odot$ là phép nhân từng phần tử (Hadamard). Điều quan trọng: chi phí tính toán toàn bộ gradient chỉ **cùng bậc** với chi phí một lần lan truyền xuôi — đây là lý do backpropagation hiệu quả.

### 3.4. Định lý xấp xỉ phổ quát

**George Cybenko (1989)** và **Kurt Hornik (1991)** chứng minh rằng mạng nơ-ron truyền thẳng với **một lớp ẩn** và đủ số nơ-ron có thể **xấp xỉ bất kỳ hàm liên tục nào** trên một tập compact với độ chính xác tùy ý. Tuy nhiên, định lý không cho biết cần bao nhiêu nơ-ron hay cách tìm trọng số — và thực tế, mạng **sâu** thường hiệu quả hơn nhiều so với mạng **rộng** nông.

## 4. Thách thức của mạng sâu

### 4.1. Gradient biến mất

Với hàm kích hoạt sigmoid $\sigma(z) = \frac{1}{1+e^{-z}}$, đạo hàm tối đa là $\sigma'(0) = 0{,}25$. Qua nhiều lớp, gradient bị nhân với nhiều thừa số nhỏ hơn 1, khiến nó **giảm theo hàm mũ** — các lớp đầu gần như không học được. **Sepp Hochreiter** phân tích vấn đề này trong luận văn năm 1991.

Các giải pháp:

- **Hàm kích hoạt ReLU** $f(z) = \max(0, z)$ (Nair & Hinton, 2010; Glorot và cộng sự, 2011): đạo hàm bằng 1 với $z > 0$.
- **Khởi tạo trọng số** hợp lý: Xavier/Glorot (2010), He (2015).
- **Chuẩn hóa theo lô (Batch Normalization)** (Ioffe & Szegedy, 2015).
- **Kết nối tắt (residual connections)** trong **ResNet** (He và cộng sự, 2016), cho phép huấn luyện mạng hơn 150 lớp:

$$
a^{(l+1)} = a^{(l)} + F(a^{(l)})
$$

### 4.2. Tối ưu hóa

**Hạ gradient ngẫu nhiên (SGD)** dùng **lô nhỏ (mini-batch)** dữ liệu thay vì toàn bộ tập. Các biến thể hiện đại như **Adam** (Kingma & Ba, 2014) kết hợp động lượng và tốc độ học thích nghi cho từng tham số.

## 5. Bước ngoặt 2012: AlexNet

### 5.1. ImageNet

Năm **2009**, nhóm của **Fei-Fei Li** (Đại học Princeton, sau đó Stanford) công bố **ImageNet** — cơ sở dữ liệu hơn **14 triệu ảnh** được gán nhãn thủ công (qua nền tảng Amazon Mechanical Turk) thuộc hơn 20.000 danh mục. Cuộc thi **ILSVRC** (từ 2010) dùng tập con gồm khoảng 1,2 triệu ảnh, 1.000 lớp.

### 5.2. AlexNet

Năm **2012**, **Alex Krizhevsky, Ilya Sutskever và Geoffrey Hinton** (Đại học Toronto) chiến thắng ILSVRC với mạng nơ-ron tích chập **AlexNet**, đạt tỷ lệ lỗi top-5 **15,3%**, trong khi đội đứng thứ hai đạt **26,2%** — một khoảng cách gây chấn động. Những yếu tố then chốt:

- **Mạng tích chập sâu** (8 lớp, khoảng 60 triệu tham số), kế thừa ý tưởng từ **LeNet** của **Yann LeCun** (1989–1998).
- Huấn luyện trên **hai GPU NVIDIA GTX 580** — tận dụng khả năng tính toán song song.
- **ReLU**, **Dropout** (Srivastava, Hinton và cộng sự) để chống quá khớp, và tăng cường dữ liệu.

AlexNet thường được coi là khởi đầu của **cuộc cách mạng học sâu**. Chỉ vài năm sau, năm 2015, ResNet đạt lỗi top-5 khoảng **3,6%**, thấp hơn mức ước tính của con người (khoảng 5,1%, theo đo lường của Andrej Karpathy).

## 6. Những người tiên phong được vinh danh

- Năm **2018** (công bố năm 2019), **Geoffrey Hinton, Yoshua Bengio và Yann LeCun** nhận **Giải thưởng Turing** cho "những đột phá về khái niệm và kỹ thuật đã biến mạng nơ-ron sâu thành thành phần then chốt của điện toán". Ba người thường được gọi là "những người cha đỡ đầu của AI".
- Năm **2024**, **John Hopfield** và **Geoffrey Hinton** nhận **Giải Nobel Vật lý** "cho những khám phá và phát minh nền tảng cho phép học máy với mạng nơ-ron nhân tạo" — Hopfield với **mạng Hopfield** (1982) và Hinton với **máy Boltzmann** (1985, cùng Terrence Sejnowski).

## 7. Kết luận

Hành trình từ perceptron năm 1958 đến các mô hình ngôn ngữ lớn ngày nay trải qua nhiều "mùa đông" và "mùa xuân". Thành công của học sâu là sự hội tụ của ba yếu tố: **thuật toán** (backpropagation, kiến trúc mới), **dữ liệu** (ImageNet, Internet) và **phần cứng** (GPU). Backpropagation, dù ra đời từ hàng chục năm trước, vẫn là trái tim của gần như mọi hệ thống AI hiện đại.

## Tài liệu tham khảo

- Rumelhart, D. E., Hinton, G. E., & Williams, R. J. (1986). Learning representations by back-propagating errors. *Nature*, 323, 533–536.
- Rosenblatt, F. (1958). The perceptron: A probabilistic model for information storage and organization in the brain. *Psychological Review*, 65(6), 386–408.
- Minsky, M., & Papert, S. (1969). *Perceptrons*. MIT Press.
- Krizhevsky, A., Sutskever, I., & Hinton, G. E. (2012). ImageNet classification with deep convolutional neural networks. *NeurIPS 2012*.
- He, K., Zhang, X., Ren, S., & Sun, J. (2016). Deep residual learning for image recognition. *CVPR 2016*.
- LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. *Nature*, 521, 436–444.
- Goodfellow, I., Bengio, Y., & Courville, A. (2016). *Deep Learning*. MIT Press.
- Deng, J., et al. (2009). ImageNet: A large-scale hierarchical image database. *CVPR 2009*.
