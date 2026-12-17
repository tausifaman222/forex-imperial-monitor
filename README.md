# Forex Imperial Maritime — website monitor

Uptime alerts for **[www.foreximperialmaritime.com](https://www.foreximperialmaritime.com)**, the website of
**Forex Imperial Maritime Pvt. Ltd.**, a ship agency and ship chandler based in Haldia, West Bengal, serving
Haldia, Kolkata, Budge Budge, Diamond Harbour, Sagar, Paradip and Dhamra.

The website is hosted on **Netlify** (pages, PDA enquiry form, daily shipping bulletin and email functions).
The domain is registered at **GoDaddy**. This repository checks the site **from outside Netlify**, so the
alert still goes out if Netlify itself has a problem.

## What it checks (every 5 minutes)

| Check | What a failure means |
|---|---|
| Homepage loads and shows the Forex Imperial site | The website is down for visitors |
| `/api/sayings` answers with JSON | Netlify Functions are down: bulletin uploads and PDA emails may fail |
| HTTPS certificate is valid for 10+ more days | Visitors may soon see a security warning |

## Who gets alerted

| Channel | Service | Cost |
|---|---|---|
| Urgent phone push (rings even on silent on most phones) | [ntfy](https://ntfy.sh) app, topic in the `NTFY_TOPIC` secret | Free, no account |
| Email to the operations inbox | [Resend](https://resend.com), key in `RESEND_API_CREDENTIALS` | Free plan |
| WhatsApp (optional) | CallMeBot, if `WA_PHONE` and `CALLMEBOT_APIKEY` are set | Free, personal use |

One message is sent when the site goes down, and one when it is back. Nothing is sent while all is well.

## Files

| File | Purpose |
|---|---|
| `.github/workflows/uptime.yml` | Runs the check every 5 minutes on GitHub Actions (free for public repositories) |
| `monitor/check.mjs` | The check itself and the alert messages |

## Secrets (Settings → Secrets and variables → Actions)

| Name | Value |
|---|---|
| `NTFY_TOPIC` | The private ntfy topic the phones subscribe to |
| `RESEND_API_CREDENTIALS` | The Resend API key (same one used by the website) |
| `ALERT_EMAIL` | `shipping@foreximperialmaritime.com` |
| `WA_PHONE`, `CALLMEBOT_APIKEY` | Optional, for WhatsApp |

No keys or passwords are stored in the files.

## Adding someone to the alerts

Install **ntfy** on their phone, tap **+** and subscribe to the same topic as `NTFY_TOPIC`. Keep the topic
name private: anyone who knows it can read the alerts.

## Testing

In the **Actions** tab, open **Website uptime check** and click **Run workflow**. A green tick means the site
is up. To test an alert, temporarily set `SITE_URL` in the workflow to `https://example.invalid`, run it (phones
ring with "Website alert"), set it back and run again ("Website back to normal").

## Notes

- GitHub can start scheduled runs a few minutes late at busy times.
- The workflow makes a tiny commit about every 45 days, because GitHub pauses schedules in repositories with no
  activity for 60 days.
- Also subscribe to [Netlify status](https://www.netlifystatus.com) for notices about Netlify-wide incidents.

Contact: Md. Abdul Wahid, Director, +91 93780 97171, shipping@foreximperialmaritime.com

Built with love for Imperial by [Tausif](https://geekypmtausif.com) ([LinkedIn](https://www.linkedin.com/in/tausif222)).
