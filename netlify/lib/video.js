const TIMEOUT_MS = 8000;
const ID = /^[\w-]+$/;

const isMp4 = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.pathname.endsWith('.mp4');
  } catch {
    return false;
  }
};

// Where to look up each host's clip, and how to find its mp4 there.
const HOSTS = {
  sl: {
    name: 'streamin',
    page: (id) => `https://streamin.me/v/${id}`,
    find: (body) => /https:\/\/[\w-]+\.streamin\.top\/uploads\/[\w-]+\.mp4/.exec(body)?.[0],
  },
  sa: {
    name: 'streamain',
    page: (id) => `https://streamain.com/embed/${id}`,
    find: (body) => /https:\/\/s3\.[\w-]+\.wasabisys\.com\/media\.sportits\.com\/[\w/.-]+\.mp4/.exec(body)?.[0],
  },
  ff: {
    name: 'streamff',
    page: (id) => `https://ffedge.streamff.com/share/${id}`,
    find: (body) => {
      const clip = JSON.parse(body)?.[0];
      const uploaded = typeof clip?.path === 'string' && ID.test(clip.path)
        ? `https://ffedge.streamff.com/uploads/${clip.path}.mp4` : null;
      return [clip?.external_url, uploaded].find((url) => typeof url === 'string' && isMp4(url));
    },
  },
};

function respond(statusCode, body) {
  return { statusCode, headers: { 'Content-Type': 'text/plain' }, body };
}

export function createVideoHandler({ fetcher = (...args) => fetch(...args), logger = console } = {}) {
  return async (event) => {
    const { h, id } = event.queryStringParameters ?? {};
    const host = Object.prototype.hasOwnProperty.call(HOSTS, h) ? HOSTS[h] : null;
    if (!host || typeof id !== 'string' || !ID.test(id)) return respond(400, 'A valid host and id are required.');
    try {
      const response = await fetcher(host.page(id), { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (response.status === 404) return respond(404, 'Clip not found.');
      if (!response.ok) throw new Error(`${host.name} returned ${response.status}`);
      const mp4 = host.find(await response.text());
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
      logger.error(`Unable to fetch from ${host.name}`, error);
      return respond(502, `Unable to fetch from ${host.name}.`);
    }
  };
}
