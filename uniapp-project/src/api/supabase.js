import { createClient } from '@supabase/supabase-js'
import { getUserId } from '../utils/user.js'
import { splitSentences } from '../utils/sentence.js'

const SUPABASE_URL = import.meta.env.SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.SUPABASE_ANON_KEY || ''

let supabaseClient = null

function getSupabase() {
  if (!supabaseClient) {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw new Error('Supabase 环境变量未配置')
    }
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  }
  return supabaseClient
}

export async function checkDuplicateTitle(title) {
  const userId = getUserId()
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('books')
    .select('id')
    .eq('user_id', userId)
    .eq('title', title)
    .limit(1)

  if (error) {
    throw new Error(error.message || '检查书名失败')
  }

  return (data || []).length > 0
}

export async function getBooks() {
  const userId = getUserId()
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('books')
    .select('id, title, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message || '加载书单失败')
  }

  return (data || []).map((item) => ({
    id: item.id,
    title: item.title,
    createdAt: item.created_at
  }))
}

export async function getBookContent(bookId) {
  const userId = getUserId()
  const supabase = getSupabase()

  const { data: book, error: bookError } = await supabase
    .from('books')
    .select('id, title')
    .eq('id', bookId)
    .eq('user_id', userId)
    .single()

  if (bookError) {
    throw new Error(bookError.message || '加载书单失败')
  }

  const { data: content, error: contentError } = await supabase
    .from('book_content')
    .select('text')
    .eq('book_id', bookId)
    .eq('user_id', userId)
    .order('sentence_index', { ascending: true })

  if (contentError) {
    throw new Error(contentError.message || '加载内容失败')
  }

  return {
    bookTitle: book.title,
    sentences: (content || []).map((item) => item.text)
  }
}

export async function deleteBook(bookId) {
  const supabase = getSupabase()
  const { error: contentError } = await supabase
    .from('book_content')
    .delete()
    .eq('book_id', bookId)

  if (contentError) {
    throw new Error(contentError.message || '删除内容失败')
  }

  const { error: bookError } = await supabase
    .from('books')
    .delete()
    .eq('id', bookId)

  if (bookError) {
    throw new Error(bookError.message || '删除书单失败')
  }
}

export async function createBookWithContent(title, rawText) {
  const userId = getUserId()
  const sentences = splitSentences(rawText)

  if (!title || sentences.length === 0) {
    throw new Error('标题和内容不能为空')
  }

  const supabase = getSupabase()
  const duplicate = await checkDuplicateTitle(title)
  if (duplicate) {
    throw new Error('该书单已存在，请换个标题')
  }

  const { data: book, error: bookError } = await supabase
    .from('books')
    .insert({
      user_id: userId,
      title
    })
    .select()
    .single()

  if (bookError) {
    throw new Error(bookError.message || '创建书单失败')
  }

  const rows = sentences.map((text, index) => ({
    user_id: userId,
    book_id: book.id,
    sentence_index: index,
    text
  }))

  const { error: contentError } = await supabase
    .from('book_content')
    .insert(rows)

  if (contentError) {
    await supabase.from('books').delete().eq('id', book.id)
    throw new Error(contentError.message || '保存内容失败')
  }

  return {
    bookId: book.id,
    title: book.title,
    totalSentences: rows.length
  }
}

export async function addWrongWord(word, context) {
  const userId = getUserId()
  const supabase = getSupabase()
  const cleanWord = (word || '').trim()
  const cleanContext = (context || '').trim()
  if (!cleanWord || !cleanContext) {
    throw new Error('单词或例句不能为空')
  }

  const { data, error } = await supabase
    .from('wrong_words')
    .insert({
      user_id: userId,
      word: cleanWord,
      context: cleanContext
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message || '添加错词失败')
  }

  return {
    id: data.id,
    word: data.word,
    context: data.context,
    createdAt: data.created_at
  }
}

export async function getWrongWords() {
  const userId = getUserId()
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('wrong_words')
    .select('id, word, context, created_at')
    .eq('user_id', userId)
    .order('word', { ascending: true })

  if (error) {
    throw new Error(error.message || '加载错词本失败')
  }

  return (data || []).map((item) => ({
    id: item.id,
    word: item.word,
    context: item.context,
    createdAt: item.created_at
  }))
}

export async function deleteWrongWord(wordId) {
  const supabase = getSupabase()
  const { error } = await supabase
    .from('wrong_words')
    .delete()
    .eq('id', wordId)

  if (error) {
    throw new Error(error.message || '删除错词失败')
  }
}
