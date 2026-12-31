import crypto from 'crypto';
import nodemailer from 'nodemailer';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

function getOtpSecret(): string {
  return (
    process.env.OTP_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SMTP_APP_PASSWORD ||
    'bombaynx-otp-local-secret'
  );
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

function hashOtp(email: string, otp: string, exp: number): string {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(`${normalizeEmail(email)}:${otp}:${exp}`)
    .digest('hex');
}

export function createOtpToken(email: string, otp: string): { token: string; exp: number } {
  const exp = Date.now() + OTP_TTL_MS;
  const normalized = normalizeEmail(email);
  const hash = hashOtp(normalized, otp, exp);
  const payload = Buffer.from(JSON.stringify({ e: normalized, exp, h: hash })).toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getOtpSecret())
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, exp };
}

export function verifyOtpToken(
  token: string,
  email: string,
  otpInput: string
): { valid: boolean; reason?: string } {
  if (!token || !email || !otpInput) {
    return { valid: false, reason: 'OTP and email are required.' };
  }
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false, reason: 'Invalid OTP session.' };

  const [payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getOtpSecret())
    .update(payloadB64)
    .digest('base64url');

  if (sig.length !== expectedSig.length) {
    return { valid: false, reason: 'Invalid OTP session.' };
  }
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return { valid: false, reason: 'Invalid OTP session.' };
  }

  let payload: { e: string; exp: number; h: string };
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
  } catch {
    return { valid: false, reason: 'Invalid OTP session.' };
  }

  if (Date.now() > payload.exp) {
    return { valid: false, reason: 'OTP has expired. Please request a new OTP.' };
  }
  if (payload.e !== normalizeEmail(email)) {
    return { valid: false, reason: 'Email does not match the OTP requested.' };
  }

  const candidateHash = hashOtp(email, otpInput.trim(), payload.exp);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(payload.h, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'Incorrect OTP. Please check your email and try again.' };
  }

  return { valid: true };
}

/**
 * Issues a signed 10-minute "verified email" token after a successful OTP check,
 * so the same email can inquire about multiple products without re-entering OTP.
 */
export function createVerifiedEmailToken(email: string): {
  token: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + OTP_TTL_MS;
  const normalized = normalizeEmail(email);
  const payload = Buffer.from(
    JSON.stringify({ e: normalized, exp: expiresAt, v: 1 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getOtpSecret())
    .update(`verified:${payload}`)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

export function verifyEmailSessionToken(
  token: string,
  email: string
): { valid: boolean; expiresAt?: number; reason?: string } {
  if (!token || !email) return { valid: false, reason: 'Verification expired.' };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false, reason: 'Invalid verification session.' };

  const [payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getOtpSecret())
    .update(`verified:${payloadB64}`)
    .digest('base64url');

  if (
    sig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))
  ) {
    return { valid: false, reason: 'Invalid verification session.' };
  }

  let payload: { e: string; exp: number; v?: number };
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
  } catch {
    return { valid: false, reason: 'Invalid verification session.' };
  }

  if (Date.now() > payload.exp) {
    return { valid: false, reason: 'Verification expired (10 min limit). Please request a new OTP.' };
  }
  if (payload.e !== normalizeEmail(email)) {
    return { valid: false, reason: 'Email changed. Please verify with a new OTP.' };
  }
  return { valid: true, expiresAt: payload.exp };
}

export async function sendOtpEmail(params: {
  to: string;
  customerName: string;
  otp: string;
  articleNumber: string;
  articleTitle: string;
  size?: string;
}) {
  const smtpEmail = (process.env.SMTP_EMAIL || '').trim();
  const smtpPass = (process.env.SMTP_APP_PASSWORD || '').replace(/\s+/g, '');

  if (!smtpEmail || !smtpPass) {
    throw new Error('Email SMTP credentials are not configured on the server.');
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: smtpEmail,
      pass: smtpPass,
    },
  });

  const safeName = params.customerName.replace(/[<>]/g, '');
  const sizeLine = params.size ? ` (Size: ${params.size})` : '';

  await transporter.sendMail({
    from: `"BOMBAY NX Wardha" <${smtpEmail}>`,
    to: params.to,
    subject: `${params.otp} is your BOMBAY NX Verification OTP`,
    text: `Hello ${safeName},\n\nYour OTP for inquiring about Article #${params.articleNumber} (${params.articleTitle})${sizeLine} is:\n\n${params.otp}\n\nThis code is valid for 10 minutes.\n\n— BOMBAY NX, Bade Chowk, Main Road, Wardha`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #FAFAFA; padding: 28px; border: 1px solid #E5E7EB; border-radius: 16px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <p style="margin: 0; font-size: 11px; letter-spacing: 0.22em; color: #8C6A4A; text-transform: uppercase; font-weight: 700;">Since 1995 • Wardha</p>
          <h1 style="margin: 6px 0 0; font-size: 24px; color: #1F2937; letter-spacing: 0.14em;">BOMBAY NX</h1>
          <p style="margin: 4px 0 0; font-size: 12px; color: #6B7280;">Exclusive Men's Wear Collection</p>
        </div>
        <div style="background: #FFFFFF; border: 1px solid #E5E7EB; border-radius: 12px; padding: 24px; text-align: center;">
          <p style="margin: 0 0 8px; font-size: 14px; color: #1F2937;">Hello <strong>${safeName}</strong>,</p>
          <p style="margin: 0 0 18px; font-size: 13px; color: #6B7280; line-height: 1.5;">
            Enter this one-time password to verify your email for<br/>
            <strong style="color: #1F2937;">Article #${params.articleNumber} — ${params.articleTitle}${sizeLine}</strong>
          </p>
          <div style="display: inline-block; padding: 14px 28px; background: #F5F1EB; border: 1px solid #8C6A4A; border-radius: 12px; font-size: 30px; font-weight: 800; letter-spacing: 0.3em; color: #1F2937; margin-bottom: 16px;">
            ${params.otp}
          </div>
          <p style="margin: 0; font-size: 12px; color: #6B7280;">Valid for <strong>10 minutes</strong>. Do not share this code with anyone.</p>
        </div>
        <p style="margin: 18px 0 0; text-align: center; font-size: 11px; color: #6B7280;">
          Bade Chowk, Main Road, Wardha, Maharashtra - 442001
        </p>
      </div>
    `,
  });
}
