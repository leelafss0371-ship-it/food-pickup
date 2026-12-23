const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

async function sendAdminOtpEmail(email, otpCode) {
  const mailer = getTransporter();
  const subject = `India Mart USA Admin Login OTP: ${otpCode}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background: #321219; color: #F2DFB4; padding: 20px; text-align: center;">
        <h2 style="margin: 0;">INDIA MART USA</h2>
        <p style="margin: 4px 0 0; font-size: 12px; letter-spacing: 1px;">ADMIN PORTAL SECURITY</p>
      </div>
      <div style="padding: 24px; color: #1f2937;">
        <p>Your one-time verification code to sign in to the India Mart Admin Portal is:</p>
        <div style="background: #FAF7F2; border: 1px dashed #321219; border-radius: 8px; padding: 16px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #321219;">
          ${otpCode}
        </div>
        <p style="margin-top: 16px; font-size: 13px; color: #6b7280;">
          This code expires in 10 minutes. Once verified, your admin session remains valid for 3 days.
        </p>
      </div>
    </div>
  `;

  if (mailer) {
    await mailer.sendMail({
      from: env.smtp.from,
      to: email,
      subject,
      html,
    });
    return { delivered: true };
  }

  console.log(`\n[ADMIN EMAIL OTP] To: ${email} | Code: ${otpCode}\n`);
  return { delivered: false, devOtp: env.isDev ? otpCode : undefined };
}

module.exports = { sendAdminOtpEmail };
