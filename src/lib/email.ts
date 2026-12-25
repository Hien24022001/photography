import { env } from "@/lib/env";

export type EmailResult = { ok: true } | { ok: false; reason: string };

export function isEmailConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

/** Sends a plain-text email through Resend's HTTP API. Never throws. */
export async function sendEmail(message: {
  to: string;
  subject: string;
  text: string;
}): Promise<EmailResult> {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return { ok: false, reason: "Email sending is not configured." };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      // Status only: the response body may echo the recipient or key details.
      console.error(`Email provider rejected the message (HTTP ${res.status}).`);
      return { ok: false, reason: `The email provider returned ${res.status}.` };
    }
    return { ok: true };
  } catch (err) {
    console.error("Email send failed:", err);
    return { ok: false, reason: "Could not reach the email provider." };
  }
}

/** The message a new client receives with their temporary login. */
export function welcomeEmail(origin: string, email: string, password: string) {
  return {
    to: email,
    subject: "Your photo gallery login",
    text: [
      "Hello,",
      "",
      "Your photo gallery is ready.",
      "",
      `Sign in at: ${origin}/login`,
      `Email: ${email}`,
      `Temporary password: ${password}`,
      "",
      "You'll be asked to choose your own password the first time you sign in.",
    ].join("\n"),
  };
}
