const OPENAI_PIXEL_ID = '3KBnBCy4Note4A7fgD7ggS';

async function sendConversionEvent(eventId, sourceUrl, apiKey) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `https://bzr.openai.com/v1/events?pid=${OPENAI_PIXEL_ID}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          validate_only: false,
          events: [{
            id: eventId,
            type: 'custom',
            custom_event_name: 'enquiry_submitted',
            timestamp_ms: Date.now(),
            source_url: sourceUrl,
            action_source: 'web',
            data: { type: 'custom' },
          }],
        }),
        signal: controller.signal,
      },
    );

    return response.ok;
  } catch (error) {
    console.error('Unable to send the enquiry event to OpenAI Conversions API:', error);
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  let origin;
  try {
    origin = new URL(req.headers.origin);
  } catch {
    return res.status(403).json({ success: false, message: 'A valid same-origin request is required' });
  }
  if (!host || origin.host !== host) {
    return res.status(403).json({ success: false, message: 'A same-origin request is required' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const eventId = body.event_id;
  if (typeof eventId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(eventId)) {
    return res.status(400).json({ success: false, message: 'A valid event ID is required' });
  }

  const apiKey = process.env.OPENAI_CAPI_API_KEY;
  if (!apiKey) {
    console.error('OPENAI_CAPI_API_KEY is not configured; enquiry delivery is unaffected.');
    return res.status(503).json({ success: false, message: 'Server-side conversion tracking is not configured' });
  }

  try {
    const conversionTracked = await sendConversionEvent(eventId, `${origin.origin}/#contact`, apiKey);
    if (!conversionTracked) {
      console.error('OpenAI Conversions API did not accept the enquiry event.');
      return res.status(502).json({ success: false, message: 'Conversion event was not accepted' });
    }
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Unable to track the enquiry conversion:', error);
    return res.status(502).json({ success: false, message: 'Conversion event could not be sent' });
  }
};
