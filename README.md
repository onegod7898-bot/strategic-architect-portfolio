# strategic-architect-portfolio

## Enquiry conversion tracking

The enquiry form posts to the Vercel function at `/api/enquiry`. The function forwards accepted enquiries to Web3Forms, then sends an `enquiry_submitted` event to the OpenAI Conversions API. The browser Pixel sends the same event with the same event ID so OpenAI can deduplicate the browser and server reports.

Before deploying, add `OPENAI_CAPI_API_KEY` to the Vercel project’s Environment Variables for the environments you deploy, then redeploy. Keep this key server-side; never add it to HTML, browser JavaScript, or chat. The existing Web3Forms access key remains part of the public form configuration.

The function only sends CAPI after Web3Forms accepts an enquiry. If CAPI is unavailable, the enquiry remains delivered and the function logs the tracking failure; the browser Pixel event is still sent.