<template>
  <view class="wordbook-page">
    <view class="toolbar">
      <input class="search" v-model="keyword" placeholder="搜索单词或例句" @input="onSearch" />
      <button class="btn-add" type="primary" size="mini" @tap="openAdd">添加</button>
    </view>

    <scroll-view class="list" scroll-y v-if="words.length">
      <view class="item" v-for="item in words" :key="item.id">
        <view class="main">
          <text class="word">{{ item.word }}</text>
          <text class="context">{{ item.context }}</text>
        </view>
        <button class="btn-delete" type="default" size="mini" :loading="deletingId === item.id" @tap="handleDelete(item)">删除</button>
      </view>
    </scroll-view>

    <view class="empty" v-else>
      <text class="empty-text">{{ emptyText }}</text>
    </view>
  </view>
</template>

<script>
import { getWrongWords, deleteWrongWord, addWrongWord } from '../../api/supabase.js'

export default {
  data() {
    return {
      keyword: '',
      allWords: [],
      words: [],
      deletingId: null,
      emptyText: '暂无错词'
    }
  },
  onShow() {
    this.loadWords()
  },
  methods: {
    async loadWords() {
      try {
        this.allWords = await getWrongWords()
        this.filterWords()
      } catch (error) {
        uni.showToast({
          title: error.message || '加载失败',
          icon: 'none'
        })
      }
    },
    onSearch() {
      this.filterWords()
    },
    filterWords() {
      const value = (this.keyword || '').trim().toLowerCase()
      if (!value) {
        this.words = [...this.allWords]
        this.emptyText = '暂无错词'
        return
      }
      this.words = this.allWords.filter((item) => {
        const word = String(item.word || '').toLowerCase()
        const context = String(item.context || '').toLowerCase()
        return word.includes(value) || context.includes(value)
      })
      this.emptyText = '未找到相关单词'
    },
    openAdd() {
      uni.showModal({
        title: '添加错词',
        editable: true,
        placeholderText: '请输入 单词',
        content: '',
        success: async (res) => {
          if (!res.confirm) return
          const word = (res.content || '').trim()
          if (!word) {
            uni.showToast({ title: '请输入单词', icon: 'none' })
            return
          }
          const contextRes = await new Promise((resolve) => {
            uni.showModal({
              title: '添加例句',
              editable: true,
              placeholderText: '请输入例句',
              content: '',
              success: (r) => resolve(r)
            })
          })
          if (!contextRes.confirm) return
          const context = (contextRes.content || '').trim()
          if (!context) {
            uni.showToast({ title: '请输入例句', icon: 'none' })
            return
          }
          await this.addWord(word, context)
        }
      })
    },
    async addWord(word, context) {
      try {
        await addWrongWord(word, context)
        uni.showToast({ title: '添加成功', icon: 'success' })
        await this.loadWords()
      } catch (error) {
        uni.showToast({
          title: error.message || '添加失败',
          icon: 'none'
        })
      }
    },
    async handleDelete(item) {
      const confirmed = await this.confirmDelete(item.word)
      if (!confirmed) return

      this.deletingId = item.id
      try {
        await deleteWrongWord(item.id)
        this.allWords = this.allWords.filter((word) => word.id !== item.id)
        this.filterWords()
        uni.showToast({
          title: '删除成功',
          icon: 'success'
        })
      } catch (error) {
        uni.showToast({
          title: error.message || '删除失败',
          icon: 'none'
        })
      } finally {
        this.deletingId = null
      }
    },
    confirmDelete(word) {
      return new Promise((resolve) => {
        uni.showModal({
          title: '确认删除',
          content: `确定移除错词「${word}」吗？`,
          confirmColor: '#ff4d4f',
          success: (res) => resolve(res.confirm),
          fail: () => resolve(false)
        })
      })
    }
  }
}
</script>

<style>
.wordbook-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f7f8fa;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 24rpx;
  background: #fff;
  border-bottom: 1px solid #e5e5e5;
}

.search {
  flex: 1;
  height: 72rpx;
  padding: 0 24rpx;
  background: #f5f5f5;
  border-radius: 12rpx;
  font-size: 28rpx;
  color: #333;
}

.btn-add {
  color: #fff;
  background: #07c160;
  border: none;
}

.list {
  flex: 1;
  padding: 24rpx;
}

.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
  border: 1px solid #e5e5e5;
}

.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.word {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}

.context {
  font-size: 26rpx;
  color: #666;
}

.btn-delete {
  color: #ff4d4f;
  border-color: #ff4d4f;
  margin-left: 24rpx;
}

.empty {
  margin-top: 160rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
}
</style>
