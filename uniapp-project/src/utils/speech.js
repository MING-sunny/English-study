export function stop() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
}

export function speak(text, lang = 'en-US', callbacks = {}) {
  if (!text) return

  if (typeof window === 'undefined' || !window.speechSynthesis) {
    console.warn('SpeechSynthesis not supported')
    if (typeof callbacks.onerror === 'function') {
      callbacks.onerror()
    }
    return
  }

  window.speechSynthesis.cancel()

  const utterance = new window.SpeechSynthesisUtterance(text)
  utterance.lang = lang
  utterance.rate = 0.9
  utterance.pitch = 1

  if (typeof callbacks.onend === 'function') {
    utterance.addEventListener('end', callbacks.onend)
  }
  if (typeof callbacks.onerror === 'function') {
    utterance.addEventListener('error', callbacks.onerror)
  }

  window.speechSynthesis.speak(utterance)
}
