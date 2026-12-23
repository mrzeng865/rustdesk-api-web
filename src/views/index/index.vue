<template>
  <div class="stat">
    <el-row :gutter="16" class="cards">
      <el-col :xs="12" :sm="8" :md="6" v-for="c in cards" :key="c.label">
        <el-card shadow="hover" class="card">
          <div class="card-label">{{ c.label }}</div>
          <div class="card-value">{{ c.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :xs="24" :md="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>{{ T('ConnTrend') }}</span>
              <el-radio-group v-model="trendDays" size="small" @change="loadTrend">
                <el-radio-button :value="7">7</el-radio-button>
                <el-radio-button :value="30">30</el-radio-button>
                <el-radio-button :value="90">90</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="trendRef" class="chart"></div>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">
              <span>{{ T('ConcurrencyTrend') }}</span>
              <el-radio-group v-model="concDays" size="small" @change="loadConcurrency">
                <el-radio-button :value="1">1</el-radio-button>
                <el-radio-button :value="3">3</el-radio-button>
                <el-radio-button :value="7">7</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="concRef" class="chart"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px">
      <el-col :xs="24" :md="12">
        <el-card shadow="hover">
          <template #header>{{ T('FromUserRank') }}</template>
          <el-table :data="userRankData" v-loading="loadingRank" size="small" border>
            <el-table-column type="index" label="#" width="50" align="center"/>
            <el-table-column :label="T('Username')" prop="name" min-width="140" show-overflow-tooltip/>
            <el-table-column :label="T('ConnCount')" prop="count" width="100" align="center"/>
            <el-table-column :label="T('TotalDuration')" width="130" align="center">
              <template #default="{row}">{{ formatDuration(row.duration) }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="hover">
          <template #header>{{ T('ToDeviceRank') }}</template>
          <el-table :data="deviceRank" v-loading="loadingRank" size="small" border>
            <el-table-column type="index" label="#" width="50" align="center"/>
            <el-table-column :label="T('Device')" prop="name" min-width="140" show-overflow-tooltip/>
            <el-table-column :label="T('Username')" width="120" show-overflow-tooltip>
              <template #default="{row}">{{ row.username || '-' }}</template>
            </el-table-column>
            <el-table-column :label="T('ConnCount')" prop="count" width="100" align="center"/>
            <el-table-column :label="T('TotalDuration')" width="130" align="center">
              <template #default="{row}">{{ formatDuration(row.duration) }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
  import { computed, onActivated, onBeforeUnmount, onMounted, ref } from 'vue'
  // 按需引入，避免把整个 echarts 打进共享 vendor chunk（会影响所有页面）
  import * as echarts from 'echarts/core'
  import { BarChart, LineChart } from 'echarts/charts'
  import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
  import { CanvasRenderer } from 'echarts/renderers'
  import { overview, trend, concurrency, rank, userRank } from '@/api/stat'
  import { T } from '@/utils/i18n'

  echarts.use([BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

  const ov = ref({
    today_conns: 0,
    week_conns: 0,
    month_conns: 0,
    total_conns: 0,
    current_conns: 0,
    today_peak_conns: 0,
    week_peak_conns: 0,
    online_peers: 0,
    total_peers: 0,
    active_users: 0,
    total_users: 0,
  })

  const cards = computed(() => [
    { label: T('CurrentConns'), value: ov.value.current_conns },
    { label: T('TodayPeak'), value: ov.value.today_peak_conns },
    { label: T('WeekPeak'), value: ov.value.week_peak_conns },
    { label: T('TodayConns'), value: ov.value.today_conns },
    { label: T('WeekConns'), value: ov.value.week_conns },
    { label: T('MonthConns'), value: ov.value.month_conns },
    { label: T('OnlinePeers'), value: `${ov.value.online_peers} / ${ov.value.total_peers}` },
    { label: T('ActiveUsers'), value: `${ov.value.active_users} / ${ov.value.total_users}` },
  ])

  const trendDays = ref(30)
  const concDays = ref(7)
  const userRankData = ref([])
  const deviceRank = ref([])
  const loadingRank = ref(false)

  const trendRef = ref(null)
  const concRef = ref(null)
  let trendChart = null
  let concChart = null

  const baseGrid = { left: 48, right: 16, top: 32, bottom: 32 }

  const loadOverview = async () => {
    const res = await overview().catch(_ => false)
    if (res) {
      ov.value = { ...ov.value, ...res.data }
    }
  }

  const loadTrend = async () => {
    const res = await trend({ days: trendDays.value }).catch(_ => false)
    if (!res || !trendChart) {
      return
    }
    const list = res.data || []
    trendChart.setOption({
      grid: baseGrid,
      tooltip: { trigger: 'axis' },
      legend: { data: [T('ConnCount'), T('Peak')] },
      xAxis: { type: 'category', data: list.map(i => i.date.slice(5)) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          name: T('ConnCount'),
          type: 'bar',
          data: list.map(i => i.conns),
          itemStyle: { color: '#409eff' },
        },
        {
          name: T('Peak'),
          type: 'line',
          smooth: true,
          data: list.map(i => i.peak),
          itemStyle: { color: '#f56c6c' },
        },
      ],
    })
  }

  const loadConcurrency = async () => {
    const res = await concurrency({ days: concDays.value }).catch(_ => false)
    if (!res || !concChart) {
      return
    }
    const list = res.data || []
    concChart.setOption({
      grid: baseGrid,
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: list.map(i => i.time) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          name: T('CurrentConns'),
          type: 'line',
          smooth: true,
          areaStyle: { opacity: 0.25 },
          data: list.map(i => i.conns),
          itemStyle: { color: '#67c23a' },
        },
      ],
    })
  }

  const loadRank = async () => {
    loadingRank.value = true
    const [u, d] = await Promise.all([
      userRank({ days: 30, limit: 10 }).catch(_ => false),
      rank({ kind: 'to', days: 30, limit: 10 }).catch(_ => false),
    ])
    loadingRank.value = false
    if (u) {
      userRankData.value = u.data || []
    }
    if (d) {
      deviceRank.value = d.data || []
    }
  }

  const formatDuration = (sec) => {
    const s = sec || 0
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    if (h > 0) {
      return `${h}h ${m}m`
    }
    if (m > 0) {
      return `${m}m`
    }
    return `${s}s`
  }

  const resize = () => {
    trendChart?.resize()
    concChart?.resize()
  }

  const loadAll = () => {
    loadOverview()
    loadTrend()
    loadConcurrency()
    loadRank()
  }

  onMounted(() => {
    trendChart = echarts.init(trendRef.value)
    concChart = echarts.init(concRef.value)
    window.addEventListener('resize', resize)
    loadAll()
  })

  onActivated(() => {
    loadAll()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', resize)
    trendChart?.dispose()
    concChart?.dispose()
    trendChart = null
    concChart = null
  })
</script>

<style scoped lang="scss">
  .cards {
    row-gap: 16px;
  }

  .card {
    :deep(.el-card__body) {
      padding: 14px 16px;
    }

    .card-label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
      margin-bottom: 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .card-value {
      font-size: 22px;
      font-weight: 600;
      line-height: 1.2;
    }
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .chart {
    height: 280px;
    width: 100%;
  }
</style>
