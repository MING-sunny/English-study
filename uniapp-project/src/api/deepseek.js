const DEEPSEEK_URL = import.meta.env.DEEPSEEK_URL || ''
const DEEPSEEK_API_KEY = import.meta.env.DEEPSEEK_API_KEY || ''
const MAX_RETRIES = 2

const WORD_PROMPT = [
  {
    role: 'system',
    content: `你是一个英语学习助手。请只回答单词解释，使用简短、适合学习者的中文。固定返回以下 JSON 结构：
{
  "word": "原单词",
  "phonetic": "音标",
  "partOfSpeech": "词性",
  "definition": "核心释义",
  "example": "一句简单例句"
}
不要返回任何 Markdown 代码块，不要输出多余说明。`
  },
  {
    role: 'user',
    content: '单词：'
  }
]

const TRANSLATE_PROMPT = [
  {
    role: 'system',
    content: '你是翻译助手。请把用户给出的英文句子翻译成自然中文，只输出中文翻译，不要解释。'
  },
  {
    role: 'user',
    content: ''
  }
]

export async function chatWithDeepSeek(messages) {
  let lastError = null
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(DEEPSEEK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages,
          temperature: 0.3
        })
      })

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('retry-after') || '1')
        await sleep(Math.min(retryAfter, 3) * 1000)
        lastError = new Error('请求太频繁，请稍后重试')
        continue
      }

      if (!response.ok) {
        const text = await response.text()
        throw new Error(text || `AI 请求失败(${response.status})`)
      }

      const data = await response.json()
      const content = data?.choices?.[0]?.message?.content
      if (!content) {
        throw new Error('未获取到回答内容')
      }

      return content
    } catch (error) {
      lastError = error
      if (attempt < MAX_RETRIES) {
        await sleep(600 * (attempt + 1))
      }
    }
  }

  const message = lastError?.message || 'AI 问答失败'
  if (lastError?.name === 'TypeError') {
    throw new Error('网络异常，请检查网络后重试')
  }
  throw new Error(message)
}

export async function explainWord(word, context) {
  const prompt = buildPrompt(WORD_PROMPT, word)
  const content = await chatWithDeepSeek(prompt)
  const cleaned = String(content || '').trim()
  const text = cleaned.startsWith('```') ? cleaned.replace(/^```[a-zA-Z]*\n?|\n?```$/g, '') : cleaned
  try {
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object') {
      return {
        word: String(parsed.word || word),
        phonetic: String(parsed.phonetic || ''),
        partOfSpeech: String(parsed.partOfSpeech || ''),
        definition: String(parsed.definition || ''),
        example: String(parsed.example || '')
      }
    }
  } catch (error) {
    console.warn('解析单词解释失败', error)
  }
  return {
    word: String(word),
    phonetic: '',
    partOfSpeech: '',
    definition: String(cleaned || ''),
    example: String(context || '')
  }
}

export async function translateSentence(text) {
  const prompt = buildPrompt(TRANSLATE_PROMPT, String(text || ''))
  return chatWithDeepSeek(prompt)
}

function buildPrompt(template, value) {
  return template.map((item, index) => {
    if (item.role === 'user') {
      return { ...item, content: value }
    }
    return item
  })
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
