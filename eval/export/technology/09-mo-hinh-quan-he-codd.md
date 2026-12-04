---
title: Mô hình dữ liệu quan hệ của Edgar F. Codd
topic: Technology
tags: [cơ sở dữ liệu, mô hình quan hệ, Codd, SQL, chuẩn hóa, ACID, đại số quan hệ]
---

# Mô hình dữ liệu quan hệ của Edgar F. Codd

## 1. Thế giới trước mô hình quan hệ

Vào những năm 1960, các hệ thống quản lý dữ liệu chủ yếu dựa trên:

- **Mô hình phân cấp (hierarchical)**: dữ liệu tổ chức thành cây cha – con. Tiêu biểu là **IBM IMS** (1966), được phát triển cho chương trình Apollo để quản lý danh mục linh kiện tên lửa Saturn V.
- **Mô hình mạng (network)**: cho phép một bản ghi có nhiều cha, chuẩn hóa bởi **CODASYL** (1969). **Charles Bachman** nhận Giải Turing năm 1973 cho hệ thống IDS.

Cả hai mô hình có nhược điểm lớn: lập trình viên phải **điều hướng (navigate)** qua các con trỏ vật lý để truy xuất dữ liệu. Ứng dụng phụ thuộc chặt chẽ vào cách dữ liệu được lưu trữ — khi cấu trúc lưu trữ thay đổi, chương trình phải viết lại.

## 2. Bài báo năm 1970

**Edgar Frank "Ted" Codd** (1923–2003), nhà toán học người Anh làm việc tại **Phòng thí nghiệm nghiên cứu San Jose của IBM**, công bố bài báo **"A Relational Model of Data for Large Shared Data Banks"** trên tạp chí *Communications of the ACM* tháng 6 năm **1970**.

Ý tưởng cốt lõi: **độc lập dữ liệu (data independence)**. Người dùng chỉ cần biết dữ liệu **là gì** (logic), không cần biết dữ liệu **được lưu trữ như thế nào** (vật lý). Codd đề xuất biểu diễn dữ liệu dưới dạng **quan hệ (relations)** — khái niệm toán học từ **lý thuyết tập hợp**.

## 3. Các khái niệm cơ bản

### 3.1. Định nghĩa toán học

Cho các tập hợp $D_1, D_2, \ldots, D_n$ (gọi là **miền – domains**). Một **quan hệ** $R$ trên các miền này là một **tập con** của tích Descartes:

$$
R \subseteq D_1 \times D_2 \times \cdots \times D_n
$$

Mỗi phần tử của $R$ là một **bộ (tuple)** $(d_1, d_2, \ldots, d_n)$.

### 3.2. Thuật ngữ

| Thuật ngữ toán học | Thuật ngữ thông dụng (SQL) |
|---|---|
| Quan hệ (relation) | Bảng (table) |
| Bộ (tuple) | Dòng (row) |
| Thuộc tính (attribute) | Cột (column) |
| Miền (domain) | Kiểu dữ liệu |
| Bậc (degree) | Số cột |
| Lực lượng (cardinality) | Số dòng |

Vì quan hệ là **tập hợp**, về lý thuyết: các bộ **không có thứ tự** và **không trùng lặp**. (SQL trên thực tế cho phép trùng lặp — đây là một điểm khác biệt mà Codd và các học trò như **C. J. Date** phê phán.)

### 3.3. Khóa

- **Siêu khóa (superkey)**: tập thuộc tính xác định duy nhất mỗi bộ.
- **Khóa ứng viên (candidate key)**: siêu khóa tối thiểu.
- **Khóa chính (primary key)**: khóa ứng viên được chọn.
- **Khóa ngoại (foreign key)**: thuộc tính tham chiếu đến khóa chính của quan hệ khác — đảm bảo **toàn vẹn tham chiếu**.

## 4. Đại số quan hệ

Codd định nghĩa một tập phép toán trên quan hệ, mỗi phép nhận quan hệ và trả về quan hệ (**tính đóng**):

- **Chọn (Selection)** $\sigma$: lọc dòng theo điều kiện. $\sigma_{\text{tuoi} > 20}(\text{SinhVien})$
- **Chiếu (Projection)** $\pi$: chọn cột. $\pi_{\text{ten}, \text{lop}}(\text{SinhVien})$
- **Hợp** $\cup$, **Giao** $\cap$, **Hiệu** $-$: phép toán tập hợp.
- **Tích Descartes** $\times$.
- **Kết nối (Join)** $\bowtie$: $R \bowtie_{\theta} S = \sigma_\theta(R \times S)$. **Kết nối tự nhiên** nối trên các thuộc tính cùng tên.
- **Đổi tên** $\rho$, **Chia** $\div$.

Ví dụ: "Tên các sinh viên học môn Cơ sở dữ liệu":

$$
\pi_{\text{ten}}\left(\text{SinhVien} \bowtie \text{DangKy} \bowtie \sigma_{\text{tenMon} = \text{'CSDL'}}(\text{MonHoc})\right)
$$

SQL tương ứng:

```sql
SELECT sv.ten
FROM SinhVien sv
JOIN DangKy dk ON sv.maSV = dk.maSV
JOIN MonHoc mh ON dk.maMon = mh.maMon
WHERE mh.tenMon = 'CSDL';
```

Codd cũng định nghĩa **phép tính quan hệ (relational calculus)** dựa trên logic vị từ, và chứng minh nó **tương đương** về khả năng biểu diễn với đại số quan hệ (**định lý Codd**, 1972). Một ngôn ngữ có khả năng biểu diễn tương đương được gọi là **đầy đủ quan hệ (relationally complete)**.

Ý nghĩa thực tế: vì truy vấn được biểu diễn **khai báo (declarative)** — nói **cái gì** cần lấy, không nói **cách** lấy — hệ quản trị có thể tự **tối ưu hóa** kế hoạch thực thi (ví dụ: đẩy phép chọn xuống trước phép kết nối để giảm số dòng).

## 5. Chuẩn hóa

Codd đề xuất **chuẩn hóa (normalization)** để loại bỏ **dư thừa** và các **dị thường cập nhật** (insert, update, delete anomalies).

Khái niệm nền tảng là **phụ thuộc hàm (functional dependency)**: $X \to Y$ nghĩa là giá trị của $X$ xác định duy nhất giá trị của $Y$.

- **1NF** (Codd, 1970): mọi thuộc tính chỉ chứa giá trị **nguyên tố** (không có nhóm lặp, không có bảng lồng).
- **2NF** (Codd, 1971): 1NF và mọi thuộc tính không khóa phụ thuộc **đầy đủ** vào khóa chính (không phụ thuộc vào một phần của khóa ghép).
- **3NF** (Codd, 1971): 2NF và không có **phụ thuộc bắc cầu** của thuộc tính không khóa vào khóa.
- **BCNF** (Boyce–Codd, 1974): với mọi phụ thuộc hàm không tầm thường $X \to Y$, $X$ phải là siêu khóa.
- Các dạng chuẩn cao hơn: **4NF** (Fagin, 1977, phụ thuộc đa trị), **5NF** (phụ thuộc kết nối).

Câu nói vui thường được dùng để nhớ 3NF (theo Bill Kent, 1983): mỗi thuộc tính không khóa phải phụ thuộc vào **"the key, the whole key, and nothing but the key"** (khóa, toàn bộ khóa, và không gì khác ngoài khóa).

Trong thực tế kỹ thuật dữ liệu, **kho dữ liệu (data warehouse)** thường cố ý **phi chuẩn hóa** theo **lược đồ hình sao (star schema)** của **Ralph Kimball**, chấp nhận dư thừa để truy vấn phân tích nhanh hơn — đây là sự đánh đổi giữa hệ thống **OLTP** (xử lý giao dịch) và **OLAP** (xử lý phân tích).

## 6. Từ lý thuyết đến thực tế

Ban đầu, IBM khá dè dặt vì đã đầu tư lớn vào IMS. Tuy nhiên:

- **System R** (IBM, 1974–1979): nguyên mẫu đầu tiên, phát triển ngôn ngữ **SEQUEL** của **Donald Chamberlin và Raymond Boyce** (1974), sau đổi tên thành **SQL** vì vấn đề thương hiệu. System R cũng tiên phong trong **tối ưu hóa truy vấn dựa trên chi phí** (Selinger và cộng sự, 1979).
- **Ingres** (UC Berkeley, 1974): do **Michael Stonebraker** và Eugene Wong dẫn dắt, dùng ngôn ngữ QUEL. Stonebraker sau này phát triển **Postgres** (1986) — tiền thân của **PostgreSQL** — và nhận Giải Turing năm 2014.
- **Oracle**: năm **1979**, công ty Relational Software Inc. (do **Larry Ellison**, Bob Miner và Ed Oates sáng lập dựa trên các bài báo công khai về System R) phát hành **Oracle V2** — hệ quản trị cơ sở dữ liệu SQL thương mại đầu tiên.
- IBM phát hành **SQL/DS** (1981) và **DB2** (1983).
- SQL được chuẩn hóa bởi **ANSI** năm **1986** và **ISO** năm 1987.

Codd nhận **Giải thưởng Turing năm 1981**. Năm 1985, ông công bố **12 quy tắc của Codd** (thực ra 13, đánh số từ 0 đến 12) để xác định một hệ thống có thực sự là "quan hệ" hay không, nhằm phản đối việc nhiều nhà cung cấp gắn mác "relational" cho sản phẩm không đáp ứng tiêu chí.

## 7. Giao dịch và ACID

Mô hình quan hệ thường đi kèm với khái niệm **giao dịch (transaction)** đảm bảo các tính chất **ACID** — thuật ngữ do **Theo Härder và Andreas Reuter** đặt ra năm 1983, dựa trên công trình của **Jim Gray** (Giải Turing 1998):

- **Atomicity** (Nguyên tố): giao dịch hoặc thực hiện hoàn toàn, hoặc không gì cả.
- **Consistency** (Nhất quán): đưa CSDL từ trạng thái hợp lệ này sang trạng thái hợp lệ khác.
- **Isolation** (Cô lập): các giao dịch đồng thời không ảnh hưởng lẫn nhau.
- **Durability** (Bền vững): khi đã commit, dữ liệu không mất dù hệ thống gặp sự cố.

## 8. Mô hình quan hệ ngày nay

Hơn 50 năm sau, mô hình quan hệ vẫn thống trị. Làn sóng **NoSQL** (khoảng 2009) — MongoDB, Cassandra, Redis — đề xuất các mô hình thay thế cho quy mô web, dựa trên các ý tưởng như **định lý CAP** (Eric Brewer, 2000; chứng minh bởi Gilbert & Lynch, 2002). Tuy nhiên, nhiều hệ thống sau đó quay lại hỗ trợ SQL (Google **Spanner**, **CockroachDB**, các hệ thống **NewSQL**), và SQL vẫn là ngôn ngữ chung cho các công cụ dữ liệu hiện đại như **Snowflake, BigQuery, Spark SQL, dbt, DuckDB**. Bài báo "What Goes Around Comes Around" của Stonebraker & Hellerstein (2005) và bản cập nhật năm 2024 (Stonebraker & Pavlo) lập luận rằng các mô hình dữ liệu mới thường quay trở lại hội tụ về mô hình quan hệ.

## Tài liệu tham khảo

- Codd, E. F. (1970). A relational model of data for large shared data banks. *Communications of the ACM*, 13(6), 377–387.
- Codd, E. F. (1972). Relational completeness of data base sublanguages. In *Data Base Systems*, Courant Computer Science Symposia Series 6. Prentice-Hall.
- Chamberlin, D. D., & Boyce, R. F. (1974). SEQUEL: A structured English query language. *Proceedings of the 1974 ACM SIGFIDET Workshop*, 249–264.
- Härder, T., & Reuter, A. (1983). Principles of transaction-oriented database recovery. *ACM Computing Surveys*, 15(4), 287–317.
- Stonebraker, M., & Pavlo, A. (2024). What goes around comes around... and around. *ACM SIGMOD Record*, 53(2), 21–37.
- Date, C. J. (2019). *Database Design and Relational Theory* (2nd ed.). Apress.
- Kimball, R., & Ross, M. (2013). *The Data Warehouse Toolkit* (3rd ed.). Wiley.
