<template>
  <view class="book-list-page">
    <view class="list" v-if="books.length">
      <view class="item" v-for="item in books" :key="item.id">
        <view class="item-main" @tap="goReader(item.id)">
          <text class="title">{{ item.title }}</text>
          <text class="meta">{{ formatDate(item.createdAt) }}</text>
        </view>
        <view class="item-actions">
          <button class="btn-chat" type="default" size="mini" @tap="goChat(item)">提问</button>
          <button class="btn-delete" type="default" size="mini" :loading="deletingId === item.id" @tap="handleDelete(item)">删除</button>
        </view>
      </view>
    </view>

    <view class="empty" v-else>
      <text class="empty-text">暂无书单，先去上传吧</text>
      <button class="btn-primary" type="primary" @tap="goUpload">去上传</button>
    </view>
  </view>
</template>

<script>
import { getBooks, deleteBook } from '../../api/supabase.js'

export default {
  data() {
    return {
      books: [],
      deletingId: null
    }
  },
  onShow() {
    this.loadBooks()
  },
  methods: {
    async loadBooks() {
      try {
        this.books = await getBooks()
      } catch (error) {
        uni.showToast({
          title: error.message || '加载失败',
          icon: 'none'
        })
      }
    },
    goReader(bookId) {
      uni.navigateTo({
        url: `/pages/reader/index?bookId=${bookId}`
      })
    },
    goChat(item) {
      uni.navigateTo({
        url: `/pages/chat/index?bookId=${item.id}&bookTitle=${encodeURIComponent(item.title)}`
      })
    },
    goUpload() {
      uni.switchTab({
        url: '/pages/upload/index'
      })
    },
    async handleDelete(item) {
      const confirmed = await this.confirmDelete(item.title)
      if (!confirmed) return

      this.deletingId = item.id
      try {
        await deleteBook(item.id)
        this.books = this.books.filter((book) => book.id !== item.id)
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
    confirmDelete(title) {
      return new Promise((resolve) => {
        uni.showModal({
          title: '确认删除',
          content: `确定删除《${title}》吗？`,
          confirmColor: '#ff4d4f',
          success: (res) => resolve(res.confirm),
          fail: () => resolve(false)
        })
      })
    },
    formatDate(value) {
      if (!value) return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      const month = date.getMonth() + 1
      const day = date.getDate()
      return `${month}月${day}日`
    }
  }
}
</script>

<style>
.book-list-page {
  padding: 32rpx;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  border: 1px solid #e5e5e5;
}

.item-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.title {
  font-size: 30rpx;
  font-weight: 600;
  color: #333;
}

.meta {
  font-size: 24rpx;
  color: #999;
}

.item-actions {
  margin-left: 24rpx;
  display: flex;
  gap: 12rpx;
}

.btn-chat {
  color: #1677ff;
  border-color: #1677ff;
}

.btn-delete {
  color: #ff4d4f;
  border-color: #ff4d4f;
}

.empty {
  margin-top: 120rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
}

.btn-primary {
  width: 320rpx;
  height: 88rpx;
  line-height: 88rpx;
  border-radius: 44rpx;
  font-size: 32rpx;
  font-weight: 500;
  background: #07c160;
  color: #fff;
  border: none;
}
</style>
