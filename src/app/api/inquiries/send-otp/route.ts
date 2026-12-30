import { NextRequest, NextResponse } from 'next/server';
import { createOtpToken, generateOtpCode, normalizeEmail, sendOtpEmail } from '@/lib/otp';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    email?: string;
    customerName?: string;
    address?: string;
    pincode?: string;
    articleNumber?: string;
    articleTitle?: string;
    size?: string;
  };

  const email = normalizeEmail(body.email || '');
  const customerName = (body.customerName || '').trim();
  const address = (body.address || '').trim();
  const pincode = (body.pincode || '').trim();

  if (!customerName || !address || !pincode || !email) {
    return NextResponse.json(
      { error: 'Name, address, PIN code, and email ID are required.' },
      { status: 400 }
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (!/^\d{6}$/.test(pincode)) {
    return NextResponse.json({ error: 'Please enter a valid 6-digit PIN code.' }, { status: 400 });
  }

  const otp = generateOtpCode();
  try {
    await sendOtpEmail({
      to: email,
      customerName,
      otp,
      articleNumber: (body.articleNumber || '').trim() || 'Item',
      articleTitle: (body.articleTitle || '').trim() || 'BOMBAY NX Product',
      size: (body.size || '').trim() || undefined,
    });
  } catch (err) {
    console.error('OTP email send failed:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Could not send OTP email: ${err.message}`
            : 'Could not send OTP email. Please try again.',
      },
      { status: 500 }
    );
  }

  const { token } = createOtpToken(email, otp);
  return NextResponse.json({ ok: true, otpToken: token, expiresInSeconds: 600 });
}
