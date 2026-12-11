# strategic-architect-portfolio

## Enquiry conversion tracking

The project enquiry form submits directly to Formspree at `https://formspree.io/f/xeakalbz`. After Formspree accepts it, the browser Pixel records `enquiry_submitted` and separately calls `/api/conversion` to send the matching server-side event to the OpenAI Conversions API. Both use the same event ID so OpenAI can deduplicate them.

Before deploying, add `OPENAI_CAPI_API_KEY` to the Vercel project’s Environment Variables for the environments you deploy, then redeploy. Keep this key server-side; never add it to HTML, browser JavaScript, or chat.

The CAPI request is best-effort and does not block or change enquiry delivery. If CAPI is unavailable, the enquiry remains delivered and the browser logs the tracking failure.