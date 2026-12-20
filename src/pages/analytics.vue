<template>
  <div class="edash">
    <!-- TODO：原页面内容暂不显示，代码保留在下方 v-if=false 块中，接入接口后恢复 -->
    <div class="todo-placeholder">
      <v-icon class="todo-placeholder__icon" icon="mdi-construction" size="44" />
      <h1 class="todo-placeholder__title">{{ L("common.todoTitle") }}</h1>
      <p class="todo-placeholder__desc">{{ L("common.todoDesc") }}</p>
    </div>

    <template v-if="false">
      <div class="edash">
        <!-- 页面标题 -->
        <div class="edash-page-head">
          <div>
            <h1 class="edash-title">{{ L(text.title) }}</h1>
            <p class="edash-subtitle">{{ L(text.subtitle) }}</p>
          </div>

          <div class="analytics-basis">
            <span>{{ L('analytics.agingBasis') }}</span>

            <button
              v-for="b in bases"
              :key="b"
              class="edash-period-btn"
              :class="{ 'edash-period-btn--active': b === activeBasis }"
              type="button"
              @click="activeBasis = b"
            >
              {{ L(b) }}
            </button>
          </div>
        </div>

        <!-- KPI -->
        <section class="edash-kpi-grid">
          <article v-for="kpi in kpis" :key="kpi.key" class="edash-card edash-kpi">
            <div class="edash-kpi__head">
              <span class="edash-kpi__label">{{ L(kpi.label) }}</span>
            </div>

            <div class="edash-kpi__value" :style="{ color: kpi.color }">{{ kpi.value }}</div>
            <EastrongSparkline :color="kpi.color" :values="kpi.trend" />
          </article>
        </section>

        <!-- 账龄分布 + 逾期趋势 -->
        <section class="analytics-row analytics-row--main">
          <article class="edash-card edash-panel">
            <div class="edash-panel__header">
              <div class="edash-panel__title">{{ L('analytics.agingTitle') }} · {{ L(activeBasis) }}</div>
              <span class="edash-panel__select">{{ L("analytics.outstandingAR") }}</span>
            </div>

            <div class="analytics-aging-bar">
              <span
                v-for="seg in aging"
                :key="seg.label"
                :style="{ width: seg.value + '%', background: seg.color }"
              />
            </div>

            <div class="analytics-aging-legend">
              <div v-for="seg in aging" :key="seg.label" class="edash-legend-row">
                <i class="edash-dot" :style="{ background: seg.color }" />
                <span>{{ L(seg.label) }}</span>
                <strong>{{ seg.value }}% · {{ seg.amount }}</strong>
              </div>
            </div>
          </article>

          <article class="edash-card edash-panel">
            <div class="edash-panel__header">
              <div class="edash-panel__title">{{ L("analytics.overdueTrendTitle") }}</div>
              <span class="edash-panel__select">{{ L("analytics.byMonthHKD") }}</span>
            </div>

            <div class="analytics-chart">
              <VueApexCharts
                height="240"
                :options="trendOptions"
                :series="trendSeries"
                type="area"
              />
            </div>
          </article>
        </section>

        <!-- 币种分布 + 客户排行 + 运输方式 + 应收应付 -->
        <section class="analytics-row analytics-row--grid">
          <article class="edash-card edash-panel">
            <div class="edash-panel__title">{{ L("analytics.currencyTitle") }}</div>

            <div class="analytics-list">
              <div v-for="item in currencies" :key="item.label" class="edash-legend-row">
                <i class="edash-dot" :style="{ background: item.color }" />
                <span>{{ L(item.label) }}</span>
                <strong>{{ item.percent }}%</strong>
              </div>
            </div>
          </article>

          <article class="edash-card edash-panel">
            <div class="edash-panel__title">{{ L("analytics.accountsTitle") }}</div>

            <div class="analytics-list">
              <div v-for="item in accounts" :key="item.name" class="analytics-rank">
                <div class="analytics-rank__row">
                  <span>{{ item.name }}</span>
                  <strong>{{ item.amount.toFixed(1) }}M</strong>
                </div>

                <div class="edash-bar-track">
                  <div class="edash-bar-fill" :style="{ width: item.pct + '%', background: '#3b82f6' }" />
                </div>
              </div>
            </div>
          </article>

          <article class="edash-card edash-panel">
            <div class="edash-panel__title">{{ L("analytics.modesTitle") }}</div>

            <div class="analytics-list">
              <div v-for="item in modes" :key="item.label" class="edash-legend-row">
                <i class="edash-dot" :style="{ background: item.color }" />
                <span>{{ L(item.label) }}</span>
                <strong>{{ item.percent }}%</strong>
              </div>
            </div>
          </article>

          <article class="edash-card edash-panel">
            <div class="edash-panel__title">{{ L("analytics.arapTitle") }}</div>

            <div class="analytics-arap">
              <div v-for="item in arap" :key="item.label" class="analytics-arap__col">
                <div class="analytics-arap__bar" :style="{ height: (item.value / 42.6 * 100) + '%', background: item.color }" />
                <span>{{ L(item.label) }}</span>
                <strong>{{ item.value }}M</strong>
              </div>
            </div>
          </article>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import VueApexCharts from 'vue3-apexcharts'
  import EastrongSparkline from '@/components/dashboard/EastrongSparkline.vue'
  import { useEastrongLocale } from '@/composables/useEastrongLocale'
  import {
    ANALYTICS_AGING,
    ANALYTICS_AGING_BASIS,
    ANALYTICS_ARAP,
    ANALYTICS_CURRENCY,
    ANALYTICS_KPIS,
    ANALYTICS_MODES,
    ANALYTICS_OVERDUE_TREND,
    ANALYTICS_TOP_ACCOUNTS,
    PAGES_TEXT,
  } from '@/constants/eastrongPagesMock'

  defineOptions({ name: 'Analytics' })

  definePage({
    name: 'analytics',
    icon: 'mdi-chart-bar',
    menu: false,
    order: 2,
    meta: { keepAlive: false, requiresAuth: true, isLayout: true },
  })

  const { L } = useEastrongLocale()

  const text = PAGES_TEXT.analytics
  const kpis = ANALYTICS_KPIS
  const aging = ANALYTICS_AGING
  const bases = ANALYTICS_AGING_BASIS
  const currencies = ANALYTICS_CURRENCY
  const accounts = ANALYTICS_TOP_ACCOUNTS
  const modes = ANALYTICS_MODES
  const arap = ANALYTICS_ARAP
  const activeBasis = ref(bases[0])

  const trendSeries = computed(() => [
    { name: L('analytics.overdueSeries'), data: ANALYTICS_OVERDUE_TREND.values },
  ])

  const trendOptions = computed(() => ({
    chart: {
      type: 'area',
      fontFamily: 'Inter, sans-serif',
      toolbar: { show: false },
      animations: { enabled: false },
      zoom: { enabled: false },
    },
    colors: ['#3b82f6'],
    stroke: { curve: 'smooth', width: 2 },
    fill: {
      type: 'gradient',
      gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.02, stops: [0, 100] },
    },
    dataLabels: { enabled: false },
    grid: { borderColor: '#eef1f6', strokeDashArray: 4 },
    xaxis: { categories: ANALYTICS_OVERDUE_TREND.months, labels: { style: { colors: '#94a3b8', fontSize: '11px' } } },
    yaxis: {
      labels: {
        formatter: value => value.toFixed(1) + 'M',
        style: { colors: '#94a3b8', fontSize: '11px' },
      },
    },
    tooltip: { y: { formatter: value => 'HK$ ' + value.toFixed(1) + 'M' } },
  }))
</script>

<style scoped lang="scss">
  .todo-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 360px;
    gap: 10px;
    text-align: center;

    &__icon { color: #93a4bd; }
    &__title { color: #0f172a; font-size: 1.4rem; font-weight: 700; }
    &__desc { color: #94a3b8; font-size: 0.85rem; }
  }

  .analytics-basis {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;

    > span { color: #64748b; font-size: 0.78rem; font-weight: 600; margin-right: 4px; }
  }

  .analytics-row {
    display: grid;
    gap: 16px;

    &--main { grid-template-columns: 1.2fr 1fr; }
    &--grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }

  .analytics-aging-bar {
    display: flex;
    height: 22px;
    border-radius: 6px;
    overflow: hidden;
    margin-top: 20px;

    span { display: block; height: 100%; }
  }

  .analytics-aging-legend {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 18px;
  }

  .analytics-chart { width: 100%; margin-top: 12px; }

  .analytics-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 20px;
  }

  .analytics-rank {
    display: flex;
    flex-direction: column;
    gap: 6px;

    &__row {
      display: flex;
      align-items: center;
      font-size: 0.75rem;
      color: #475569;

      strong { margin-left: auto; color: #0f172a; }
    }
  }

  .analytics-arap {
    height: 200px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 32px;
    margin-top: 16px;

    &__col {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      height: 100%;

      span { color: #64748b; font-size: 0.7rem; }
      strong { color: #0f172a; font-size: 0.78rem; }
    }

    &__bar {
      width: 48px;
      border-radius: 4px 4px 0 0;
      margin-top: auto;
    }
  }

  @media (max-width: 1100px) {
    .analytics-row--main,
    .analytics-row--grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
</style>
