const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { runInNewContext } = require('node:vm')

const html = readFileSync(join(__dirname, '../demos/acp-room.html'), 'utf8')
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
const playback = scripts.find(([, code]) => /['"]messages['"]/.test(code) && code.includes('setInterval'))
assert.ok(playback, 'ACP Room 播放脚本缺失')

// 执行页面原脚本，仅替代滚动容器、事件目标和时钟。
function room() {
  const nodes = new Map()
  const document = new EventTarget()
  document.getElementById = id => {
    if (!nodes.has(id)) nodes.set(id, Object.assign(new EventTarget(), { querySelectorAll: () => [] }))
    return nodes.get(id)
  }
  const feed = document.getElementById('messages')
  let writes = 0, top = 0
  Object.defineProperties(feed, {
    clientHeight: { value: 315 },
    scrollHeight: { value: 930 },
    scrollTop: {
      get: () => top,
      set: value => { top = Math.min(value, feed.scrollHeight - feed.clientHeight) }
    },
    innerHTML: { set: () => { writes++ } }
  })
  const timers = new Set()
  runInNewContext(playback[1], {
    document,
    setInterval(fn) { timers.add(fn); return fn },
    clearInterval(fn) { timers.delete(fn) }
  })
  return {
    feed, document, timers,
    play: () => document.getElementById('auto').dispatchEvent(new Event('click')),
    tick: () => timers.forEach(fn => fn()),
    writes: () => writes,
    counter: () => document.getElementById('counter').textContent
  }
}

const interruptions = {
  '手动暂停': r => r.play(),
  '切到后台': r => {
    r.document.hidden = true
    r.document.dispatchEvent(new Event('visibilitychange'))
  },
  '上翻消息': r => r.feed.dispatchEvent(new Event('scroll')),
  '计时器抢在滚动事件之前触发': r => r.tick()
}

for (const [reason, interrupt] of Object.entries(interruptions)) {
  test(reason + '时停止播放，继续前保留原消息与滚动位置', () => {
    const r = room()
    r.play()
    r.tick()
    assert.equal(r.counter(), '02 / 04')
    assert.equal(r.feed.scrollTop, 615)
    const writes = r.writes()
    r.feed.scrollTop = 97
    interrupt(r)
    assert.equal(r.timers.size, 0)
    assert.equal(r.feed.scrollTop, 97)
    r.document.hidden = false
    r.document.dispatchEvent(new Event('visibilitychange'))
    r.tick()
    assert.equal(r.counter(), '02 / 04')
    r.play()
    assert.equal(r.writes(), writes)
    assert.equal(r.feed.scrollTop, 97)
    r.tick()
    assert.equal(r.counter(), '03 / 04')
    r.feed.dispatchEvent(new Event('scroll')) // 页面自身的滚动不能暂停下一步。
    r.tick()
    assert.equal(r.counter(), '04 / 04')
    assert.equal(r.timers.size, 0)
  })
}
