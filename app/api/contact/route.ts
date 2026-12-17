import nodemailer from "nodemailer";

const attempts = new Map<string, number[]>();
const reply = (message: string, status: number) =>
  Response.json({ message }, { status });
export async function POST(req: Request) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    (req.headers.get("origin") &&
      !["http://", "https://"].some(
        (s) => s + req.headers.get("host") === req.headers.get("origin"),
      ) &&
      process.env.SITE_URL !== req.headers.get("origin"))
  )
    return reply("Invalid request.", 403);
  const key =
    process.env.TRUST_PROXY === "true"
      ? req.headers.get("x-real-ip") || "shared"
      : "shared";
  const now = Date.now();
  const recent = (attempts.get(key) || []).filter((n) => now - n < 60000);
  if (recent.length >= 6)
    return reply("Please wait a minute and try again.", 429);
  if (attempts.size > 5000) attempts.clear();
  attempts.set(key, [...recent, now]);
  const reader = req.body?.getReader();
  let body = "";
  const decoder = new TextDecoder();
  if (reader)
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      body += decoder.decode(value, { stream: true });
      if (body.length > 24000) return reply("Message too large.", 413);
    }
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return reply("Invalid request.", 400);
  }
  if (
    !data ||
    data.website ||
    ["Name", "Email", "Subject", "Message"].some(
      (k) =>
        typeof data[k] !== "string" ||
        !data[k].trim() ||
        data[k].length > (k === "Message" ? 4000 : 150) ||
        (k !== "Message" && /[\r\n]/.test(data[k])),
    ) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.Email)
  )
    return reply("Check the fields and enter a valid email address.", 400);
  const { RESEND_API_KEY, CONTACT_FROM, CONTACT_TO } = process.env;
  const { GOOGLE_APP_PASSWORD } = process.env;
  if (GOOGLE_APP_PASSWORD && CONTACT_FROM && CONTACT_TO) {
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: CONTACT_FROM, pass: GOOGLE_APP_PASSWORD },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 15000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    try {
      await transport.sendMail({
        from: CONTACT_FROM,
        to: CONTACT_TO,
        replyTo: { name: "", address: data.Email },
        subject: "Portfolio inquiry: " + data.Subject,
        text: data.Name + " <" + data.Email + ">\n\n" + data.Message,
      });
      return reply("Thank you. The email service accepted your message.", 200);
    } catch {
      return reply("Could not confirm submission. Please try again later.", 502);
    }
  }
  if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO)
    return reply(
      "Email delivery is not configured. Your message was not sent.",
      503,
    );
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO],
        reply_to: data.Email,
        subject: "Portfolio inquiry: " + data.Subject,
        text: data.Name + " <" + data.Email + ">\n\n" + data.Message,
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (result.ok && (await result.json()).id)
      return reply("Thank you. The email service accepted your message.", 200);
  } catch {}
  return reply("Could not confirm submission. Please try again later.", 502);
}
