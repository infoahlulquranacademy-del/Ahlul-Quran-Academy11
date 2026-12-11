import { Resend } from 'resend';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface ContactEmailResult {
  configured: boolean;
  adminSent: boolean;
  visitorSent: boolean;
  error?: string;
}

export async function sendContactEmails(input: {
  name: string;
  email: string;
  message: string;
}): Promise<ContactEmailResult> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return {
      configured: false,
      adminSent: false,
      visitorSent: false,
      error: 'RESEND_API_KEY is not configured in server environment.',
    };
  }

  const fromEmail =
    (process.env.RESEND_FROM_EMAIL || '').trim() ||
    'Ahlul Quran Academy <onboarding@resend.dev>';
  const academyAdminEmail =
    (process.env.OWNER_EMAIL || 'info.ahlulquranacademy@gmail.com').trim();

  const resend = new Resend(apiKey);
  const safeName = escapeHtml(input.name);
  const safeEmail = escapeHtml(input.email);
  const safeMessage = escapeHtml(input.message).replace(/\n/g, '<br/>');
  const submittedAt = new Date().toUTCString();

  let adminSent = false;
  let visitorSent = false;
  let lastError = '';

  try {
    const adminResp = await resend.emails.send({
      from: fromEmail,
      to: [academyAdminEmail],
      replyTo: input.email,
      subject: `New Contact Inquiry from ${input.name} — Ahlul Quran Academy`,
      html: `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d6e0f0;border-radius:14px;overflow:hidden;background:#ffffff;">
          <div style="background:#0b1b3d;padding:20px 24px;border-bottom:4px solid #d4a437;color:#ffffff;">
            <h2 style="margin:0;font-size:20px;">Ahlul Quran Academy — New Contact Message</h2>
            <p style="margin:6px 0 0;font-size:12px;color:#d4a437;">Submitted on ${escapeHtml(submittedAt)}</p>
          </div>
          <div style="padding:24px;color:#1d2b53;line-height:1.6;">
            <p style="margin:0 0 10px;"><strong>Sender Name:</strong> ${safeName}</p>
            <p style="margin:0 0 14px;"><strong>Sender Email:</strong> <a href="mailto:${safeEmail}" style="color:#0b1b3d;">${safeEmail}</a></p>
            <div style="background:#f8fafd;border:1px solid #e2e8f5;border-left:4px solid #d4a437;border-radius:8px;padding:14px 16px;">
              <p style="margin:0 0 6px;font-size:12px;font-weight:bold;color:#6b7c9c;text-transform:uppercase;">Message</p>
              <div style="font-size:14px;color:#0b1b3d;">${safeMessage}</div>
            </div>
            <p style="margin:18px 0 0;font-size:12px;color:#6b7c9c;">You can reply directly to this email or review and mark it read inside your Admin Panel &gt; Contact Messages.</p>
          </div>
        </div>
      `,
    });
    if (!adminResp.error) {
      adminSent = true;
    } else {
      lastError = adminResp.error.message;
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
  }

  try {
    const visitorResp = await resend.emails.send({
      from: fromEmail,
      to: [input.email],
      replyTo: academyAdminEmail,
      subject: 'Thank You for Contacting Ahlul Quran Academy',
      html: `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d6e0f0;border-radius:14px;overflow:hidden;background:#ffffff;">
          <div style="background:#0b1b3d;padding:22px 24px;border-bottom:4px solid #d4a437;color:#ffffff;">
            <h2 style="margin:0;font-size:20px;">Assalamu Alaikum ${safeName},</h2>
            <p style="margin:6px 0 0;font-size:13px;color:#f3d279;">We have received your message at Ahlul Quran Academy.</p>
          </div>
          <div style="padding:24px;color:#1d2b53;line-height:1.65;">
            <p style="margin:0 0 14px;">Thank you for reaching out to us. Our academy team has received your inquiry and will reply to you shortly, InshaAllah.</p>
            <div style="background:#f8fafd;border:1px solid #e2e8f5;border-left:4px solid #0b1b3d;border-radius:8px;padding:14px 16px;margin-bottom:16px;">
              <p style="margin:0 0 6px;font-size:12px;font-weight:bold;color:#6b7c9c;text-transform:uppercase;">Your Submitted Message</p>
              <div style="font-size:14px;color:#0b1b3d;">${safeMessage}</div>
            </div>
            <p style="margin:0;font-size:13px;color:#4a6484;">
              <strong>Ahlul Quran Academy</strong><br/>
              Khanna Rd, Sadiqabad, Rawalpindi, 46300, Pakistan<br/>
              Phone / WhatsApp: +92 311 1137113 · Email: ${escapeHtml(academyAdminEmail)}
            </p>
          </div>
        </div>
      `,
    });
    if (!visitorResp.error) {
      visitorSent = true;
    } else if (!lastError) {
      lastError = visitorResp.error.message;
    }
  } catch (err) {
    if (!lastError) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  return {
    configured: true,
    adminSent,
    visitorSent,
    ...(lastError ? { error: lastError } : {}),
  };
}
