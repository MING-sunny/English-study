<template>
  <view class="upload-page">
    <view class="form">
      <view class="form-item">
        <text class="label">标题</text>
        <input
          class="input"
          v-model="title"
          placeholder="请输入英文绘本标题"
          placeholder-class="placeholder"
        />
      </view>

      <view class="form-item">
        <text class="label">英文内容</text>
        <textarea
          class="textarea"
          v-model="content"
          placeholder="请粘贴英文内容..."
          placeholder-class="placeholder"
          auto-height
          maxlength="5000"
        />
      </view>

      <view class="preview" v-if="sentences.length">
        <text class="preview-title">拆句预览（{{ sentences.length }} 句）</text>
        <view class="sentence-list">
          <view class="sentence-item" v-for="(item, index) in sentences" :key="index">
            <text class="sentence-index">{{ index + 1 }}.</text>
            <text class="sentence-text">{{ item }}</text>
          </view>
        </view>
      </view>

      <view class="actions">
        <button class="btn btn-primary" type="primary" :loading="saving" @tap="handleSave">
          保存
        </button>
      </view>
    </view>
  </view>
</template>

<script>
import { createBookWithContent } from '../../api/supabase.js'

export default {
  data() {
    return {
      title: '',
      content: '',
      sentences: [],
      saving: false
    }
  },
  watch: {
    content: {
      handler(val) {
        if (!val) {
          this.sentences = []
          return
        }
        this.sentences = this.splitSentences(val)
      },
      immediate: false
    }
  },
  methods: {
    splitSentences(text) {
      if (!text) return []
      
      const lines = text.split(/\r?\n/).filter(line => line.trim())
      const result = []
      
      lines.forEach(line => {
        if (line.trim()) {
          result.push(line.trim())
        }
      })
      
      return result
    },
    
    async handleSave() {
      if (!this.title.trim()) {
        uni.showToast({
          title: '请输入标题',
          icon: 'none'
        })
        return
      }
      
      if (!this.content.trim()) {
        uni.showToast({
          title: '请输入内容',
          icon: 'none'
        })
        return
      }
      
      this.saving = true
      
      try {
        await createBookWithContent(this.title.trim(), this.content.trim())
        
        uni.showToast({
          title: '保存成功',
          icon: 'success'
        })
        
        setTimeout(() => {
          uni.switchTab({
            url: '/pages/book-list/index'
          })
        }, 800)
      } catch (error) {
        uni.showToast({
          title: error.message || '保存失败',
          icon: 'none'
        })
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style>
.upload-page {
  padding: 32rpx;
}

.form {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
}

.form-item {
  margin-bottom: 32rpx;
}

.label {
  display: block;
  font-size: 28rpx;
  font-weight: 500;
  color: #333;
  margin-bottom: 16rpx;
}

.input {
  width: 100%;
  height: 72rpx;
  padding: 0 24rpx;
  border: 1px solid #e5e5e5;
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
  background: #fafafa;
}

.textarea {
  width: 100%;
  min-height: 300rpx;
  padding: 24rpx;
  border: 1px solid #e5e5e5;
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
  background: #fafafa;
}

.placeholder {
  color: #c0c0c0;
}

.preview {
  margin-top: 32rpx;
  padding: 24rpx;
  background: #f7f9fc;
  border-radius: 12rpx;
}

.preview-title {
  display: block;
  font-size: 26rpx;
  color: #666;
  margin-bottom: 16rpx;
}

.sentence-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.sentence-item {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
  font-size: 26rpx;
  color: #333;
  line-height: 1.6;
}

.sentence-index {
  color: #999;
  flex-shrink: 0;
}

.sentence-text {
  flex: 1;
}

.actions {
  margin-top: 48rpx;
}

.btn {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  border-radius: 44rpx;
  font-size: 32rpx;
  font-weight: 500;
  border: none;
}

.btn-primary {
  background: #07c160;
  color: #fff;
}
</style>
