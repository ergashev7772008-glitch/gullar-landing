// Follow only Google's sharing redirect. The image itself is loaded by the browser.
export async function productImage(input: string) {
  if (input.length <= 180000 && /^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]+$/.test(input)) return input;
  if (/^\/assets\/[\w./-]+$/.test(input)) return input;
  let url = new URL(input);
  if (url.protocol !== 'https:') throw new Error('HTTPS rasm havolasini kiriting.');
  if (url.hostname === 'share.google') {
    const res = await fetch(url, {redirect: 'manual', signal: AbortSignal.timeout(8000)});
    const location = res.headers.get('location');
    if (!location) throw new Error('Rasm manzilini nusxalang.');
    url = new URL(location, url);
  }
  if (/^(www\.)?google\.com$/.test(url.hostname) && url.searchParams.has('imgurl'))
    url = new URL(url.searchParams.get('imgurl')!);
  if (url.protocol !== 'https:') throw new Error('HTTPS rasm havolasini kiriting.');
  return url.href;
}
