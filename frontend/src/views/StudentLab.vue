<template>
  <main class="booking-page" v-loading="loading">
    <header>
      <h2>实验室预约</h2>
      <el-select v-if="labs.length" v-model="labId" filterable aria-label="切换实验室" size="large">
        <template #prefix
          ><el-icon><OfficeBuilding /></el-icon
        ></template>
        <el-option v-for="room in labs" :key="room.id" :value="room.id" :label="room.name">
          {{ room.name }} <small v-if="room.location">· {{ room.location }}</small>
        </el-option>
      </el-select>
    </header>
    <template v-if="lab">
      <section class="filters">
        <div class="location">
          <strong
            ><el-icon><Location /></el-icon>{{ lab.location || lab.name }}</strong
          >
          <span>容纳 {{ lab.capacity }} 人</span>
          <span v-if="lab.open_time || lab.close_time"
            >{{ lab.open_time || '—' }} – {{ lab.close_time || '—' }} 开放</span
          >
        </div>
        <div class="pickers">
          <el-date-picker
            v-model="slot.date"
            aria-label="预约日期"
            type="date"
            format="MM 月 DD 日"
            value-format="YYYY-MM-DD"
            :clearable="false"
            :disabled-date="disabledPastDate"
            :editable="false"
          />
          <el-time-picker
            v-model="slot.start"
            aria-label="开始时间"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="开始"
            :clearable="false"
          />
          <span>至</span>
          <el-time-picker
            v-model="slot.end"
            aria-label="结束时间"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="结束"
            :clearable="false"
          />
        </div>
      </section>
      <p v-if="equipmentError" class="warning">
        设备清单加载失败 <el-button link type="primary" @click="loadEquipment">重新加载</el-button>
      </p>
      <p v-if="periodState === 'failed'" class="warning">
        暂时无法查询时段 <el-button link type="primary" @click="loadPeriods()">重新查询</el-button>
      </p>
      <p v-else-if="day.issue" class="warning">{{ day.issue }}</p>
      <div class="room">
        <div class="space">
          <LabViewer
            :items="sceneItems"
            :page="page"
            :pages="pages"
            @select="select"
            @page="changePage"
          />
          <div class="legend" aria-label="状态图例">
            <span><i style="background: #418362"></i>可预约</span>
            <span><i style="background: #ef8432"></i>已选中</span>
            <span><i style="background: #c34c41"></i>已占用</span>
            <span><i style="background: #87847f"></i>维修中</span>
          </div>
        </div>
        <section class="details" aria-label="预约详情">
          <div class="detail-head">
            <h3>预约对象</h3>
            <span class="status" :style="{ '--status': selected.color }" aria-live="polite">
              <i></i>{{ selected.label }}
            </span>
          </div>
          <el-select
            :model-value="selected.id ?? 'room'"
            aria-label="选择预约对象"
            @change="(value) => select(value === 'room' ? null : value)"
            size="large"
          >
            <template #prefix
              ><el-icon><component :is="selected.item ? 'Monitor' : 'OfficeBuilding'" /></el-icon
            ></template>
            <el-option
              v-for="option in resources"
              :key="option.id ?? 'room'"
              :value="option.id ?? 'room'"
              :label="option.name"
            >
              {{ option.name }} · {{ option.label }}
            </el-option>
          </el-select>
          <div class="facts" v-if="selected.item">
            <span v-if="selected.item.spec">{{ selected.item.spec }}</span>
            <span>登记数量 {{ selected.item.quantity }}</span>
          </div>
          <p v-else class="facts">{{ lab.name }}</p>
          <p v-if="intro" class="intro">{{ intro }}</p>
          <section class="times">
            <h3>
              <el-icon><Clock /></el-icon>空闲时段
            </h3>
            <p v-if="selected.state === 'repair'">设备维修中，暂不可预约。</p>
            <p v-else-if="selected.state === 'none'">暂无可用设备。</p>
            <p v-else-if="periodState !== 'ready'">
              {{ periodState === 'loading' ? '正在查询…' : '时段查询失败' }}
            </p>
            <p v-else-if="!suggestions.length">当天没有空闲时段，请选择其他日期。</p>
            <div v-else class="quick-times">
              <button
                v-for="time in suggestions"
                :key="time.start"
                :aria-pressed="slot.start === time.start && slot.end === time.end"
                @click="Object.assign(slot, time)"
              >
                {{ time.start }} – {{ time.end }}
              </button>
            </div>
          </section>
          <div class="summary">
            <div>
              {{ slot.date }}<strong>{{ slot.start }} – {{ slot.end }}</strong>
            </div>
            <p v-if="selected.state === 'busy'" role="status">该时段已占用，请选择其他时间。</p>
            <el-button type="primary" size="large" :disabled="!canBook" @click="reviewing = true">
              <el-icon><Calendar /></el-icon>{{ selected.item ? '预约设备' : '预约实验室' }}
            </el-button>
          </div>
        </section>
      </div>
      <el-dialog
        v-model="reviewing"
        title="确认预约"
        width="440px"
        :close-on-click-modal="false"
        :show-close="!submitting"
        :close-on-press-escape="!submitting"
      >
        <dl>
          <dt>实验室</dt>
          <dd>{{ lab.name }}</dd>
          <dt>预约对象</dt>
          <dd>{{ selected.name }}</dd>
          <dt>日期</dt>
          <dd>{{ slot.date }}</dd>
          <dt>时间</dt>
          <dd>{{ slot.start }} – {{ slot.end }}</dd>
        </dl>
        <el-input
          v-model="remark"
          type="textarea"
          :rows="2"
          maxlength="255"
          placeholder="备注（选填）"
          aria-label="预约备注"
        />
        <p v-if="!canBook" class="warning">{{ day.issue || '该时段暂不可预约，请重新选择。' }}</p>
        <template #footer>
          <el-button :disabled="submitting" @click="reviewing = false">返回</el-button>
          <el-button type="primary" :loading="submitting" :disabled="!canBook" @click="submit"
            >提交预约</el-button
          >
        </template>
      </el-dialog>
    </template>
    <el-empty v-else-if="!loading" :description="loadError ? '实验室加载失败' : '暂无开放的实验室'">
      <el-button v-if="loadError" @click="loadLabs">重新加载</el-button>
    </el-empty>
  </main>
</template>
<script setup>
import { computed } from 'vue'
import LabViewer from '@/components/LabViewer.vue'
import { useLabBooking } from '@/composables/useLabBooking'
import { clock, descriptionOf, localDate } from '@/utils/labSchedule'
const {
  labs,
  labId,
  lab,
  loading,
  loadError,
  loadLabs,
  equipmentError,
  loadEquipment,
  slot,
  periodState,
  loadPeriods,
  day,
  free,
  resources,
  sceneItems,
  selected,
  select,
  page,
  pages,
  changePage,
  canBook,
  reviewing,
  remark,
  submitting,
  submit
} = useLabBooking()

const intro = computed(() => descriptionOf(selected.value.item || lab.value))
function disabledPastDate(date) {
  return localDate(date) < localDate(new Date())
}
// 快选按整点切分，首尾保留不足一小时的空档。上方时间框支持跨段预约。
const suggestions = computed(() => {
  const list = []
  for (const [from, to] of free.value) {
    for (let start = from; start < to;) {
      const end = Math.min(to, (Math.floor(start / 60) + 1) * 60)
      list.push({ start: clock(start), end: clock(end) })
      start = end
    }
  }
  return list
})
</script>
<style scoped>
.booking-page {
  max-width: 1440px;
  margin: auto;
  min-height: 320px;
  font-variant-numeric: tabular-nums;
}
header,
.filters,
.location,
.location strong,
.pickers,
.detail-head,
.summary div,
h3,
.legend,
.legend span,
.status,
.facts {
  display: flex;
  align-items: center;
  gap: 8px;
}
header,
.filters,
.detail-head,
.summary div {
  justify-content: space-between;
}
header {
  margin-bottom: 18px;
}
header .el-select {
  width: 280px;
}
.filters,
.details {
  padding: 22px;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: var(--lab-radius-lg);
  box-shadow: var(--lab-shadow-sm);
  min-width: 0;
}
.filters {
  margin-bottom: 16px;
  padding: 14px 18px;
  flex-wrap: wrap;
  gap: 14px;
  border-radius: var(--lab-radius-md);
}
.location,
.facts {
  color: var(--lab-text-secondary);
  flex-wrap: wrap;
  gap: 6px 14px;
  overflow-wrap: anywhere;
}
.location strong {
  color: var(--lab-text);
}
.location strong .el-icon {
  color: var(--lab-accent);
  font-size: 17px;
}
.location span {
  font-size: 13px;
}
.pickers {
  display: grid;
  grid-template-columns: 1.35fr 1fr auto 1fr;
  width: 395px;
  max-width: 100%;
  font-size: 13px;
  color: var(--lab-text-muted);
}
.pickers :deep(.el-date-editor) {
  width: 100%;
  min-width: 0;
}
.pickers :deep(.el-input__wrapper) {
  height: 37px;
}
.room {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(310px, 26vw, 370px);
  gap: 18px;
}
.space {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.space .viewer {
  flex: 1;
}
.legend {
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px 20px;
  padding-top: 14px;
  font-size: 13px;
  color: var(--lab-text-secondary);
}
i:not(.el-icon) {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--status);
}
.details {
  display: flex;
  flex-direction: column;
  gap: 15px;
}
h3 {
  font-size: 16px;
}
.status {
  font-size: 13px;
  color: var(--lab-text-secondary);
}
.facts,
.intro,
.times p {
  font-size: 13px;
  color: var(--lab-text-secondary);
  overflow-wrap: anywhere;
}
.facts {
  margin-top: -6px;
}
.intro {
  max-height: 78px;
  overflow: auto;
}
.times {
  border-top: 1px solid var(--lab-border);
  padding-top: 16px;
}
.times h3 {
  font-size: 14px;
  margin-bottom: 12px;
}
.quick-times {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  max-height: 202px;
  overflow: auto;
  scrollbar-width: thin;
}
.quick-times button {
  padding: 0 3px;
  border: 1px solid var(--lab-border);
  color: var(--lab-text-secondary);
  background: var(--lab-surface-muted);
  border-radius: 9px;
  font: inherit;
  font-size: 13px;
  height: 34px;
  cursor: pointer;
}
.quick-times button:hover,
.quick-times button[aria-pressed='true'] {
  border-color: var(--lab-accent);
  color: var(--lab-accent);
  background: var(--lab-accent-soft);
}
.summary {
  margin-top: auto;
  border-top: 1px solid var(--lab-border);
  padding-top: 16px;
}
.summary .el-button {
  margin-top: 14px;
  width: 100%;
  height: 44px;
  font-size: 16px;
}
.summary .el-icon {
  margin-right: 8px;
}
.warning,
.summary p {
  margin: 8px 0 12px;
  font-size: 14px;
  color: var(--lab-danger);
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 14px 20px;
  margin: 0 0 24px;
}
dd {
  margin: 0;
  text-align: right;
  font-weight: 600;
  overflow-wrap: anywhere;
}
@media (max-width: 1120px) {
  .filters {
    padding: 12px;
  }
  .details {
    padding: 17px;
  }
  .room {
    gap: 12px;
  }
}
@media (max-width: 820px) {
  .room {
    grid-template-columns: 1fr;
  }
  header {
    margin-bottom: 12px;
  }
  header .el-select {
    width: 54%;
  }
  .filters {
    gap: 10px;
    margin-bottom: 12px;
  }
  .pickers {
    width: 100%;
    gap: 5px;
  }
  .pickers :deep(.el-input__wrapper) {
    padding: 0 7px;
    font-size: 13px;
  }
  .pickers :deep(.el-input__prefix-inner > *:last-child) {
    margin-right: 4px;
  }
  .location {
    gap: 4px 10px;
    font-size: 13px;
  }
  .legend {
    padding-top: 10px;
    font-size: 12px;
    gap: 12px;
  }
  .legend span {
    gap: 5px;
  }
  .details {
    gap: 12px;
  }
  .quick-times {
    grid-template-columns: repeat(auto-fit, minmax(116px, 1fr));
    max-height: 160px;
  }
}
@media (max-width: 385px) {
  .pickers :deep(.el-input__prefix) {
    display: none;
  }
  .pickers :deep(.el-input__inner) {
    text-align: center;
  }
}
</style>
