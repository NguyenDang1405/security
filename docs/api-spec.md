# 🔌 API Specification

Đây là thiết kế của các REST API cho Core Authentication Framework.

> Base URL: `http://localhost:3000/api/auth`

---

## 1. Public Routes (Không yêu cầu xác thực)

### `POST /register`
- **Desc**: Tạo tài khoản (Kèm check FR2 Policy). Mặc định Rate Limit: 5 lần/giờ.
- **Body**: `{ "email": "a@b.com", "password": "..." }`

### `POST /login`
- **Desc**: Đăng nhập. FR5 sẽ chặn nếu `locked_until` active.
- **Body**: `{ "email": "a@b.com", "password": "..." }`
- **Response (Auth Normal)**: `{ requires2FA: false, token: "JWT..." }`
- **Response (MFA Enabled)**: `{ requires2FA: true, pendingToken: "..." }`

### `POST /login/verify-2fa`
- **Desc**: Bắn OTP để lấy thẻ JWT chính thức.
- **Body**: `{ "token": "123456", "pendingToken": "JWT-Pending" }`

### `GET /policy`
- **Desc**: Lấy cấu hình Policy về Frontend (FR2).
- **Response**: Trả mảng config các rules mật khẩu chuẩn.

### `GET /tools/generate`
- **Desc**: Sinh mật khẩu mạnh ngẫu nhiên phục vụ FR7.
- **Query**: `?length=20&uppercase=true&symbols=true`

---

## 2. Protected Routes (Yêu cầu `Bearer {JWT}`)

### `GET /profile`
- **Desc**: Lấy thông tin cá nhân.
- **Header**: `Authorization: Bearer <token>`
- **Response**: Trả thông tin email, trạng thái 2FA, lần đăng nhập cuối.

### `PUT /profile`
- **Desc**: Cập nhật thông tin profile cơ bản.
- **Body**: `{ "display_name": "Nguyen A", "email": "new@b.com" }`

### `POST /change-password`
- **Desc**: Đổi mật khẩu có check FR4 Reuse History & FR2 Policy.
- **Body**: `{ "currentPassword": "...", "newPassword": "...", "confirmPassword": "..." }`

### `POST /logout`
- **Desc**: Endpoint đăng xuất cho Frontend.

---

## 3. Quản lý 2FA (Protected Routes)

### `POST /2fa/setup`
- **Desc**: Bật chế độ cấp QR.
- **Response**: Trả secret key và ảnh base64 QR Code. Tính năng CƯA ĐƯỢC KÍCH HOẠT.

### `POST /2fa/verify-setup`
- **Desc**: Verify OTP để CHÍNH THỨC bật cờ 2FA vào DB.
- **Body**: `{ "token": "123456" }`

### `POST /2fa/disable`
- **Desc**: Tắt chức năng 2FA bằng mật mã xác thực cuối.
- **Body**: `{ "token": "123456" }`
