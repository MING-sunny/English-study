export function splitSentences(text) {
  if (!text) return []
  
  const raw = text
    .replace(/([.!?])\s+/g, '$1|||')
    .replace(/\n+/g, '|||')
  
  return raw
    .split('|||')
    .map(s => s.trim())
    .filter(s => s.length > 0)
}

export function splitWords(text) {
  if (!text) return []

  const tokens = []
  const regex = /[A-Za-z']+|[^A-Za-z']+/g
  let match
  while ((match = regex.exec(text)) !== null) {
    tokens.push(match[0])
  }
  return tokens.length ? tokens : [text]
}
