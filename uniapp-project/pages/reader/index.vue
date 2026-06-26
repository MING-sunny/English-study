<template>
  <view class="reader-page">
    <view class="header">
      <text class="title">{{ bookTitle || '阅读页' }}</text>
      <text class="meta">{{ sentences.length }} 句</text>
    </view>

    <view class="toolbar">
      <button class="btn btn-secondary" type="default" :loading="allSpeaking" @tap="handleSpeakAll">
        {{ allSpeaking ? '停止全文朗读' : '全文朗读' }}
      </button>
      <button class="btn btn-secondary" type="default" :class="{ 'is-active': showTranslation }" @tap="toggleTranslation">
        {{ showTranslation ? '隐藏翻译' : '显示翻译' }}
      </button>
      <button class="btn btn-secondary" type="default" :class="{ 'is-active': lookupMode }" @tap="toggleLookup">
        {{ lookupMode ? '退出查词' : '查词模式' }}
      </button>
    </view>

    <scroll-view class="list" scroll-y>
      <view
        class="item"
        v-for="(item, index) in sentences"
        :key="index"
        :class="{
          'is-active': currentSentenceIndex === index,
          'is-speaking': speakingIndex === index
        }"
      >
        <view class="item-main" @tap="handleSentenceTap(index)">
          <text class="index">{{ index + 1 }}.</text>
          <view class="sentence-text">
            <template v-if="lookupMode">
              <text
                v-for="(token, tokenIndex) in item.tokens"
                :key="tokenIndex"
                :class="getTokenClass(token)"
                @tap.stop="handleWordTap(token, index)"
              >{{ token }}</text>
            </template>
            <text v-else>{{ item.original }}</text>
          </view>
        </view>

        <view class="translation" v-if="showTranslation && item.translation">
          <text class="translation-text">{{ item.translation }}</text>
        </view>

        <view class="item-status">
          <text v-if="speakingIndex === index" class="status speaking">朗读中</text>
          <text v-else-if="currentSentenceIndex === index && speakingIndex === null" class="status ended">朗读结束</text>
          <text v-else class="status default"></text>
        </view>

        <view class="item-actions" v-if="speakingIndex === index">
          <button class="btn-stop" type="default" size="mini" @tap="handleStop">停止</button>
        </view>
      </view>
    </scroll-view>

    <view class="lookup-panel" v-if="lookupWordItem">
      <view class="lookup-header">
        <text class="lookup-title">查词：{{ lookupWordItem.word }}</text>
        <text class="lookup-close" @tap="closeLookup">关闭</text>
      </view>
      <view class="lookup-body" v-if="lookupWordItem.loading">
        <text class="lookup-meta">正在查询...</text>
      </view>
      <view class="lookup-body" v-else-if="lookupWordItem.data">
        <view class="lookup-row">
          <text class="lookup-label">音标</text>
          <text class="lookup-value">{{ lookupWordItem.data.phonetic || '-' }}</text>
        </view>
        <view class="lookup-row">
          <text class="lookup-label">词性</text>
          <text class="lookup-value">{{ lookupWordItem.data.partOfSpeech || '-' }}</text>
        </view>
        <view class="lookup-row">
          <text class="lookup-label">释义</text>
          <text class="lookup-value">{{ lookupWordItem.data.definition || '-' }}</text>
        </view>
        <view class="lookup-row" v-if="lookupWordItem.data.example">
          <text class="lookup-label">例句</text>
          <text class="lookup-value">{{ lookupWordItem.data.example }}</text>
        </view>
        <button class="btn-add-word" type="default" size="mini" @tap="addToWordbook">加入错词本</button>
      </view>
      <view class="lookup-body" v-else>
        <text class="lookup-meta">{{ lookupWordItem.error || '查询失败' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getBookContent } from '../../api/supabase.js'
import { speak, stop } from '../../utils/speech.js'
import { splitWords } from '../../utils/sentence.js'
import { explainWord, translateSentence } from '../../api/deepseek.js'
import { addWrongWord } from '../../api/supabase.js'

export default {
  data() {
    return {
      bookId: null,
      bookTitle: '',
      sentences: [],
      speakingIndex: null,
      currentSentenceIndex: null,
      allSpeaking: false,
      showTranslation: false,
      lookupMode: false,
      translating: false,
      lookupWordItem: null
    }
  },
  onLoad(options) {
    this.bookId = options.bookId || null
    if (!this.bookId) {
      uni.showToast({
        title: '缺少书单ID',
        icon: 'none'
      })
      return
    }
    this.loadContent()
  },
  onUnload() {
    stop()
    this.speakingIndex = null
    this.allSpeaking = false
  },
  methods: {
    async loadContent() {
      try {
        const data = await getBookContent(this.bookId)
        this.bookTitle = data.bookTitle || ''
        this.sentences = (data.sentences || []).map((text) => ({
          original: String(text || ''),
          tokens: splitWords(text || ''),
          translation: ''
        }))
      } catch (error) {
        uni.showToast({
          title: error.message || '加载失败',
          icon: 'none'
        })
      }
    },
    toggleTranslation() {
      this.showTranslation = !this.showTranslation
      if (this.showTranslation) {
        this.translateVisibleSentences()
      }
    },
    toggleLookup() {
      this.lookupMode = !this.lookupMode
      this.lookupWordItem = null
    },
    async translateVisibleSentences() {
      if (!this.showTranslation) return
      if (this.translating) return
      this.translating = true
      try {
        const untranslated = this.sentences
          .map((item, index) => ({ item, index }))
          .filter(({ item }) => !item.translation)

        for (const { item } of untranslated) {
          try {
            const text = await translateSentence(item.original)
            item.translation = String(text || '')
          } catch (error) {
            item.translation = ''
          }
        }
      } catch (error) {
        uni.showToast({
          title: '翻译失败',
          icon: 'none'
        })
      } finally {
        this.translating = false
      }
    },
    handleSentenceTap(index) {
      if (this.lookupMode) return
      const text = this.sentences[index]?.original || ''
      if (!text) return

      if (this.speakingIndex === index) {
        this.handleStop()
        return
      }

      this.stopCurrent()
      this.speakingIndex = index
      this.allSpeaking = false

      speak(text, 'en-US', {
        onend: () => {
          this.currentSentenceIndex = index
          this.speakingIndex = null
          this.allSpeaking = false
        },
        onerror: () => {
          this.speakingIndex = null
          this.allSpeaking = false
        }
      })
    },
    getTokenClass(token) {
      if (/^\s+$/.test(token)) return 'space-token'
      if (/^[a-zA-Z']+$/.test(token)) return 'word-token'
      return 'punct-token'
    },
    handleWordTap(token, sentenceIndex) {
      if (!/^[a-zA-Z']+$/.test(token)) return
      const cleanWord = token.trim()
      if (!cleanWord) return

      this.lookupWordItem = {
        word: cleanWord,
        sentenceIndex,
        loading: true,
        data: null,
        error: null
      }

      explainWord(cleanWord, this.sentences[sentenceIndex]?.original || '')
        .then((data) => {
          this.lookupWordItem = {
            ...this.lookupWordItem,
            loading: false,
            data
          }
        })
        .catch((error) => {
          this.lookupWordItem = {
            ...this.lookupWordItem,
            loading: false,
            error: error.message || '查询失败'
          }
        })
    },
    closeLookup() {
      this.lookupWordItem = null
    },
    async addToWordbook() {
      const item = this.lookupWordItem
      if (!item || !item.data) return
      const word = item.data.word || item.word
      const context = item.data.example || this.sentences[item.sentenceIndex]?.original || ''
      try {
        await addWrongWord(word, context)
        uni.showToast({
          title: '已加入错词本',
          icon: 'success'
        })
      } catch (error) {
        uni.showToast({
          title: error.message || '加入失败',
          icon: 'none'
        })
      }
    },
    async handleSpeakAll() {
      if (this.allSpeaking) {
        this.handleStop()
        return
      }

      if (!this.sentences.length) {
        uni.showToast({
          title: '暂无句子',
          icon: 'none'
        })
        return
      }

      this.stopCurrent()
      this.allSpeaking = true
      this.speakingIndex = 0
      await this.speakByIndex(0)
    },
    async speakByIndex(index) {
      if (!this.allSpeaking) return

      if (index >= this.sentences.length) {
        this.allSpeaking = false
        this.speakingIndex = null
        this.currentSentenceIndex = this.sentences.length - 1
        return
      }

      this.speakingIndex = index
      await new Promise((resolve) => {
        speak(this.sentences[index].original, 'en-US', {
          onend: resolve,
          onerror: resolve
        })
      })

      if (!this.allSpeaking) return
      this.currentSentenceIndex = index
      this.speakingIndex = null
      await this.speakByIndex(index + 1)
    },
    handleStop() {
      this.stopCurrent()
      this.allSpeaking = false
    },
    stopCurrent() {
      stop()
      this.speakingIndex = null
    }
  }
}
</script>

<style>
.reader-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f7f8fa;
}

.header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 32rpx;
  background: #fff;
  border-bottom: 1px solid #e5e5e5;
}

.title {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}

.meta {
  font-size: 24rpx;
  color: #999;
}

.toolbar {
  display: flex;
  gap: 16rpx;
  padding: 24rpx 24rpx 0;
}

.btn {
  flex: 1;
  height: 64rpx;
  line-height: 64rpx;
  border-radius: 32rpx;
  font-size: 26rpx;
  font-weight: 500;
}

.btn-secondary {
  background: #fff;
  color: #333;
  border: 1px solid #e5e5e5;
}

.btn-secondary.is-active {
  color: #fff;
  background: #1677ff;
  border-color: #1677ff;
}

.list {
  flex: 1;
  padding: 24rpx;
}

.item {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  border: 1px solid #e5e5e5;
}

.item.is-active {
  border-color: #07c160;
  background: #f6fffb;
}

.item-main {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
}

.index {
  color: #999;
  font-size: 26rpx;
  flex-shrink: 0;
  margin-top: 4rpx;
}

.sentence-text {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  word-break: break-word;
}

.space-token {
  white-space: pre;
}

.word-token {
  color: #1677ff;
  font-weight: 500;
}

.punct-token {
  color: #333;
}

.translation {
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1px dashed #e5e5e5;
}

.translation-text {
  font-size: 26rpx;
  color: #666;
  line-height: 1.5;
}

.item-status {
  margin-top: 16rpx;
  display: flex;
  justify-content: flex-end;
}

.status {
  font-size: 24rpx;
}

.status.speaking {
  color: #07c160;
}

.status.ended {
  color: #faad14;
}

.item-actions {
  margin-top: 16rpx;
  display: flex;
  justify-content: flex-end;
}

.btn-stop {
  background: #fff1f0;
  color: #ff4d4f;
  border: 1px solid #ffccc7;
  border-radius: 24rpx;
}

.lookup-panel {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  padding: 32rpx;
  box-shadow: 0 -4rpx 24rpx rgba(0, 0, 0, 0.08);
  max-height: 70vh;
  overflow-y: auto;
  z-index: 100;
}

.lookup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}

.lookup-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}

.lookup-close {
  font-size: 26rpx;
  color: #1677ff;
}

.lookup-body {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.lookup-row {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.lookup-label {
  font-size: 24rpx;
  color: #999;
}

.lookup-value {
  font-size: 28rpx;
  color: #333;
  line-height: 1.5;
}

.lookup-meta {
  font-size: 28rpx;
  color: #999;
}

.btn-add-word {
  margin-top: 24rpx;
  align-self: flex-start;
  color: #fff;
  background: #07c160;
  border: none;
  border-radius: 24rpx;
}
</style>
