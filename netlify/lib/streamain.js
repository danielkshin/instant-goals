const TIMEOUT_MS = 8000;
const ID = /^[\w-]+$/;
const MP4 = /https:\/\/s3\.[\w-]+\.wasabisys\.com\/media\.sportits\.com\/[\w/.-]+\.mp4/;

function respond(statusCode, body) {
  return { statusCode, headers: { 'Content-Type': 'text/plain' }, body };
}

// Redirects to a streama.in clip's mp4, read from its embed page.
export function createStreamainHandler({ fetcher = (...args) => fetch(...args), logger = console } = {}) {
  return async (event) => {
    const id = event.queryStringParameters?.id;
    if (typeof id !== 'string' || !ID.test(id)) return respond(400, 'A valid id is required.');
    try {
      const response = await fetcher(`https://streamain.com/embed/${id}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (response.status === 404) return respond(404, 'Clip not found.');
      if (!response.ok) throw new Error(`streamain returned ${response.status}`);
      const mp4 = MP4.exec(await response.text())?.[0];
      if (!mp4) return respond(404, 'Clip not found.');
      return {
        statusCode: 302,
        headers: {
          Location: mp4,
          'Cache-Control': 'public, max-age=86400',
          'Netlify-CDN-Cache-Control': 'public, s-maxage=86400, durable',
        },
        body: '',
      };
    } catch (error) {
      logger.error('Unable to fetch from streamain', error);
      return respond(502, 'Unable to fetch from streamain.');
    }
  };
}
