# Tecno Zone Discovery

LinkedIn roadmap opt-in, questionnaire and playbook payment flow for SAK Coaching. Two static pages plus one Vercel serverless function.

```
index.html        opt-in form -> questionnaire (32 questions) -> payment proof via WhatsApp
discovery.html    thank-you page with video and booking button
api/subscribe.js  adds the visitor to your email list (Brevo or MailerLite)
```

## Deploy on Vercel (required: GitHub Pages cannot run `api/subscribe.js`)

1. Push this folder to GitHub.
2. In Vercel: Add New > Project > import the repo. Framework preset **Other**, no build command.
3. Add environment variables (Project > Settings > Environment Variables), then **redeploy**:

| Provider | Variables |
|---|---|
| Brevo | `BREVO_API_KEY`, `BREVO_LIST_LINKEDIN` (list ID, a number), optional `BREVO_LIST_STRENGTHMAP` |
| MailerLite | `MAILERLITE_API_KEY`, `MAILERLITE_GROUP_LINKEDIN` (group ID), optional `MAILERLITE_GROUP_STRENGTHMAP` |

Set the variables for one provider only. If both keys exist, Brevo is used. Optional for either: `ALLOWED_ORIGINS` (comma-separated extra origins that may call the API; `https://sakhi-pk.github.io` is allowed by default).

4. In your email provider, create an automation that sends the welcome email when a contact joins the list.
5. Open the live site, submit the form with a test email, and confirm the contact appears in the list and the welcome email arrives. If the form shows "We could not send your roadmap just now", check the environment variables and redeploy.
6. The old GitHub Pages workflow was removed. In the repo's Settings > Pages, disable Pages so the old URL stops serving a broken copy.

## Configure

- `discovery.html`: set `VIDEO_EMBED_URL_LINKEDIN` (YouTube/Vimeo embed URL). If left empty, the video block is hidden. `BOOKING_URL` is already set.
- `index.html` CONFIG block: WhatsApp number, Easypaisa number, Raast/SadaPay number, account name and price.

## Connect StrengthMap

After deployment, put `https://<your-vercel-app>/api/subscribe` into `LEAD_ENDPOINT` in the StrengthMap repo (`Niche-selcetion-4-Linkedin/index.html`) and your new Vercel URL into its `GUIDE_URL`. Assessment finishers then land in the same list.
