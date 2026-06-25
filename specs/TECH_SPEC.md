# 技术方案

## 前端

UniApp H5

页面：

- pages/book-list/index.vue
- pages/upload/index.vue
- pages/reader/index.vue
- pages/chat/index.vue
- pages/wordbook/index.vue

## 数据库

Supabase

### books

id
user_id
title
created_at

### book_content

id
user_id
book_id
sentence_index
text

### questions

id
user_id
question
answer
created_at

### wrong_words

id
user_id
word
context
created_at

## 用户隔离

首次访问：

localStorage生成：

user_id = uuid

后续固定使用

## AI

DeepSeek Chat API

用途：

- 单词解释
- 语法解释
- 翻译

## 语音

SpeechSynthesis API

用途：

- 英文朗读
- AI答案朗读

## 部署

UniApp H5

部署：

- Vercel
