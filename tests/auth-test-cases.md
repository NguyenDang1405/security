# 🧪 Core Authentication Test Cases

Tài liệu này cung cấp các kịch bản kiểm thử (Test Cases) có thể chạy manual bằng Postman hoặc bằng các Script Testing.

## 1. Test Login Success (TC_AUTH_01)
- **Pre-condition**: Tài khoản `test@example.com` đã đăng ký với cấu hình Không 2FA. Mật khẩu `SuperSecure123!`.
- **Action**: Gửi `POST /api/auth/login` với credentials chuẩn xác.
- **Expected Result**: 
  - HTTP `200 OK`.
  - Body trả về mảng `{ success: true, requires2FA: false, token: "ey..." }`.
  - Kiểm tra DB Table `audit_logs` có chèn 1 Object `LOGIN_SUCCESS`.

## 2. Test Login Fail & Lockout (TC_AUTH_02)
- **Pre-condition**: Tài khoản `brutetest@example.com` đã tạo.
- **Action**: Gửi `POST /api/auth/login` với mật khẩu sai `WrongPass123`.
- **Expected Result 1 (Attempt 1-4)**: 
  - HTTP `401 Unauthorized`.
  - Body dội kèm số attempt còn lại.
- **Action 2**: Lặp lại gửi sai đến Attempt 5.
- **Expected Result 2 (Attempt 5)**: 
  - HTTP `429 Too Many Requests`.
  - Body: `{ locked: true, message: "... locked for 15 minutes." }`
  - DB `userModel` field `locked_until` đã update set.

## 3. Test Password Reuse Protection (TC_AUTH_03)
- **Pre-condition**: Login vào một tài khoản có tồn tại. Mật khẩu hiện tại là `Welcome!2026VN`.
- **Action**: Gọi `POST /api/auth/change-password`. Payload set `newPassword` và `confirmPassword` giống hệt `Welcome!2026VN`.
- **Expected Result 1 (Same as Current)**: 
  - HTTP `400 Bad Request`. Lỗi dội `"Mật khẩu mới phải khác mật khẩu hiện tại"`.
- **Action 2**: Thử tạo pass `Secret2027!`, rồi đổi về `Welcome!2026VN` ngay sau đó (Mới rơi vào Rule History 5 lần cũ).
- **Expected Result 2 (Found in History)**:
  - HTTP `400 Bad Request`. Lỗi dội `"Không được tái sử dụng trong 5 pass gần nhất"`.
  
## 4. Test OTP Validation (TC_AUTH_04)
- **Pre-condition**: Account User đã lưu Setup 2FA Key bằng một Code tĩnh trong Test Envs.
- **Action**: Login đúng bước 1. Cầm `pendingToken` gọi `POST /api/auth/login/verify-2fa`.
- **Expected Result 1 (Wrong Token)**: Set token = `"000000"`
  - HTTP `400`. Body báo `"Invalid or expired 2FA code."`
- **Expected Result 2 (Correct Token)**:
  - Gen Token tự động qua library otpauth rồi set. 
  - Gửi Request -> Nhận `200 OK` với Final `JWT Token`.
