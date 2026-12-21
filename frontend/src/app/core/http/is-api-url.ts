/** `true` só para endereços da nossa API. Evita tratar (ou mandar o token para) chamadas de terceiros. */
export function isApiUrl(url: string, baseUrl: string): boolean {
  return url === baseUrl || url.startsWith(`${baseUrl}/`);
}
