# TEST SPEC

## Upload页面

### Case 1

输入：

标题：Oxford Tree 1

内容：

I am Kipper.
I am a boy.

预期：

成功保存

books增加1条记录

book_content增加2条记录

---

## Reader页面

点击句子

预期：

浏览器朗读

---

## Chat页面

输入：

What does apple mean?

预期：

返回解释

播放语音

---

## WrongWords页面

提问：

apple是什么意思

预期：

自动加入错词本

---

## 数据隔离

浏览器A：

user_id=A

浏览器B：

user_id=B

预期：

互相看不到数据
