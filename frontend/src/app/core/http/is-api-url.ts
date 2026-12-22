/** `true` only for URLs of our own API. Avoids handling (or sending the token to) third-party calls. */
export function isApiUrl(url: string, baseUrl: string): boolean {
  return url === baseUrl || url.startsWith(`${baseUrl}/`);
}
