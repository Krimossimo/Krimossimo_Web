/** Adresse courte d'un lien, sans protocole ni « www » (ex. « youtube.com/@Krimossimo »). */
export function shortUrl(url: string) {
  try {
    const u = new URL(url)
    return (u.host.replace(/^www\./, '') + u.pathname).replace(/\/$/, '')
  } catch {
    return url
  }
}
