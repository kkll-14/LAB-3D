<template>
  <section class="chat-workspace" aria-label="实验室助手工作台">
    <div class="chat-shell">
      <header class="chat-header">
        <div class="header-copy">
          <h2>实验室助手</h2>
          <p>检索预约规则、查询实时开放实验室与设备，并在对话中校验生成待确认预约草稿。</p>
        </div>
        <div class="header-actions">
          <el-button
            :disabled="loading || !messages.length"
            :icon="RefreshRight"
            @click="reset"
          >
            新对话
          </el-button>
        </div>
      </header>

      <div class="chat-viewport">
        <div ref="list" class="messages" @scroll="trackScroll">
          <div v-if="!messages.length" class="empty-stage">
            <div class="empty-intro">
              <h3>直接提问或描述预约需求</h3>
              <p>助手会自动调用知识库与实时数据工具，确认预约前不会直接写入正式记录。</p>
            </div>

            <div class="capability-strip" aria-label="助手支持的能力">
              <div class="capability-item">
                <span class="cap-index">01</span>
                <div>
                  <strong>规则检索</strong>
                  <p>查询预约制度、开放要求与安全规范</p>
                </div>
              </div>
              <div class="capability-item">
                <span class="cap-index">02</span>
                <div>
                  <strong>实时资源查询</strong>
                  <p>获取当前开放实验室与正常可用设备</p>
                </div>
              </div>
              <div class="capability-item">
                <span class="cap-index">03</span>
                <div>
                  <strong>冲突校验与草稿确认</strong>
                  <p>校验时段并生成预约草稿，点击确认后提交审核</p>
                </div>
              </div>
            </div>

            <div class="prompt-section">
              <div class="prompt-heading">常用示例</div>
              <div class="prompt-grid">
                <button
                  v-for="item in starterPrompts"
                  :key="item.text"
                  type="button"
                  class="prompt-card"
                  @click="send(item.text)"
                >
                  <span class="prompt-category">{{ item.category }}</span>
                  <span class="prompt-text">{{ item.text }}</span>
                  <el-icon class="prompt-arrow"><ArrowRight /></el-icon>
                </button>
              </div>
            </div>
          </div>

          <div v-else class="message-list">
            <div
              v-for="(item, index) in messages"
              :key="index"
              :class="['msg-row', item.role === 'user' ? 'is-user' : 'is-assistant']"
            >
              <template v-if="item.role === 'user'">
                <article class="user-bubble">
                  <div class="plain">{{ item.content }}</div>
                </article>
              </template>

              <template v-else>
                <article class="assistant-card">
                  <div
                    v-if="item.tools.length || item.status"
                    class="trace-panel"
                    :aria-busy="Boolean(item.status)"
                  >
                    <div v-if="item.status" class="live-status" role="status">
                      <span class="status-dot" aria-hidden="true"></span>
                      <span>{{ item.status }}</span>
                    </div>
                    <div v-if="item.tools.length" class="tool-list">
                      <span
                        v-for="(tool, toolIndex) in item.tools"
                        :key="`${tool.label}-${toolIndex}`"
                        :class="['tool-chip', `is-${tool.state}`]"
                      >
                        <el-icon v-if="tool.state === 'running'" class="is-spin">
                          <Loading />
                        </el-icon>
                        <el-icon v-else-if="tool.state === 'done'">
                          <CircleCheck />
                        </el-icon>
                        <el-icon v-else>
                          <CircleClose />
                        </el-icon>
                        <span>{{ tool.label }}</span>
                      </span>
                    </div>
                  </div>

                  <div v-if="item.rendered" class="md-body" v-html="item.rendered"></div>
                  <div v-else-if="item.content" class="plain assistant-plain">
                    {{ item.content }}<span v-if="item.streaming" class="stream-caret" aria-hidden="true"></span>
                  </div>

                  <div v-if="item.error" class="msg-error" role="alert">
                    <el-icon><WarningFilled /></el-icon>
                    <span>{{ item.error }}</span>
                  </div>

                  <section
                    v-if="item.draft"
                    :class="['draft-card', `is-${getDraftState(item)}`]"
                    aria-label="预约确认信息"
                  >
                    <div class="draft-head">
                      <div class="draft-title-wrap">
                        <h4>
                          {{
                            item.confirmed
                              ? '预约已提交'
                              : getDraftState(item) === 'pending'
                                ? '待确认预约草稿'
                                : '预约草稿已失效'
                          }}
                        </h4>
                        <span v-if="item.reservationId" class="reservation-id">
                          编号 #{{ item.reservationId }}
                        </span>
                      </div>
                      <span :class="['draft-badge', `is-${getDraftState(item)}`]">
                        {{ getDraftBadgeLabel(item) }}
                      </span>
                    </div>

                    <dl class="draft-grid">
                      <div class="draft-field">
                        <dt>实验室</dt>
                        <dd>{{ item.draft.lab }}</dd>
                      </div>
                      <div class="draft-field">
                        <dt>预约设备</dt>
                        <dd>{{ item.draft.equipment || '仅预约实验室' }}</dd>
                      </div>
                      <div class="draft-field">
                        <dt>日期</dt>
                        <dd class="mono">{{ item.draft.date }}</dd>
                      </div>
                      <div class="draft-field">
                        <dt>时段</dt>
                        <dd class="mono">{{ item.draft.start_time }} – {{ item.draft.end_time }}</dd>
                      </div>
                      <div v-if="item.draft.remark" class="draft-field is-full">
                        <dt>备注</dt>
                        <dd>{{ item.draft.remark }}</dd>
                      </div>
                      <div
                        v-if="!item.confirmed && item.draft.expires_at"
                        class="draft-field is-full"
                      >
                        <dt>草稿有效期</dt>
                        <dd class="mono">截至 {{ formatExpireTime(item.draft.expires_at) }}</dd>
                      </div>
                    </dl>

                    <div class="draft-footer">
                      <span class="draft-hint">{{ getDraftHint(item) }}</span>
                      <div class="draft-actions">
                        <el-button
                          v-if="item.confirmed"
                          type="primary"
                          plain
                          size="small"
                          @click="router.push('/manager/my-reservation')"
                        >
                          查看我的预约
                        </el-button>
                        <el-button
                          v-else
                          type="primary"
                          size="small"
                          :loading="confirmingId === item.draft.confirmation_id"
                          :disabled="loading || getDraftState(item) !== 'pending'"
                          @click="confirm(item)"
                        >
                          确认预约
                        </el-button>
                      </div>
                    </div>
                  </section>
                </article>
              </template>
            </div>
          </div>
        </div>

        <button
          v-if="!followScroll && messages.length"
          type="button"
          class="scroll-bottom-btn"
          @click="followLatest"
        >
          <el-icon><ArrowDown /></el-icon>
          <span>回到底部</span>
        </button>
      </div>

      <form class="chat-composer" @submit.prevent="send()">
        <div class="composer-box">
          <el-input
            v-model="input"
            type="textarea"
            :autosize="{ minRows: 2, maxRows: 5 }"
            maxlength="2000"
            resize="none"
            aria-label="输入消息"
            placeholder="输入实验室、设备、规则问题，或说明想预约的实验室、日期和时段..."
            @keydown.enter="onEnter"
          />
          <div class="composer-bar">
            <div class="composer-meta">
              <span v-if="activeDraft" class="draft-active-tip">
                有待确认预约草稿，可点击上方按钮或回复「确认预约」提交
              </span>
              <span v-else>Enter 发送 · Shift + Enter 换行</span>
              <span v-if="input.length" class="char-count">{{ input.length }} / 2000</span>
            </div>
            <div class="composer-actions">
              <el-button
                v-if="loading"
                type="danger"
                plain
                @click="controller?.abort()"
              >
                停止生成
              </el-button>
              <el-button
                v-else
                type="primary"
                native-type="submit"
                :disabled="!input.trim()"
              >
                发送
              </el-button>
            </div>
          </div>
        </div>
      </form>
    </div>
  </section>
</template>

<script setup>
import { nextTick, onBeforeUnmount, reactive, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowDown,
  ArrowRight,
  CircleCheck,
  CircleClose,
  Loading,
  RefreshRight,
  WarningFilled,
} from '@element-plus/icons-vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { streamChat } from '@/api/ai'

const router = useRouter()

const starterPrompts = [
  { category: '资源查询', text: '目前有哪些实验室开放？各自的开放时间是什么？' },
  { category: '规则检索', text: '实验室预约有哪些规则和注意事项？' },
  { category: '设备查询', text: '帮我查一下开放实验室里有哪些可预约设备' },
  { category: '对话预约', text: '我想预约明天上午 09:00 到 11:00 的实验室，请先帮我查看开放的实验室' },
]

const input = ref('')
const list = ref()
const messages = ref([])
const loading = ref(false)
const activeDraft = ref(null)
const confirmingId = ref(null)
const controller = shallowRef(null)
const followScroll = ref(true)

function trackScroll() {
  const elem = list.value
  if (elem) followScroll.value = elem.scrollHeight - elem.clientHeight - elem.scrollTop < 48
}

function scrollLatest() {
  if (!followScroll.value) return
  void nextTick(() => {
    if (followScroll.value && list.value) list.value.scrollTop = list.value.scrollHeight
  })
}

function followLatest() {
  followScroll.value = true
  scrollLatest()
}

function reset() {
  if (loading.value) return
  messages.value = []
  activeDraft.value = null
  confirmingId.value = null
  input.value = ''
  followScroll.value = true
}

function onEnter(event) {
  if (event.shiftKey || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  void send()
}

function isDraftExpired(expiresAt) {
  if (!expiresAt) return false
  const timestamp = Date.parse(expiresAt)
  return Number.isFinite(timestamp) && timestamp <= Date.now()
}

function formatExpireTime(expiresAt) {
  const timestamp = Date.parse(expiresAt)
  if (!Number.isFinite(timestamp)) return expiresAt
  const date = new Date(timestamp)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

function getDraftState(item) {
  if (item.confirmed) return 'confirmed'
  if (isDraftExpired(item.draft?.expires_at)) return 'expired'
  if (activeDraft.value !== item.draft?.confirmation_id) return 'superseded'
  return 'pending'
}

function getDraftBadgeLabel(item) {
  const state = getDraftState(item)
  if (state === 'confirmed') return '已提交'
  if (state === 'expired') return '已过期'
  if (state === 'superseded') return '已失效'
  return '待确认'
}

function getDraftHint(item) {
  const state = getDraftState(item)
  if (state === 'confirmed') return '已进入管理员审核流程，可在「我的预约」查看进度。'
  if (state === 'expired') return '草稿已超过 15 分钟有效期，请重新发起预约。'
  if (state === 'superseded') return '已开始新的对话轮次，如需预约请重新生成草稿。'
  return '核对无误后点击确认，系统将正式提交预约。'
}

function upsertToolStep(tools, data) {
  const label = data?.label || '执行工具'
  const state = data?.state || 'running'
  if (state === 'running') {
    tools.push({ label, state })
    return
  }
  for (let i = tools.length - 1; i >= 0; i -= 1) {
    if (tools[i].label === label && tools[i].state === 'running') {
      tools[i].state = state
      return
    }
  }
  tools.push({ label, state })
}

async function run(payload, confirmedItem) {
  const item = reactive({
    role: 'assistant',
    content: '',
    rendered: '',
    status: '正在准备回答',
    tools: [],
    draft: null,
    confirmed: false,
    reservationId: null,
    error: '',
    streaming: true,
  })
  messages.value.push(item)
  loading.value = true
  if (confirmedItem) confirmingId.value = confirmedItem.draft?.confirmation_id || null
  controller.value = new AbortController()
  let raw = ''
  let animation = 0

  function paint() {
    const step = Math.max(1, Math.ceil((raw.length - item.content.length) / 12))
    item.content = raw.slice(0, item.content.length + step)
    scrollLatest()
    animation = item.content.length < raw.length ? requestAnimationFrame(paint) : 0
  }

  try {
    const result = await streamChat(payload, {
      signal: controller.value.signal,
      onEvent(event, data) {
        if (event === 'meta') item.status = data.status
        if (event === 'tool') {
          upsertToolStep(item.tools, data)
          item.status =
            data.state === 'running'
              ? `${data.label}…`
              : data.state === 'error'
                ? `${data.label}失败，正在整理结果…`
                : `${data.label}完成，正在生成回答…`
          scrollLatest()
        }
        if (event === 'draft') {
          item.draft = data
          activeDraft.value = data.confirmation_id
          scrollLatest()
        }
        if (event === 'delta') {
          item.status = ''
          raw += data.content
          if (!animation) animation = requestAnimationFrame(paint)
        }
      },
    })
    if (confirmedItem && result?.reservation_id) {
      confirmedItem.confirmed = true
      confirmedItem.reservationId = result.reservation_id
      activeDraft.value = null
    }
  } catch (error) {
    item.error = error.name === 'AbortError' ? '已停止接收回答' : error.message
    // A disconnected confirmation may already have committed. Its token can be retried.
  } finally {
    cancelAnimationFrame(animation)
    item.content = raw
    if (raw) item.rendered = DOMPurify.sanitize(marked.parse(raw, { breaks: true }))
    item.status = ''
    item.streaming = false
    loading.value = false
    confirmingId.value = null
    controller.value = null
    scrollLatest()
  }
}

async function send(question) {
  const content = (question ?? input.value).trim()
  if (!content || loading.value) return
  if (/^确认(预约)?[。！!]?$/.test(content) && activeDraft.value) {
    const selected = messages.value.find(
      (item) => item.draft?.confirmation_id === activeDraft.value,
    )
    if (selected) {
      input.value = ''
      await confirm(selected)
      return
    }
  }
  activeDraft.value = null
  input.value = ''
  messages.value.push({ role: 'user', content })
  const history = messages.value
    .filter((item) => item.content && !item.error)
    .slice(-20)
    .map(({ role, content: text }) => ({ role, content: text }))
  followLatest()
  await run({ messages: history })
}

async function confirm(item) {
  const token = item.draft?.confirmation_id
  if (
    loading.value ||
    !token ||
    item.confirmed ||
    token !== activeDraft.value ||
    isDraftExpired(item.draft?.expires_at)
  ) {
    return
  }
  messages.value.push({ role: 'user', content: '确认预约' })
  followLatest()
  await run({ messages: [], confirmation_id: token }, item)
}

onBeforeUnmount(() => controller.value?.abort())
</script>

<style scoped>
.chat-workspace {
  width: 100%;
  max-width: 1040px;
  height: 100%;
  min-height: 0;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
}

.chat-shell {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: var(--lab-radius-lg);
  box-shadow: var(--lab-shadow-sm);
  overflow: hidden;
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 22px;
  border-bottom: 1px solid var(--lab-border);
  background: var(--lab-surface);
  flex-shrink: 0;
}

.header-copy {
  min-width: 0;
}

.header-copy h2 {
  font-size: 18px;
  font-weight: 600;
  color: var(--lab-text);
  line-height: 1.3;
}

.header-copy p {
  margin-top: 4px;
  font-size: 13px;
  color: var(--lab-text-secondary);
}

.header-actions {
  flex-shrink: 0;
}

.chat-viewport {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: var(--lab-surface-muted);
}

.messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 22px;
}

/* 空状态引导 */
.empty-stage {
  max-width: 740px;
  margin: 18px auto 8px;
}

.empty-intro {
  margin-bottom: 20px;
}

.empty-intro h3 {
  font-size: 20px;
  font-weight: 600;
  color: var(--lab-text);
  letter-spacing: -0.01em;
}

.empty-intro p {
  margin-top: 6px;
  font-size: 14px;
  color: var(--lab-text-secondary);
}

.capability-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 24px;
}

.capability-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: var(--lab-radius-md);
}

.cap-index {
  font-family: var(--lab-font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--lab-accent);
  background: var(--lab-accent-soft);
  padding: 2px 6px;
  border-radius: 4px;
  flex-shrink: 0;
  margin-top: 1px;
}

.capability-item strong {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--lab-text);
}

.capability-item p {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--lab-text-secondary);
}

.prompt-heading {
  font-size: 12px;
  font-weight: 600;
  color: var(--lab-text-muted);
  margin-bottom: 10px;
}

.prompt-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.prompt-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  width: 100%;
  padding: 14px 36px 14px 14px;
  text-align: left;
  font: inherit;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: var(--lab-radius-md);
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.prompt-card:hover,
.prompt-card:focus-visible {
  border-color: var(--lab-accent);
  background: var(--lab-accent-soft);
  outline: none;
}

.prompt-category {
  font-size: 12px;
  font-weight: 500;
  color: var(--lab-accent);
}

.prompt-text {
  font-size: 13px;
  line-height: 1.5;
  color: var(--lab-text);
}

.prompt-arrow {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--lab-text-muted);
  font-size: 14px;
}

.prompt-card:hover .prompt-arrow {
  color: var(--lab-accent);
}

/* 消息流 */
.message-list {
  max-width: 820px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.msg-row {
  display: flex;
  width: 100%;
}

.msg-row.is-user {
  justify-content: flex-end;
}

.msg-row.is-assistant {
  justify-content: flex-start;
}

.user-bubble {
  max-width: min(640px, 86%);
  padding: 11px 15px;
  border-radius: 12px 12px 4px 12px;
  background: var(--lab-accent);
  color: #ffffff;
  font-size: 14px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.assistant-card {
  width: 100%;
  max-width: min(760px, 100%);
  padding: 15px 18px;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: 4px 12px 12px 12px;
  color: var(--lab-text);
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.trace-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-bottom: 11px;
  margin-bottom: 11px;
  border-bottom: 1px solid var(--lab-border);
}

.trace-panel:last-child {
  padding-bottom: 0;
  margin-bottom: 0;
  border-bottom: none;
}

.live-status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--lab-text-secondary);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--lab-accent);
  animation: pulse 1.2s ease-in-out infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}

.tool-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tool-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  font-size: 12px;
  line-height: 1.4;
  border-radius: 999px;
  border: 1px solid var(--lab-border);
  background: var(--lab-surface-muted);
  color: var(--lab-text-secondary);
}

.tool-chip.is-running {
  border-color: var(--lab-accent-border);
  background: var(--lab-accent-soft);
  color: var(--lab-accent);
}

.tool-chip.is-done {
  border-color: var(--lab-success-border);
  background: var(--lab-success-soft);
  color: var(--lab-success);
}

.tool-chip.is-error {
  border-color: var(--lab-danger-border);
  background: var(--lab-danger-soft);
  color: var(--lab-danger);
}

.is-spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.plain {
  white-space: pre-wrap;
}

.assistant-plain {
  font-size: 14px;
  color: var(--lab-text);
}

.stream-caret {
  display: inline-block;
  width: 2px;
  height: 1em;
  margin-left: 2px;
  vertical-align: -2px;
  background: var(--lab-accent);
  animation: pulse 0.9s steps(1) infinite;
}

/* Markdown 正文排版（恢复被全局重置的列表与表格样式） */
.md-body {
  font-size: 14px;
  line-height: 1.7;
  color: var(--lab-text);
}

.md-body :deep(p) {
  margin: 0 0 10px;
}

.md-body :deep(p:last-child) {
  margin-bottom: 0;
}

.md-body :deep(h1),
.md-body :deep(h2),
.md-body :deep(h3),
.md-body :deep(h4) {
  margin: 14px 0 8px;
  font-weight: 600;
  color: var(--lab-text);
  line-height: 1.4;
}

.md-body :deep(h3) {
  font-size: 15px;
}

.md-body :deep(ul) {
  list-style: disc;
  padding-left: 20px;
  margin: 6px 0 10px;
}

.md-body :deep(ol) {
  list-style: decimal;
  padding-left: 22px;
  margin: 6px 0 10px;
}

.md-body :deep(li) {
  margin: 4px 0;
}

.md-body :deep(strong) {
  font-weight: 600;
  color: var(--lab-text);
}

.md-body :deep(code) {
  font-family: var(--lab-font-mono);
  font-size: 12.5px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--lab-surface-subtle);
  color: var(--lab-text);
}

.md-body :deep(pre) {
  margin: 10px 0;
  padding: 12px 14px;
  overflow-x: auto;
  border-radius: var(--lab-radius-sm);
  background: var(--lab-surface-muted);
  border: 1px solid var(--lab-border);
}

.md-body :deep(pre code) {
  padding: 0;
  background: transparent;
}

.md-body :deep(blockquote) {
  margin: 10px 0;
  padding: 6px 12px;
  border-left: 3px solid var(--lab-accent-border);
  background: var(--lab-surface-muted);
  color: var(--lab-text-secondary);
}

.md-body :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 10px 0;
  font-size: 13px;
  display: block;
  overflow-x: auto;
}

.md-body :deep(th),
.md-body :deep(td) {
  border: 1px solid var(--lab-border);
  padding: 7px 10px;
  text-align: left;
  white-space: nowrap;
}

.md-body :deep(th) {
  background: var(--lab-surface-muted);
  font-weight: 600;
}

.msg-error {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  padding: 9px 12px;
  border-radius: var(--lab-radius-sm);
  border: 1px solid var(--lab-danger-border);
  background: var(--lab-danger-soft);
  color: var(--lab-danger);
  font-size: 13px;
}

/* 预约草稿卡片 */
.draft-card {
  margin-top: 14px;
  border-radius: var(--lab-radius-md);
  border: 1px solid var(--lab-accent-border);
  background: var(--lab-surface-muted);
  overflow: hidden;
}

.draft-card.is-confirmed {
  border-color: var(--lab-success-border);
}

.draft-card.is-expired,
.draft-card.is-superseded {
  border-color: var(--lab-border);
  opacity: 0.85;
}

.draft-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 14px;
  background: var(--lab-surface);
  border-bottom: 1px solid var(--lab-border);
}

.draft-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.draft-head h4 {
  font-size: 14px;
  font-weight: 600;
  color: var(--lab-text);
}

.reservation-id {
  font-family: var(--lab-font-mono);
  font-size: 12px;
  color: var(--lab-text-secondary);
}

.draft-badge {
  font-size: 12px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 4px;
  flex-shrink: 0;
}

.draft-badge.is-pending {
  background: var(--lab-warning-soft);
  color: var(--lab-warning);
  border: 1px solid var(--lab-warning-border);
}

.draft-badge.is-confirmed {
  background: var(--lab-success-soft);
  color: var(--lab-success);
  border: 1px solid var(--lab-success-border);
}

.draft-badge.is-expired,
.draft-badge.is-superseded {
  background: var(--lab-surface-subtle);
  color: var(--lab-text-muted);
  border: 1px solid var(--lab-border);
}

.draft-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
  margin: 0;
  padding: 13px 14px;
}

.draft-field {
  min-width: 0;
}

.draft-field.is-full {
  grid-column: 1 / -1;
}

.draft-field dt {
  font-size: 12px;
  color: var(--lab-text-muted);
  margin-bottom: 2px;
}

.draft-field dd {
  margin: 0;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--lab-text);
  overflow-wrap: anywhere;
}

.mono {
  font-family: var(--lab-font-mono);
  font-variant-numeric: tabular-nums;
}

.draft-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: var(--lab-surface);
  border-top: 1px solid var(--lab-border);
}

.draft-hint {
  font-size: 12px;
  color: var(--lab-text-secondary);
}

.draft-actions {
  flex-shrink: 0;
}

/* 回到底部悬浮按钮 */
.scroll-bottom-btn {
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1px solid var(--lab-border-strong);
  border-radius: 999px;
  background: var(--lab-surface);
  color: var(--lab-text);
  font: inherit;
  font-size: 12px;
  box-shadow: var(--lab-shadow-md);
  cursor: pointer;
}

.scroll-bottom-btn:hover {
  border-color: var(--lab-accent);
  color: var(--lab-accent);
}

/* 底部输入区 */
.chat-composer {
  padding: 12px 18px 14px;
  border-top: 1px solid var(--lab-border);
  background: var(--lab-surface);
  flex-shrink: 0;
}

.composer-box {
  max-width: 820px;
  margin: 0 auto;
  border: 1px solid var(--lab-border-strong);
  border-radius: var(--lab-radius-md);
  background: var(--lab-surface);
  padding: 8px 10px;
  transition: border-color 0.15s ease;
}

.composer-box:focus-within {
  border-color: var(--lab-accent);
}

.composer-box :deep(.el-textarea__inner) {
  border: none;
  box-shadow: none;
  padding: 4px 4px 6px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--lab-text);
  background: transparent;
}

.composer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 6px;
  border-top: 1px solid var(--lab-border);
}

.composer-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: var(--lab-text-muted);
  min-width: 0;
}

.draft-active-tip {
  color: var(--lab-accent);
  font-weight: 500;
}

.char-count {
  font-family: var(--lab-font-mono);
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.composer-actions {
  flex-shrink: 0;
}

@media (max-width: 768px) {
  .chat-header {
    padding: 12px 14px;
    align-items: flex-start;
  }

  .header-copy h2 {
    font-size: 16px;
  }

  .messages {
    padding: 14px 12px;
  }

  .capability-strip,
  .prompt-grid,
  .draft-grid {
    grid-template-columns: 1fr;
  }

  .draft-footer {
    flex-direction: column;
    align-items: flex-start;
  }

  .chat-composer {
    padding: 10px 12px;
  }

  .composer-meta {
    flex-wrap: wrap;
    gap: 6px;
  }
}
</style>
