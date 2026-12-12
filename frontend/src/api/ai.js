import request from '@/utils/request'
import router from '@/router'
import { getToken, logout } from '@/utils/auth'

export function chatApi(data) {
  return request({
    url: '/api/ai/chat',
    method: 'post',
    data,
    timeout: 60000,
  })
}

export async function streamChat(payload, { signal, onEvent }) {
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
  const token = getToken()
  const response = await fetch(`${base}/api/ai/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    if (response.status === 401) {
      logout()
      void router.push('/login')
    }
    throw new Error(body.message || '无法连接实验室助手')
  }
  if (!response.body || !response.headers.get('Content-Type')?.includes('text/event-stream')) {
    throw new Error('暂时无法连接实验室助手，请稍后重试')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) throw new Error('连接提前结束，请重试')
      buffer += decoder.decode(value, { stream: true })
      let separator
      while ((separator = /\r?\n\r?\n/.exec(buffer))) {
        const frame = buffer.slice(0, separator.index)
        buffer = buffer.slice(separator.index + separator[0].length)
        let event
        const lines = []
        for (const line of frame.split(/\r?\n/)) {
          if (line.startsWith('event:')) event = line.slice(6).trim()
          if (line.startsWith('data:')) lines.push(line.slice(5).trimStart())
        }
        if (!event || !lines.length) continue
        let data
        try {
          data = JSON.parse(lines.join('\n'))
        } catch {
          continue
        }
        if (event === 'error') throw new Error(data.message || '助手暂时无法完成请求')
        onEvent(event, data)
        if (event === 'done') return data
      }
      if (buffer.length > 100000) throw new Error('回答加载失败，请重试')
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
