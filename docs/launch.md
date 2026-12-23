# Launching the site

Everything below is a one-time setup. Nothing here needs code changes.

## 1. The forms → core@avaraintelligence.com and a Google Sheet (10 minutes)

Do this signed in to Google as **core@avaraintelligence.com**, so the sheet and the emails belong to that account.

1. Go to sheets.new and name the sheet "Avara website enquiries".
2. **Extensions → Apps Script**. Delete what's there, paste all of `ops/enquiry-to-sheet.gs`, save.
3. **Project Settings (the gear) → Script properties → Add**: `SECRET`, with a long random value
   (make one with `openssl rand -hex 24`). Keep it: Vercel needs the same one.
4. Back in the editor, pick **sendTest** at the top and press **Run**. Allow the permissions it asks for.
   A test email should reach core@ and a test row should appear in the sheet.
5. **Deploy → New deployment → Web app**. Execute as **Me**, access **Anyone**. Deploy and copy the URL ending in `/exec`.

If "Anyone" is missing, the Workspace admin has to allow sharing outside the organisation for Drive.

Every enquiry is emailed to core@ and added to the sheet: pilots on a `pilot` tab, brief requests on a `brief` tab.
To email other people too, add a `NOTIFY` script property with every address, comma-separated.

**The 90-day promise.** The privacy page says enquiries are deleted within 90 days. In the editor, pick **startCleanup**
and press **Run** once, and allow the extra Gmail permission. Every night after that, older rows are deleted from the sheet
and the notification emails are binned. It never touches other emails or your replies, so delete those yourself if they
repeat someone's details. If you change `KEEP_DAYS`, change `/privacy` too.

After changing the script later: **Deploy → Manage deployments → Edit → New version**. The URL stays the same.

If a request can't be delivered, the visitor sees a link that opens an email to core@ with their answers filled in.

## 2. Hosting on Vercel (15 minutes)

1. vercel.com → **Add New → Project** → import `ishaan-chadha1/avara-landing`. Framework: Next.js, no other settings.
2. **Settings → Environment Variables** (Production):

| Name | Value |
|---|---|
| `ENQUIRY_WEBHOOK_URL` | the `/exec` URL from step 1 |
| `ENQUIRY_WEBHOOK_SECRET` | the same `SECRET` |
| `NEXT_PUBLIC_SITE_URL` | `https://avaraintelligence.com` (no trailing slash) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | e.g. `9198xxxxxxxx`, or leave empty to hide the WhatsApp buttons |

3. **Analytics** tab → Enable Web Analytics (free). Page views appear on their own; the custom events
   (chapters reached, drawer opened, pilot submitted, WhatsApp clicks, exhibits opened) need the Pro plan.
4. **Settings → Domains** → add your domain and follow the DNS instructions.
5. Redeploy once after adding the variables (they are read at build time).

## 3. Check it (5 minutes)

- Paste the address into a WhatsApp chat to yourself: the preview should show the prism image.
- Submit the pilot form once with your own details: a row should appear and the email arrive.
- Open it on your phone, plugged in (Low Power Mode caps animation at 30fps).

## Before you change the copy

`README.md` lists where each section's words live. Keep `framer-motion` at 14.14.0.
