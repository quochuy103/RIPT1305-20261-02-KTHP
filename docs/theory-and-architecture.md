# Chủ đề 04: Tích hợp ứng dụng thông qua REST API và cổng thông tin Portal

## 1. Mục tiêu và kiến thức trọng tâm

### 1.1. Application Interface Integration (Tích hợp giao diện ứng dụng)
Application Interface Integration là phương pháp kết nối các hệ thống/ứng dụng độc lập thông qua các giao diện lập trình ứng dụng (API) được định nghĩa rõ ràng, thay vì can thiệp trực tiếp vào mã nguồn nội bộ hay cơ sở dữ liệu của nhau. Mỗi dịch vụ đóng gói logic nghiệp vụ và dữ liệu riêng, chỉ giao tiếp qua hợp đồng (interface/contract) chuẩn hóa.

### 1.2. REST API & JSON
- **REST (Representational State Transfer)**: Kiến trúc thiết kế API dựa trên HTTP, hoạt động theo nguyên lý **Stateless** (mỗi request mang đầy đủ ngữ cảnh để server xử lý, không phụ thuộc session lưu trên server) và coi mọi đối tượng nghiệp vụ là **Resource** (tài nguyên) được định danh qua URI.
- **JSON (JavaScript Object Notation)**: Định dạng trao đổi dữ liệu văn bản nhẹ, dễ đọc với con người và dễ phân tích cú pháp trên mọi ngôn ngữ (hỗ trợ object `{}`, array `[]`, string, number, boolean, null).

### 1.3. HTTP Methods & Endpoint
- **Endpoint**: Đường dẫn URL đại diện cho tài nguyên hoặc hành động trên tài nguyên (ví dụ: `/api/students/:studentId`, `/api/tuitions/:studentId`).
- **Các HTTP Methods phổ biến**:
  - `GET`: Đọc/truy vấn dữ liệu (an toàn, không làm thay đổi trạng thái hệ thống).
  - `POST`: Tạo mới tài nguyên hoặc thực hiện giao dịch nghiệp vụ (ví dụ: tạo sinh viên, thanh toán học phí).
  - `PUT` / `PATCH`: Cập nhật toàn bộ (`PUT`) hoặc một phần (`PATCH`) tài nguyên.
  - `DELETE`: Xóa tài nguyên.

### 1.4. Request / Response & Mã trạng thái HTTP (HTTP Status Codes)
- **HTTP Request**: Gồm Method + URL + Headers (`Content-Type: application/json`, `Accept`) + Body (với `POST`/`PUT`/`PATCH`).
- **HTTP Response**: Gồm Status Code + Headers + Body (JSON kết quả hoặc JSON thông báo lỗi).
- **Các mã trạng thái HTTP sử dụng trong bài toán**:
  - `200 OK`: Yêu cầu thành công, trả về dữ liệu.
  - `201 Created`: Tạo mới tài nguyên thành công (`POST /api/academic/students`).
  - `400 Bad Request`: Dữ liệu đầu vào không hợp lệ (sai định dạng mã SV, thiếu trường bắt buộc, số tiền không hợp lệ).
  - `404 Not Found`: Không tìm thấy tài nguyên (mã SV `SV999` đúng định dạng nhưng chưa có trong CSDL).
  - `409 Conflict`: Xung đột dữ liệu (trùng mã sinh viên hoặc email khi tạo mới).
  - `503 Service Unavailable`: Dịch vụ con (`Academic API` hoặc `Finance API`) tạm ngừng hoạt động hoặc quá thời gian chờ (`Timeout`).

---

## 2. Phân biệt 3 phương thức tích hợp hệ thống

| Tiêu chí | Tích hợp thông qua API (API Integration) | Truy cập trực tiếp CSDL (Direct DB Access) | Tích hợp hiển thị tại Portal (Portal / UI Integration) |
| :--- | :--- | :--- | :--- |
| **Cơ chế** | Giao tiếp qua HTTP/REST API + JSON theo hợp đồng chuẩn. | Ứng dụng ngoài kết nối thẳng vào SQL/NoSQL của hệ thống khác. | Tầng Portal (BFF + Web UI) gọi nhiều API và tổng hợp lên 1 giao diện thống nhất cho người dùng. |
| **Tính đóng gói & bảo mật** | **Cao**: Kiểm soát quyền, validate đầu vào, che giấu cấu trúc bảng CSDL. | **Thấp**: Lộ schema nội bộ, khó kiểm soát quyền và ràng buộc nghiệp vụ. | **Cao** (nếu kết hợp BFF): Người dùng chỉ tương tác qua 1 cổng duy nhất (`:5173` -> `:3000`). |
| **Độ phụ thuộc (Coupling)** | **Lỏng (Loose)**: Đổi CSDL bên trong không làm hỏng client nếu giữ nguyên API. | **Chặt (Tight)**: Đổi tên cột/bảng là hệ thống gọi bị lỗi ngay. | **Trung bình**: Phụ thuộc hợp đồng API của các dịch vụ con; xử lý lỗi từng phần độc lập. |
| **Phạm vi áp dụng trong bài** | `Academic API (:3001)` & `Finance API (:3002)` giao tiếp với `Portal BFF (:3000)`. | Không dùng cho tích hợp liên dịch vụ (`Portal BFF` không đụng vào `academic.db` hay `finance.db`). | `Portal UI (:5173)` hiển thị đồng thời Hồ sơ SV và Học phí trên cùng 1 màn hình. |

---

## 3. Kiến trúc hệ thống & Sơ đồ luồng yêu cầu (Request Flow)

Hệ thống áp dụng mô hình **Database-per-Service** và **BFF Gateway**:
- `Academic API (:3001)` quản lý `academic.db` (SQLite + TypeORM).
- `Finance API (:3002)` quản lý `finance.db` (SQLite + TypeORM).
- `Portal BFF (:3000)` làm cổng giao tiếp duy nhất cho React FE, điều hướng `/api/academic/*` và `/api/finance/*` với timeout `2500ms`.
- `Portal UI (:5173)` dùng React 19 + TypeScript + Tailwind v4 + shadcn/ui + React Router + React Hook Form + Zod + Zustand.

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant UI as Portal UI - React 19 (5173)
    participant BFF as Portal BFF - NestJS (3000)
    participant Acad as Academic API - NestJS (3001)
    participant Fin as Finance API - NestJS (3002)

    User->>UI: Nhập mã SV (VD: SV001) qua React Hook Form + Zod
    UI->>UI: Validate client-side + kiểm tra cache Zustand
    par React chỉ gọi 1 port (3000) với 2 request độc lập
        UI->>BFF: GET /api/academic/students/SV001
        BFF->>Acad: Điều hướng -> GET :3001/api/students/SV001 (timeout 2500ms)
        alt Academic API phản hồi
            Acad-->>BFF: 200 OK / 400 / 404
            BFF-->>UI: Trả kết quả cho Card Hồ sơ SV
        else Academic API tắt / timeout
            Acad--xBFF: Connection Refused / Timeout
            BFF-->>UI: 503 Service Unavailable -> Card 1 báo lỗi dịch vụ
        end
    and
        UI->>BFF: GET /api/finance/tuitions/SV001
        BFF->>Fin: Điều hướng -> GET :3002/api/tuitions/SV001 (timeout 2500ms)
        alt Finance API phản hồi
            Fin-->>BFF: 200 OK / 400 / 404
            BFF-->>UI: Trả kết quả cho Card Học phí
        else Finance API tắt / timeout
            Fin--xBFF: Connection Refused / Timeout
            BFF-->>UI: 503 Service Unavailable -> Card 2 báo "Dữ liệu học phí tạm thời không khả dụng"
        end
    end
```

*(Xem thêm file nguồn sơ đồ tại `docs/images/flow.drawio` và ảnh minh họa Postman trong `docs/images/postman/`).*
