export function extractTags(text: string): { title: string; tags: string[] } {
  const words = text.split(/\s+/).filter(Boolean)
  let tagCount = 0
  for (let i = words.length - 1; i >= 0; i--) {
    const w = words[i]
    if (w.startsWith('@') && w.length > 1 && /^[a-zA-Z0-9_-]+$/.test(w.slice(1))) {
      tagCount++
    } else {
      break
    }
  }
  const splitPoint = words.length - tagCount
  const title = words.slice(0, splitPoint).join(' ')
  const tags = words.slice(splitPoint).map((w) => w.slice(1))
  return { title, tags }
}
