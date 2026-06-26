<template>
  <view class="chat-page">
    <scroll-view class="chat-box" scroll-y :scroll-top="scrollTop" :scroll-with-animation="true">
      <view class="chat-list">
        <view class="item" :class="`item-${item.role}`" v-for="(item, index) in messages" :key="index">
          <view class="avatar">{{ item.role === 'user' ? '我' : 'AI' }}</view>
          <view class="bubble">
            <text class="text">{{ item.content }}</text>
          </view>
        </view>

        <view class="item item-assistant" v-if="loading">
          <view class="avatar">AI</view>
          <view class="bubble">
            <text class="text">{{ loadingText }}</text>
          </view>
        </view>

        <view class="item item-error" v-if="errorText">
          <view class="avatar">AI</view>
          <view class="bubble">
            <text class="text">{{ errorText }}</text>
            <view class="retry-wrap" v-if="lastMessages.length">
              <button class="btn-retry" type="default" size="mini" :loading="retrying" @tap="handleRetry">重试</button>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>

    <view class="footer">
      <view class="input-wrap">
        <textarea
          class="input"
          v-model="inputValue"
          :placeholder="placeholder"
          :auto-height="true"
          :maxlength="1000"
          :disabled="loading"
          :show-confirm-bar="false"
        />
      </view>
      <button class="btn-send" type="primary" :loading="loading" :disabled="!canSend" @tap="handleSend">发送</button>
    </view>
  </view>
</template>

<script>
import { chatWithDeepSeek } from '../../api/deepseek.js'

export default {
  data() {
    return {
      bookId: null,
      bookTitle: '',
      messages: [],
      inputValue: '',
      loading: false,
      retrying: false,
      scrollTop: 0,
      loadingText: '正在思考...',
      errorText: '',
      lastMessages: []
    }
  },
  computed: {
    canSend() {
      return Boolean(this.inputValue.trim()) && !this.loading
    },
    placeholder() {
      return this.bookTitle ? `针对《${this.bookTitle}》提问` : '输入你的问题'
    }
  },
  onLoad(options) {
    this.bookId = options.bookId || null
    this.bookTitle = options.bookTitle || ''
    this.initWelcome()
  },
  methods: {
    initWelcome() {
      const bookHint = this.bookTitle
        ? `你正在阅读《${this.bookTitle}》`
        : '当前没有选中书籍'
      const firstQuestion = '请帮我总结这篇文章的内容。'
      this.messages = [
        {
          role: 'assistant',
          content: `${bookHint}。可以问我文章大意、重点句、语法、单词用法，也可以让我帮你总结文章结构。\n\n现在先回答这个问题：${firstQuestion}`
        }
      ]
    },
    async handleSend() {
      const content = this.inputValue.trim()
      if (!content || this.loading) return

      const userMessage = { role: 'user', content }
      const history = [...this.messages, userMessage]
      this.inputValue = ''
      this.errorText = ''
      this.lastMessages = history
      await this.fetchReply(history)
    },
    async handleRetry() {
      if (this.retrying || !this.lastMessages.length) return
      this.errorText = ''
      await this.fetchReply(this.lastMessages)
    },
    async fetchReply(history) {
      this.messages = history
      this.loading = true
      this.scrollToBottom()

      try {
        this.loadingText = '正在思考...'
        const reply = await chatWithDeepSeek(history)
        this.messages = [
          ...history,
          {
            role: 'assistant',
            content: reply
          }
        ]
        this.errorText = ''
        this.lastMessages = this.messages
      } catch (error) {
        this.errorText = error.message || '发送失败'
        uni.showToast({
          title: this.errorText,
          icon: 'none'
        })
      } finally {
        this.loading = false
        this.retrying = false
        this.scrollToBottom()
      }
    },
    scrollToBottom() {
      this.$nextTick(() => {
        this.scrollTop = 999999
      })
    }
  }
}
</script>

<style>
.chat-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f7f8fa;
}

.chat-box {
  flex: 1;
  padding: 24rpx;
}

.chat-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.item {
  display: flex;
  gap: 16rpx;
}

.item-user {
  flex-direction: row-reverse;
}

.item-error {
  flex-direction: column;
  align-items: center;
}

.avatar {
  width: 64rpx;
  height: 64rpx;
  border-radius: 32rpx;
  background: #e5e5e5;
  color: #666;
  font-size: 22rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.bubble {
  max-width: 520rpx;
  padding: 20rpx 24rpx;
  border-radius: 16rpx;
  background: #fff;
}

.item-user .bubble {
  background: #95ec69;
}

.item-error .bubble {
  background: #fff2f0;
  border: 1px solid #ffccc7;
}

.text {
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  white-space: pre-wrap;
}

.retry-wrap {
  margin-top: 16rpx;
  display: flex;
  justify-content: flex-end;
}

.btn-retry {
  color: #1677ff;
  border-color: #1677ff;
}

.footer {
  display: flex;
  align-items: flex-end;
  gap: 16rpx;
  padding: 16rpx 24rpx;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1px solid #e5e5e5;
}

.input-wrap {
  flex: 1;
  background: #f5f5f5;
  border-radius: 12rpx;
  padding: 12rpx 16rpx;
}

.input {
  width: 100%;
  font-size: 28rpx;
  color: #333;
  line-height: 1.4;
}

.btn-send {
  width: 140rpx;
  height: 72rpx;
  line-height: 72rpx;
  border-radius: 36rpx;
  font-size: 28rpx;
  font-weight: 500;
  background: #07c160;
  color: #fff;
  border: none;
}
</style>
