import nodemailer from "nodemailer";
import { env } from "../config/env.js";

export const isEmailConfigured = () =>
  Boolean(
    env.smtpHost &&
      env.smtpUser &&
      env.smtpPass &&
      !env.smtpUser.includes("your_email") &&
      !env.smtpPass.includes("your_app_password")
  );

const createTransporter = () =>
  nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      configured: false,
      reason:
        "SMTP email credentials are not configured in backend/.env (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM).",
    };
  }

  const transporter = createTransporter();

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#141417;color:#FDFBF7;border-radius:16px;overflow:hidden;border:1px solid #C9951F;">
      <div style="padding:28px;background:#0D0D0F;text-align:center;border-bottom:1px solid rgba(244,201,93,0.25);">
        <h1 style="margin:0;color:#F4C95D;font-size:26px;letter-spacing:1px;">DineFlow</h1>
        <p style="margin:6px 0 0;color:#ECE1CD;font-size:12px;letter-spacing:2px;text-transform:uppercase;">Password Reset Request</p>
      </div>
      <div style="padding:28px;line-height:1.6;">
        <p style="margin-top:0;">Hello <strong>${name}</strong>,</p>
        <p>We received a request to reset the password for your DineFlow account. Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.</p>
        <div style="text-align:center;margin:28px 0;">
          <a href="${resetUrl}" style="display:inline-block;padding:12px 28px;border-radius:999px;background:linear-gradient(90deg,#F4C95D,#EA580C);color:#0D0D0F;font-weight:bold;text-decoration:none;">
            Reset Password
          </a>
        </div>
        <p style="font-size:13px;color:#ECE1CD;">If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.</p>
        <p style="font-size:11px;color:#999;word-break:break-all;margin-top:20px;">Direct link: ${resetUrl}</p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: env.emailFrom,
    to,
    subject: "Reset your DineFlow password",
    html,
    text: `Hello ${name},\n\nReset your DineFlow password using the link below (valid for 15 minutes):\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
  });

  return {
    sent: true,
    configured: true,
  };
};
