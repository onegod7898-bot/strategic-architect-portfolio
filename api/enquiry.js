const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const OPENAI_PIXEL_ID = '3KBnBCy4Note4A7fgD7ggS';

function isNonEmptyString(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

async function sendConversionEvent(eventId, sourceUrl) {
  const apiKey = process.env.OPENAI_CAPI_API_KEY;
  if (!apiKey) {
    console.error('OPENAI_CAPI_API_KEY is not configured; enquiry was delivered, but CAPI was skipped.');
    return false;
  }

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

    if (!response.ok) {
      const details = await response.text();
      console.error('OpenAI Conversions API rejected the enquiry event:', response.status, details.slice(0, 500));
      return false;
    }

    return true;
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
  if (typeof body.botcheck === 'string' && body.botcheck.trim()) {
    return res.status(400).json({ success: false, message: 'The enquiry could not be accepted' });
  }
  if (
    !isNonEmptyString(body.access_key, 128)
    || !isNonEmptyString(body.name, 100)
    || !isNonEmptyString(body.email, 254)
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)
    || !isNonEmptyString(body.message, 10000)
    || !isNonEmptyString(body.event_id, 128)
  ) {
    return res.status(400).json({ success: false, message: 'Please complete the required enquiry fields' });
  }

  const web3formsBody = new URLSearchParams({
    access_key: body.access_key,
    subject: typeof body.subject === 'string' ? body.subject.slice(0, 200) : 'New enquiry — The Strategic Architect',
    from_name: typeof body.from_name === 'string' ? body.from_name.slice(0, 100) : 'Strategic Architect website',
    name: body.name.trim(),
    email: body.email.trim(),
    service: typeof body.service === 'string' ? body.service.slice(0, 200) : '',
    message: body.message.trim(),
    botcheck: '',
  });

  let web3formsResponse;
  try {
    web3formsResponse = await fetch(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        Origin: origin.origin,
      },
      body: web3formsBody,
    });
  } catch (error) {
    console.error('Unable to forward enquiry to Web3Forms:', error);
    return res.status(502).json({ success: false, message: 'The enquiry service is temporarily unavailable' });
  }

  let web3formsResult;
  try {
    web3formsResult = await web3formsResponse.json();
  } catch (error) {
    console.error('Web3Forms returned an invalid response:', error);
    return res.status(502).json({ success: false, message: 'The enquiry service returned an invalid response' });
  }
  if (!web3formsResponse.ok || web3formsResult.success !== true) {
    console.error('Web3Forms did not accept the enquiry:', web3formsResponse.status, web3formsResult.message || 'No details provided');
    return res.status(502).json({ success: false, message: 'The enquiry service could not accept your message' });
  }

  const conversionTracked = await sendConversionEvent(body.event_id, `${origin.origin}/#contact`);
  return res.status(200).json({ success: true, conversionTracked });
};
