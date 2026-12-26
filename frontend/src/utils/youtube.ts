/** "@kanal", "kanal adı bağlantısı" ya da akış adresini YouTube adresine çevirir; başka site ise `null`. */
export function channelUrl(input: string) {
  const text = input.trim()
  if (/^@[\p{L}\p{N}._-]+$/u.test(text)) return `https://www.youtube.com/${text}`
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
    const isYouTube = /^(www\.|m\.)?youtube\.com$/.test(url.hostname)
    const isChannel = /^\/(@|channel\/|c\/|user\/|feeds\/)/.test(url.pathname)
    if (!isYouTube || !isChannel) return null
    // "/@kanal/videos" sayfası akışını bildirmeyebilir; kanalın ana sayfası kullanılır.
    const path = url.pathname.startsWith('/@') ? `/${url.pathname.split('/')[1]}` : url.pathname
    return `https://www.youtube.com${path}${url.search}`
  } catch {
    return null
  }
}
