/**
 * Completes a web address typed without its start: "www.venue.com" becomes "https://www.venue.com".
 * Addresses that already have http:// or https:// keep it. Anything that isn't a web address
 * (an email address, mailto:, ftp://) comes back as typed, so the form can say it's wrong.
 */
export function withHttps(input: string): string {
  const url = input.trim();
  if (!url) return '';
  const web = url.match(/^(https?):\/\/(.*)$/i);
  if (web) return `${web[1].toLowerCase()}://${web[2]}`;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url) || /^(mailto|tel|sms):/i.test(url) || /^[^\s/@]+@[^\s/@]+$/.test(url)) return url;
  return `https://${url.replace(/^\/+/, '')}`;
}
