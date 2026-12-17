// Checks the website from outside Netlify and sends a phone push (ntfy), an email (Resend) and, if set up, a WhatsApp (CallMeBot)
// when it goes down, and again when it is back. Runs on GitHub Actions every 5 minutes.
// The job fails while the site is down; comparing with the previous run tells us when the state changed.
import tls from "node:tls";

const SITE = process.env.SITE_URL || "https://www.foreximperialmaritime.com";
const host = new URL(SITE).hostname;
const timeout = (ms) => AbortSignal.timeout(ms);

async function check() {
  const problems = [];
  // 1. homepage loads with the right content
  try {
    const r = await fetch(SITE + "/", { signal: timeout(20000), redirect: "follow" });
    const html = await r.text();
    if (!r.ok) problems.push(`Homepage answered HTTP ${r.status}`);
    else if (!/Forex Imperial/i.test(html)) problems.push("Homepage loaded but does not look like the Forex Imperial site");
  } catch (e) { problems.push(`Homepage did not load (${e.name === "TimeoutError" ? "no answer in 20 s" : e.message})`); }
  // 2. Netlify functions (bulletin, sayings, PDA emails)
  try {
    const r = await fetch(SITE + "/api/sayings", { signal: timeout(20000) });
    if (!r.ok || !/json/.test(r.headers.get("content-type") || "")) problems.push(`Website functions not answering (HTTP ${r.status}): bulletin uploads and PDA emails may fail`);
  } catch (e) { problems.push("Website functions did not answer: bulletin uploads and PDA emails may fail"); }
  // 3. HTTPS certificate
  try {
    const days = await new Promise((res, rej) => {
      const s = tls.connect({ host, port: 443, servername: host, timeout: 15000 }, () => {
        const c = s.getPeerCertificate(); s.end();
        res(Math.floor((new Date(c.valid_to) - Date.now()) / 864e5));
      });
      s.on("error", rej); s.on("timeout", () => { s.destroy(); rej(new Error("timeout")); });
    });
    if (days < 10) problems.push(`HTTPS certificate expires in ${days} days`);
  } catch (e) { problems.push(`HTTPS certificate problem (${e.code || e.message})`); }
  return problems;
}

async function previousRunFailed() {
  const repo = process.env.GITHUB_REPOSITORY, token = process.env.GITHUB_TOKEN, runId = process.env.GITHUB_RUN_ID;
  if (!repo || !token) return false;
  const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/uptime.yml/runs?status=completed&per_page=5`, {
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" }, signal: timeout(15000) });
  if (!r.ok) return false;
  const prev = (await r.json()).workflow_runs.find((w) => String(w.id) !== String(runId));
  return prev ? prev.conclusion === "failure" : false;
}

async function whatsapp(text) {
  const { WA_PHONE: phone, CALLMEBOT_APIKEY: key } = process.env;
  if (!phone || !key) return console.log("WhatsApp not set up (WA_PHONE / CALLMEBOT_APIKEY)");
  const u = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(key)}`;
  const r = await fetch(u, { signal: timeout(20000) }).catch((e) => ({ ok: false, status: e.message }));
  console.log("WhatsApp:", r.status);
}
// ntfy: free phone push alerts (ntfy app on Android/iPhone), no account needed. Urgent priority makes it ring.
async function push(title, text, urgent) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return console.log("Push not set up (NTFY_TOPIC)");
  const r = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: "POST", signal: timeout(20000),
    headers: { Title: title, Priority: urgent ? "urgent" : "default", Tags: urgent ? "rotating_light" : "white_check_mark", Click: SITE },
    body: text.replace(/\*/g, "") }).catch((e) => ({ ok: false, status: e.message }));
  console.log("Push:", r.status);
}
async function email(subject, text) {
  const key = process.env.RESEND_API_CREDENTIALS, to = process.env.ALERT_EMAIL || "shipping@foreximperialmaritime.com";
  if (!key) return console.log("Email not set up (RESEND_API_CREDENTIALS)");
  const r = await fetch("https://api.resend.com/emails", { method: "POST", signal: timeout(20000),
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: "Website monitor <onboarding@resend.dev>", to: [to], subject, text }) }).catch((e) => ({ ok: false, status: e.message }));
  console.log("Email:", r.status);
}

const when = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date()) + " IST";
const problems = await check();
const wasDown = await previousRunFailed();

if (problems.length) {
  console.log("DOWN:", problems);
  if (!wasDown) {
    const text = `*Website alert: foreximperialmaritime.com*\n${when}\n\n${problems.map((p) => "• " + p).join("\n")}\n\nChecked from outside Netlify. Netlify status: https://www.netlifystatus.com\nYou will get another message when it is back.`;
    await push("Website alert: foreximperialmaritime.com", text, true);
    await whatsapp(text);
    await email("Website alert: foreximperialmaritime.com has a problem", text.replace(/\*/g, ""));
  }
  process.exit(1);
} else {
  console.log("UP");
  if (wasDown) {
    const text = `*Website back to normal: foreximperialmaritime.com*\n${when}\nHomepage, website functions and HTTPS all OK.`;
    await push("Website back to normal", text, false);
    await whatsapp(text);
    await email("Website back to normal: foreximperialmaritime.com", text.replace(/\*/g, ""));
  }
}
