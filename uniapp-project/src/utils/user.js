const USER_ID_KEY = 'family_english_user_id'

export function getUserId() {
  let userId = uni.getStorageSync(USER_ID_KEY)
  if (!userId) {
    userId = generateUuid()
    uni.setStorageSync(USER_ID_KEY, userId)
  }
  return userId
}

function generateUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}
