/**
 * attackLabController.js
 * Specialized controller for simulating security attacks for educational purposes.
 */

const User = require('../models/userModel');
const { v4: uuidv4 } = require('uuid');
const { comparePassword } = require('../utils/hash');
const { sendSecurityAlert } = require('../services/emailService');

/**
 * Simulate Brute Force Attack
 * Rapidly attempts multiple passwords for a single email
 */
exports.simulateBruteForce = async (req, res) => {
  const { email, passwordList } = req.body;
  if (!email || !passwordList || !Array.isArray(passwordList)) {
    return res.status(400).json({ success: false, message: 'Email and password list are required.' });
  }

  const results = [];
  const user = User.findByEmail(email.toLowerCase());
  
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found for simulation.' });
  }

  // Iterate through common passwords
  let count = 0;
  for (const pwd of passwordList) {
    count++;
    const isValid = await comparePassword(pwd, user.password_hash);
    
    if (isValid) {
      results.push({ password: pwd, status: 'CRACKED', color: 'red' });
      User.resetLoginAttempts(email.toLowerCase());
      User.createAlert(uuidv4(), user.id, 'BRUTE_FORCE', 'CRITICAL', req.ip, `Phát hiện bẻ khóa mật khẩu thành công: ${pwd}`);
      
      // Real-world Impact
      User.revokeAllSessions(user.id);
      sendSecurityAlert(user.email, {
        type: 'ACCOUNT_LOCKED',
        details: '⚠️ CẢNH BÁO: Tài khoản của bạn vừa bị bẻ khóa mật khẩu qua Brute Force! Hệ thống đã tự động đăng xuất tất cả thiết bị để bảo vệ bạn.',
        ip: req.ip,
        device: 'Unknown Attacker'
      }).catch(() => {});
      
      break; 
    } else {
      results.push({ password: pwd, status: 'FAILED', color: 'gray' });
      // Actually record the failure to trigger lockout
      User.recordFailedAttempt(uuidv4(), email.toLowerCase());
      
      const attempts = User.getLoginAttempts(email.toLowerCase());
      if (attempts && attempts.attempt_count >= 5) {
        results[results.length - 1].status = 'LOCKED';
        break;
      }
    }
  }

  return res.json({
    success: true,
    target: email,
    attempts: results.length,
    results,
    cracked: results.some(r => r.status === 'CRACKED'),
    explanation: 'Tấn công Brute Force thử nghiệm hàng nghìn tổ hợp mật khẩu cho đến khi tìm thấy mật khẩu đúng.'
  });
};

/**
 * Simulate Credential Stuffing
 * Attempts a single leaked password against multiple "known" emails
 */
exports.simulateCredentialStuffing = async (req, res) => {
  const { leakedPassword, targetEmails } = req.body;
  if (!leakedPassword || !targetEmails || !Array.isArray(targetEmails)) {
    return res.status(400).json({ success: false, message: 'Leaked password and target emails are required.' });
  }

  const results = [];
  for (const email of targetEmails) {
    const user = User.findByEmail(email.toLowerCase());
    if (user) {
      const isValid = await comparePassword(leakedPassword, user.password_hash);
      if (isValid) {
        results.push({ email, status: 'SUCCESS (REUSED)', color: 'red' });
        User.createAlert(uuidv4(), user.id, 'CREDENTIAL_STUFFING', 'CRITICAL', req.ip, `Phát hiện sử dụng mật khẩu bị lộ từ Breach database.`);
        
        // Real-world Impact
        User.revokeAllSessions(user.id);
        sendSecurityAlert(user.email, {
            type: 'UNUSUAL_LOGIN',
            details: '⚠️ PHÁT HIỆN RÒ RỈ: Mật khẩu bạn đang dùng đã bị lộ trong một vụ Breach dữ liệu lớn. Hệ thống đã đăng xuất bạn để bắt buộc đổi mật khẩu.',
            ip: req.ip,
            device: 'Credential Stuffing Bot'
        }).catch(() => {});
      } else {
        results.push({ email, status: 'FAILED (UNIQUE)', color: 'green' });
      }
    } else {
      results.push({ email, status: 'NOT FOUND', color: 'gray' });
    }
  }

  return res.json({
    success: true,
    leakedPassword,
    results,
    reusedCount: results.filter(r => r.status.includes('REUSED')).length,
    explanation: 'Credential Stuffing tận dụng việc người dùng dùng chung một mật khẩu cho nhiều dịch vụ.'
  });
};

/**
 * Simulate Session Hijack
 * Demonstrates how stealing an HTTP-only cookie or session token allows access
 */
exports.simulateSessionHijack = (req, res) => {
  const { userId } = req.body;
  
  // For demo: if 'admin-id' is passed, find the admin user
  let user;
  if (userId === 'admin-id' || userId === 'admin') {
    user = User.findByEmail('admin@local.test');
  } else {
    user = User.findById(userId);
  }

  if (!user) {
    // If still no user, pick the first one from DB for simulation consistency
    const allUsers = User.listAll ? User.listAll() : [];
    user = allUsers[0] || { id: 'dummy', email: 'victim@example.com', token_version: 1 };
  }

  // Generate a fake "captured" session
  const fakeToken = require('jsonwebtoken').sign(
    { id: user.id || user.id, email: user.email, tokenVersion: user.token_version },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: '1h' }
  );

  // Real-world Impact: Record the hijack attempt to trigger future 2FA
  if (user && user.id !== 'dummy') {
      User.createAlert(uuidv4(), user.id, 'SESSION_HIJACK', 'CRITICAL', req.ip, 'Phát hiện nỗ lực chiếm đoạt Session Token (Simulated)');
      // For hijack simulation, we don't revoke session immediately 
      // because we want the user to see the "Access" working first.
  }

  return res.json({
    success: true,
    capturedToken: fakeToken,
    capturedUser: user.email,
    risk: 'EXTREME',
    mitigation: 'Sử dụng HTTPS, Secure Cookies, và Flag HttpOnly giúp ngăn chặn tấn công này.',
    explanation: 'Kẻ tấn công đánh cắp token của bạn (qua XSS hoặc sniffing) và có thể giả mạo bạn mà không cần mật khẩu.'
  });
};
