// The Magpye clock: a tiny Cloudflare Worker that wakes the Magpye Map every 5 minutes, so planned social posts
// go out on time (Pages sites have no timer of their own). It only calls /api/social/tick, which posts what's due.
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(fetch('https://themagpyemap.co.uk/api/social/tick', { method: 'POST' }).then(r => r.text()).catch(() => ''));
  },
  async fetch() {
    return new Response('The Magpye clock is running.', { headers: { 'content-type': 'text/plain' } });
  },
};
