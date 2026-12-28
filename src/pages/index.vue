<template>
  <div class="ardash">
    <!-- 页面标题与操作 -->
    <header class="ardash__head">
      <div class="ardash__title-wrap">
        <span aria-hidden="true" class="ardash__title-mark">
          <i /><i /><i /><i />
        </span>

        <h1>{{ L(text.title) }}</h1>
      </div>

      <div class="ardash__head-actions">
        <button :aria-busy="refreshing || statisticsLoading" class="ardash__action" type="button" @click="refreshData">
          <v-progress-circular v-if="refreshing || statisticsLoading" indeterminate size="16" width="2" />
          <v-icon v-else icon="mdi-refresh" size="16" />
          <span>{{ L(text.refreshData) }}</span>
        </button>

        <button class="ardash__action" type="button" @click="clearFilters">
          <v-icon icon="mdi-filter-remove-outline" size="16" />
          <span>{{ L(text.clearFilters) }}</span>
        </button>

        <v-menu location="bottom end">
          <template #activator="{ props }">
            <button
              :aria-busy="exporting"
              :aria-label="L(text.moreActions)"
              class="ardash__action ardash__action--icon"
              type="button"
              v-bind="props"
            >
              <v-progress-circular v-if="exporting" indeterminate size="16" width="2" />
              <v-icon v-else icon="mdi-dots-horizontal" size="18" />
            </button>
          </template>

          <v-list density="compact" min-width="190">
            <v-list-item prepend-icon="mdi-cog-outline" :title="L(text.customize)" @click="goSettings" />
            <v-list-item prepend-icon="mdi-open-in-new" :title="L(text.drillToInvoice)" @click="goShipments" />

            <v-list-item
              :disabled="exportDisabled"
              prepend-icon="mdi-download"
              :title="L(text.export)"
              @click="exportTransactions"
            />
          </v-list>
        </v-menu>
      </div>
    </header>

    <!-- 筛选区 -->
    <section class="ardash__filters">
      <label class="ardash-filter">
        <span class="ardash-filter__label">{{ L(text.period) }}</span>

        <FDatePicker
          v-model:date-value="filters.period"
          class="ardash-filter__date"
          :date-props="{ placeholder: L('common.all'), clearable: !previewMode }"
          :min-width="'100%'"
          type="month"
          value-format="yyyy/MM"
        />
      </label>

      <div class="ardash-filter">
        <span class="ardash-filter__label">{{ L(text.currency) }}</span>

        <v-menu v-model="currencyMenuOpen" :close-on-content-click="false" location="bottom start">
          <template #activator="{ props }">
            <button class="ardash-filter__control ardash-filter__control--button" type="button" v-bind="props">
              <span
                class="ardash-currency-values"
                :class="{ 'ardash-currency-values--empty': currencyDraft.length === 0 }"
              >{{ currencyDisplay }}</span>

              <v-icon class="ardash-filter__chevron" icon="mdi-chevron-down" size="14" />
            </button>
          </template>

          <v-card max-height="320" min-width="150">
            <v-list density="compact">
              <v-list-item
                v-for="option in currencyOptions"
                :key="option.value"
                @click="toggleCurrency(option.value)"
              >
                <template #prepend>
                  <v-icon
                    :icon="currencyDraft.includes(option.value) ? 'mdi-checkbox-marked' : 'mdi-checkbox-blank-outline'"
                    size="18"
                  />
                </template>

                <v-list-item-title>{{ option.value }}</v-list-item-title>
              </v-list-item>
            </v-list>
          </v-card>
        </v-menu>
      </div>

      <label v-if="BRANCH_FILTER_ENABLED" class="ardash-filter">
        <span class="ardash-filter__label">{{ L(text.branch) }}</span>

        <v-select
          v-model="filters.branch"
          class="ardash-filter__select"
          density="compact"
          hide-details
          :items="branchItems"
          variant="outlined"
        />
      </label>

      <label class="ardash-filter">
        <span class="ardash-filter__label">{{ L(text.agingMethod) }}</span>

        <v-select
          v-model="filters.agingMethod"
          class="ardash-filter__select"
          :clearable="!previewMode"
          density="compact"
          hide-details
          :items="agingMethodItems"
          :placeholder="L('common.all')"
          variant="outlined"
        />
      </label>

      <label class="ardash-filter">
        <span class="ardash-filter__label">{{ L(text.groupBy) }}</span>

        <v-select
          v-model="filters.groupBy"
          class="ardash-filter__select"
          density="compact"
          hide-details
          :items="groupByItems"
          variant="outlined"
        />
      </label>
    </section>

    <!-- 指标卡 -->
    <section :aria-busy="statisticsLoading" class="ardash__kpis">
      <article v-for="kpi in kpis" :key="kpi.key" class="ardash-kpi">
        <span
          class="ardash-kpi__icon"
          :style="{ color: kpi.color, background: `${kpi.color}14` }"
        >
          <v-icon :icon="kpi.icon" size="19" />
        </span>

        <div class="ardash-kpi__body">
          <span class="ardash-kpi__label">{{ L(kpi.label) }}</span>
          <strong class="ardash-kpi__value" :title="kpi.value">{{ kpi.value || '—' }}</strong>
          <small v-if="kpi.note" class="ardash-kpi__note">{{ L(kpi.note, kpi.noteParams) }}</small>
        </div>
      </article>
    </section>

    <!-- 图表区 -->
    <section :aria-busy="statisticsLoading" class="ardash__charts">
      <article class="ardash-card ardash-card--agents">
        <div class="ardash-card__head">
          <div class="ardash-card__title">
            {{ L(text.outstandingByAgent) }}
            <v-icon v-if="previewMode" icon="mdi-information-outline" size="14" :title="L(text.filterHint)" />
          </div>

          <div v-if="previewMode || agentChart.rows.length > 0" class="ardash-legend">
            <span v-for="item in agingLegend" :key="item.key" class="ardash-legend__item">
              <i :style="{ background: item.color }" />
              {{ L(item.label) }}
            </span>
          </div>
        </div>

        <div v-if="previewMode" class="agent-chart">
          <div class="agent-chart__plot" @mouseleave="agentTip = null">
            <div aria-hidden="true" class="agent-chart__grid">
              <i /><i /><i /><i /><i />
            </div>

            <div
              v-for="agent in EASTRONG_TOP_AGENTS"
              :key="agent.code"
              class="agent-chart__row"
              @mouseenter="openAgentTip(agent, $event)"
              @mousemove="moveAgentTip($event)"
            >
              <div class="agent-chart__name">
                <strong>{{ agent.code }}</strong>
                <span>{{ agent.name }}</span>
              </div>

              <div class="agent-chart__track agent-chart__track--stack">
                <span
                  v-for="(segment, index) in agent.segments"
                  :key="`${agent.code}-${agingLegend[index].key}`"
                  :style="{
                    width: `${(segment / chartMax) * 100}%`,
                    background: agingLegend[index].color,
                  }"
                />
              </div>
            </div>

            <div class="agent-chart__x">
              <span>0</span><span>5M</span><span>10M</span><span>15M</span><span>20M</span>
            </div>

            <div
              v-if="agentTip"
              class="agent-chart__tooltip"
              :style="{ left: `${agentTip.x}px`, top: `${agentTip.y}px` }"
            >
              <strong>{{ agentTip.code }}</strong>
              <span v-if="agentTip.name">{{ agentTip.name }}</span>

              <div v-for="line in agentTip.lines" :key="line.label" class="agent-chart__tooltip-line">
                <i :style="{ background: line.color }" />
                {{ line.label }} {{ line.value }}
              </div>
            </div>
          </div>
        </div>

        <div v-else-if="statisticsLoading" class="ardash-card__loading">
          <v-progress-circular color="primary" indeterminate size="28" width="3" />
        </div>

        <div v-else-if="agentChart.rows.length > 0" class="agent-chart">
          <div class="agent-chart__plot" @mouseleave="agentTip = null">
            <div aria-hidden="true" class="agent-chart__grid">
              <i /><i /><i /><i /><i />
            </div>

            <div
              v-for="agent in agentChart.rows"
              :key="agent.code"
              class="agent-chart__row"
              @mouseenter="openAgentTip(agent, $event)"
              @mousemove="moveAgentTip($event)"
            >
              <div class="agent-chart__name">
                <strong>{{ agent.code }}</strong>
                <span>{{ agent.name }}</span>
              </div>

              <div class="agent-chart__track">
                <span
                  v-for="segment in agent.segments"
                  :key="`${agent.code}-${agingLegend[segment.index].key}`"
                  :style="{
                    left: `${segment.left}%`,
                    width: `${segment.width}%`,
                    background: agingLegend[segment.index].color,
                  }"
                />
              </div>
            </div>

            <div class="agent-chart__x">
              <span v-for="(tick, index) in agentChart.ticks" :key="`${tick}-${index}`">{{ agentAmount(tick) }}</span>
            </div>

            <div
              v-if="agentTip"
              class="agent-chart__tooltip"
              :style="{ left: `${agentTip.x}px`, top: `${agentTip.y}px` }"
            >
              <strong>{{ agentTip.code }}</strong>
              <span v-if="agentTip.name">{{ agentTip.name }}</span>

              <div v-for="line in agentTip.lines" :key="line.label" class="agent-chart__tooltip-line">
                <i :style="{ background: line.color }" />
                {{ line.label }} {{ line.value }}
              </div>
            </div>
          </div>
        </div>

        <div v-else class="ardash-card__empty">—</div>

        <p v-if="agentNote" class="ardash-card__note">
          {{ agentNote }}
        </p>
      </article>

      <article class="ardash-card ardash-card--buckets">
        <div class="ardash-card__head">
          <div class="ardash-card__title">
            {{ L(text.agingBucketsByCurrency) }}
            <v-icon v-if="previewMode" icon="mdi-information-outline" size="14" :title="L(text.filterHint)" />
          </div>

          <div v-if="bucketSeries.length > 0" class="ardash-legend">
            <span
              v-for="series in bucketSeries"
              :key="series.key"
              class="ardash-legend__item"
            >
              <i :style="{ background: series.color }" />
              {{ series.name }}
            </span>
          </div>
        </div>

        <div v-if="!previewMode && statisticsLoading" class="ardash-card__loading">
          <v-progress-circular color="primary" indeterminate size="28" width="3" />
        </div>

        <div v-else-if="bucketSeries.length > 0" class="bucket-chart">
          <VueApexCharts
            :key="current"
            height="100%"
            :options="bucketOptions"
            :series="bucketSeries"
            type="bar"
          />
        </div>

        <div v-else class="ardash-card__empty">—</div>
      </article>
    </section>

    <!-- 明细表 -->
    <section class="ardash-card ardash-card--detail">
      <div class="ardash-card__head">
        <div class="ardash-card__title">
          {{ L(text.detailedArTransactions) }}
          <v-icon icon="mdi-information-outline" size="14" :title="L(text.filterHint)" />
        </div>

        <div class="ardash-detail-actions">
          <button type="button" @click="goShipments">
            <v-icon icon="mdi-open-in-new" size="14" />
            {{ L(text.drillToInvoice) }}
          </button>

          <button :aria-busy="exporting" :disabled="exportDisabled" type="button" @click="exportTransactions">
            <v-progress-circular v-if="exporting" indeterminate size="14" width="2" />
            <v-icon v-else icon="mdi-download" size="14" />
            {{ L(text.export) }}
          </button>
        </div>
      </div>

      <!-- 已应用列筛选 chips（与 ebooking 一致） -->
      <div v-if="REPORT_COLUMN_FILTERS_ENABLED && appliedChips.length > 0" class="ardash-applied-bar">
        <button class="ardash-applied-bar__clear" type="button" @click="clearAllColumnFilters">
          {{ L('tableFilter.clearAll') }}
        </button>

        <span class="ardash-applied-bar__label">{{ L('tableFilter.applied') }}:</span>

        <span
          v-for="chip in appliedChips"
          :key="`${chip.field}-${chip.value}`"
          class="ardash-applied-chip"
        >
          {{ chip.label }}
          <v-icon icon="mdi-close" size="12" @click.stop="removeChip(chip)" />
        </span>
      </div>

      <div class="ardash-table-wrap">
        <v-data-table-server
          v-if="!previewMode"
          v-model:page="currentPage"
          v-model:sort-by="sortBy"
          class="table-filter edash-report-table ardash-vtable"
          density="compact"
          fixed-header
          :headers="tableHeaders"
          hide-default-footer
          item-value="key"
          :items="rows"
          :items-length="total"
          :items-per-page="pageSize"
          :loading="refreshing"
          :no-data-text="loadError ? '' : L(text.noTransactions)"
        >
          <template v-if="REPORT_COLUMN_FILTERS_ENABLED" #header.code="{ column, getSortIcon }">
            <div class="v-data-table-header__content">
              {{ column.title }}
              <v-menu v-model="codeMenuOpen" :close-on-content-click="false" @update:model-value="codeDraft = accountCode">
                <template #activator="{ props }">
                  <v-btn
                    v-bind="props"
                    :aria-label="column.title"
                    :color="accountCode ? 'primary' : undefined"
                    density="compact"
                    icon="mdi-filter-variant"
                    size="small"
                    variant="text"
                    @click.stop
                  />
                </template>

                <form class="bg-surface pa-3" @submit.prevent="applyAccountCode(codeDraft)">
                  <v-text-field v-model="codeDraft" clearable density="compact" hide-details :label="column.title" />

                  <div class="d-flex justify-end mt-2">
                    <v-btn type="button" variant="text" @click="applyAccountCode('')">
                      {{ t('$vuetify.custom.dialog.btn.reset') }}
                    </v-btn>

                    <v-btn color="primary" type="submit">{{ t('$vuetify.custom.dialog.btn.confirm') }}</v-btn>
                  </div>
                </form>
              </v-menu>

              <v-icon class="v-data-table-header__sort-icon" :icon="getSortIcon(column)" size="16" />
            </div>
          </template>

          <!-- 账龄分档：翻译 + 橙色徽章 -->
          <template #item.agingBucket="{ item }">
            <span class="ardash-bucket">{{ L(item.agingBucket) }}</span>
          </template>
        </v-data-table-server>

        <v-data-table
          v-else
          v-model:page="currentPage"
          class="table-filter edash-report-table ardash-vtable"
          density="compact"
          fixed-header
          :headers="tableHeaders"
          hide-default-footer
          item-value="invoice"
          :items="displayRows"
          :items-per-page="pageSize"
        >
          <!-- 表头：复用 ebooking 的 FDataTableHeaders（hover 排序箭头 + 漏斗筛选） -->
          <template
            v-for="col in REPORT_COLUMN_FILTERS_ENABLED ? transactionColumns : []"
            :key="`header-${col.field}`"
            #[`header.${col.field}`]="slotProps"
          >
            <FDataTableHeaders
              :get-available-items="getAvailableItems"
              :selected-values="columnFilters[col.field]"
              :slot-props="slotProps"
              :source-items="visibleTransactions"
              @update:filter="setColumnFilter"
            />
          </template>

          <!-- 账龄分档：翻译 + 橙色徽章 -->
          <template #item.agingBucket="{ item }">
            <span class="ardash-bucket">{{ L(item.agingBucket) }}</span>
          </template>
        </v-data-table>
      </div>

      <div v-if="!loadError" class="ardash-pagination">
        <span>{{ L(text.showingTransactions, { from: showingFrom, to: showingTo, total }) }}</span>

        <div class="ardash-pagination__pages">
          <button :disabled="currentPage === 1" type="button" @click="currentPage--">
            <v-icon icon="mdi-chevron-left" size="15" />
          </button>

          <template v-for="(page, index) in visiblePages" :key="`${page}-${index}`">
            <span v-if="page === '...'" class="ardash-pagination__ellipsis">...</span>

            <button
              v-else
              :class="{ 'is-active': page === currentPage }"
              type="button"
              @click="currentPage = page"
            >
              {{ page }}
            </button>
          </template>

          <button :disabled="currentPage === totalPages" type="button" @click="currentPage++">
            <v-icon icon="mdi-chevron-right" size="15" />
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
  import { computed, onBeforeUnmount, ref, watch } from 'vue'
  import VueApexCharts from 'vue3-apexcharts'
  import { useRouter } from 'vue-router'
  import FDataTableHeaders from '@/components/FDataTableHeaders.vue'
  import FDatePicker from '@/components/FDatePicker.vue'
  import { mapArAgentChart } from '@/composables/mapArAgentChart'
  import { agingFields, formatAmount, formatChartAmount } from '@/composables/mapArReport'
  import { downloadReport, useArAgingSummary } from '@/composables/useArAgingSummary'
  import { useArStatistics } from '@/composables/useArStatistics'
  import { useEastrongLocale } from '@/composables/useEastrongLocale'
  import {
    compareAmounts, REPORT_PAGE_SIZE as pageSize, REPORT_COLUMN_FILTERS_ENABLED, useEastrongTable,
  } from '@/composables/useEastrongTable'
  import {
    EASTRONG_AGING_LEGEND,
    EASTRONG_AGING_METHOD_OPTIONS,
    EASTRONG_BRANCH_OPTIONS,
    EASTRONG_CURRENCY_BUCKETS,
    EASTRONG_CURRENCY_OPTIONS,
    EASTRONG_DASHBOARD_TEXT,
    EASTRONG_GROUP_BY_OPTIONS,
    EASTRONG_KPIS,
    EASTRONG_REPORT_PERIOD,
    EASTRONG_TOP_AGENTS,
    EASTRONG_TOP_AGENTS_COVERAGE,
    EASTRONG_TRANSACTION_COLUMNS,
    EASTRONG_TRANSACTIONS,
  } from '@/constants/eastrongDashboardMock'
  import { previewMode } from '@/mock/eastrongPreview'

  defineOptions({ name: 'Dashboard' })

  definePage({
    name: 'dashboard',
    icon: 'mdi-view-dashboard-outline',
    menu: true,
    order: 0,
    meta: { keepAlive: false, requiresAuth: true, isLayout: true },
  })

  const { L, current } = useEastrongLocale()
  const router = useRouter()

  const text = EASTRONG_DASHBOARD_TEXT
  const currencyOptions = EASTRONG_CURRENCY_OPTIONS
  const BRANCH_FILTER_ENABLED = false
  const branchOptions = EASTRONG_BRANCH_OPTIONS
  const agingMethodOptions = EASTRONG_AGING_METHOD_OPTIONS
  const groupByOptions = EASTRONG_GROUP_BY_OPTIONS
  const agingLegend = EASTRONG_AGING_LEGEND
  const transactionColumns = EASTRONG_TRANSACTION_COLUMNS
  const chartMax = 20

  const defaultFilters = () => ({
    period: previewMode ? EASTRONG_REPORT_PERIOD : null,
    currency: [],
    branch: 'all',
    agingMethod: previewMode ? 'invoiceDate' : null,
    groupBy: 'agent',
  })

  const filters = ref(defaultFilters())
  const currencyMenuOpen = ref(false)
  const currencyDraft = ref([...filters.value.currency])
  const currencyQueryDelay = 1000
  let currencyQueryTimer = null

  /** 未选币种视为全部；已选时显示首选项代码 + 剩余数量 */
  const currencyDisplay = computed(() => {
    const selected = currencyDraft.value
    if (selected.length === 0) return L('common.all')
    if (selected.length === 1) return selected[0]
    return `${selected[0]}+${selected.length - 1}`
  })

  /** v-select 选项：显示文案用 L() 翻译，值为业务代码 */
  const toItems = options => options.map(item => ({ title: L(item.label), value: item.value }))
  const branchItems = computed(() => toItems(branchOptions))
  const agingMethodItems = computed(() => toItems(agingMethodOptions))
  const groupByItems = computed(() => toItems(groupByOptions))

  const visibleTransactions = computed(() => {
    if (!previewMode || filters.value.period !== EASTRONG_REPORT_PERIOD) return []
    const branch = filters.value.branch
    const currencies = filters.value.currency

    return EASTRONG_TRANSACTIONS.filter(row => {
      const currencyMatch = currencies.length === 0 || currencies.includes(row.currency)
      const branchMatch = branch === 'all' || row.branch === branch
      return currencyMatch && branchMatch
    })
  })

  /* ============ 明细表：v-data-table + FDataTableHeaders（与 ebooking 一致） ============ */
  /** 列定义；sortable=true 让 FDataTableHeaders 渲染排序箭头，金额列右对齐 */
  const MONEY_FIELDS = new Set(['amount', 'localCny'])
  const compareDates = (a, b) => Date.parse(a) - Date.parse(b)
  const tableHeaders = computed(() =>
    transactionColumns.map(col => ({
      key: col.field,
      title: L(col.label),
      width: col.width,
      sortable: previewMode || Object.hasOwn(agingFields, col.field),
      sort: MONEY_FIELDS.has(col.field) || col.field === 'agingDays'
        ? compareAmounts
        : ['invoiceDate', 'dueDate'].includes(col.field) ? compareDates : undefined,
      filterLabel: col.field === 'agingBucket' ? L : undefined,
      align: MONEY_FIELDS.has(col.field) ? 'end' : 'start',
    })),
  )

  const previewTable = useEastrongTable(visibleTransactions, tableHeaders, pageSize, () => L('tableFilter.blank'))
  const {
    appliedChips, clearAllFilters: clearAllColumnFilters, columnFilters, displayRows, getAvailableItems,
    removeChip, setColumnFilter,
  } = previewTable
  const serverTable = previewMode ? null : useArAgingSummary(filters, currencyOptions.length, pageSize)
  const accountCode = serverTable?.accountCode ?? ref('')
  const statistics = previewMode ? null : useArStatistics(filters, currencyOptions.length)
  const { loading: statisticsLoading } = statistics ?? {}
  const dashboard = computed(() => statistics?.dashboard.value ?? null)
  const kpis = computed(() => {
    if (previewMode) return EASTRONG_KPIS
    const amounts = dashboard.value.amounts
    const percents = dashboard.value.percents
    return EASTRONG_KPIS.map(({ key, label, icon, color }) => {
      const momNote = key === 'totalDue' && dashboard.value.momChangePct && dashboard.value.exchangeRateDate
      const rateNote = key === 'localEquivalent' && dashboard.value.exchangeRateDate
      return {
        key,
        label,
        icon: key === 'totalDue' ? 'mdi-cash-multiple' : icon,
        color,
        value: amounts[key],
        note: percents[key]
          ? 'dashboard.kpiNotes.ofTotal'
          : momNote
            ? dashboard.value.momDirection === 'down' ? 'dashboard.kpiNotes.exchangeDown' : 'dashboard.kpiNotes.exchange'
            : rateNote ? 'dashboard.kpiNotes.exchangeRate' : null,
        noteParams: percents[key]
          ? { percent: percents[key] }
          : momNote
            ? { period: dashboard.value.exchangeRateDate, change: dashboard.value.momChangePct }
            : rateNote ? { period: dashboard.value.exchangeRateDate } : undefined,
      }
    })
  })

  const agentChart = computed(() => mapArAgentChart((dashboard.value?.agents ?? []).map(agent => ({
    code: agent.key,
    name: agent.name,
    segments: agent.segments,
  }))))
  const agentAmount = value => previewMode ? `${value.toFixed(1)}M` : formatChartAmount(value)
  const agentTip = ref(null)
  const agentTipLines = agent => previewMode
    ? agingLegend.map((item, index) => ({
      label: L(item.label),
      value: `${agent.segments[index].toFixed(1)}M`,
      color: item.color,
    }))
    : agent.segments.map(segment => ({
      label: L(agingLegend[segment.index].label),
      value: formatAmount(segment.value),
      color: agingLegend[segment.index].color,
    }))
  const placeAgentTip = event => {
    const plot = event.currentTarget.closest('.agent-chart__plot')
    const rect = plot.getBoundingClientRect()
    return {
      x: Math.min(Math.max(event.clientX - rect.left + 12, 8), Math.max(rect.width - 188, 8)),
      y: Math.min(Math.max(event.clientY - rect.top + 12, 8), Math.max(rect.height - 96, 8)),
    }
  }
  const openAgentTip = (agent, event) => {
    agentTip.value = { code: agent.code, name: agent.name, lines: agentTipLines(agent), ...placeAgentTip(event) }
  }
  const moveAgentTip = event => {
    if (agentTip.value) {
      Object.assign(agentTip.value, placeAgentTip(event))
    }
  }
  const agentNote = computed(() => {
    if (previewMode) return L(text.topAgentsNote, { percent: EASTRONG_TOP_AGENTS_COVERAGE })
    return dashboard.value.topOverduePercent
      ? L(text.topAgentsNote, { percent: dashboard.value.topOverduePercent })
      : ''
  })

  const { currentPage, total, totalPages, showingFrom, showingTo, visiblePages } = serverTable ?? previewTable
  const {
    rows, sortBy, loading: refreshing, loadError, exporting, exportDisabled,
  } = serverTable ?? {}
  const codeMenuOpen = ref(false)
  const codeDraft = ref('')
  const applyAccountCode = value => {
    accountCode.value = value?.trim() || ''
    codeMenuOpen.value = false
  }

  const bucketSeries = computed(() => {
    if (previewMode) {
      return EASTRONG_CURRENCY_BUCKETS.series.map(item => ({
        key: item.key,
        name: L(item.name),
        color: item.color,
        data: item.data,
      }))
    }
    const buckets = dashboard.value.agingByCurrency
    if (!buckets) {
      return []
    }
    return EASTRONG_CURRENCY_BUCKETS.series.map(item => ({
      key: item.key,
      name: L(item.name),
      color: item.color,
      data: buckets[item.key],
    }))
  })

  const bucketOptions = computed(() => ({
    chart: {
      type: 'bar',
      stacked: true,
      fontFamily: 'Inter, sans-serif',
      toolbar: { show: false },
      animations: { enabled: false },
    },
    colors: bucketSeries.value.map(item => item.color),
    plotOptions: {
      bar: {
        columnWidth: '46%',
        borderRadius: 2,
        dataLabels: { position: 'center' },
      },
    },
    dataLabels: {
      enabled: previewMode,
      formatter: value => `${Number(value).toFixed(1)}M`,
      style: { fontSize: '11px', fontWeight: 600, colors: ['#ffffff'] },
      background: { enabled: false },
    },
    xaxis: {
      categories: EASTRONG_CURRENCY_BUCKETS.categories.map(item => L(item)),
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: { fontSize: '10px', colors: '#64748b' },
        hideOverlappingLabels: true,
      },
    },
    yaxis: {
      min: previewMode ? 0 : undefined,
      max: previewMode ? 60 : undefined,
      tickAmount: 6,
      title: {
        text: L(text.outstandingCnyEquivalent),
        style: { fontSize: '10px', color: '#94a3b8', fontWeight: 400 },
      },
      labels: {
        formatter: value => previewMode ? `${value.toFixed(0)}M` : formatChartAmount(value),
        style: { fontSize: '10px', colors: '#94a3b8' },
      },
    },
    grid: {
      borderColor: '#cbd5e1',
      strokeDashArray: 0,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
      padding: { top: 0, right: 10, bottom: 0, left: 8 },
    },
    legend: { show: false },
    tooltip: {
      enabled: true,
      shared: true,
      intersect: false,
      followCursor: true,
      y: { formatter: value => previewMode ? `${Number(value).toFixed(1)}M` : formatAmount(value) },
    },
  }))

  const sameCurrencies = (left, right) =>
    left.length === right.length && left.every(value => right.includes(value))

  const applyCurrencyFilter = () => {
    currencyQueryTimer = null
    if (sameCurrencies(currencyDraft.value, filters.value.currency)) {
      return
    }
    filters.value.currency = [...currencyDraft.value]
  }

  const scheduleCurrencyFilter = () => {
    if (currencyQueryTimer) {
      clearTimeout(currencyQueryTimer)
    }
    currencyQueryTimer = setTimeout(applyCurrencyFilter, currencyQueryDelay)
  }

  const flushCurrencyFilter = () => {
    if (!currencyQueryTimer) {
      return
    }
    clearTimeout(currencyQueryTimer)
    applyCurrencyFilter()
  }

  const toggleCurrency = value => {
    const values = [...currencyDraft.value]
    const index = values.indexOf(value)
    if (index >= 0) {
      values.splice(index, 1)
    } else {
      values.push(value)
    }
    currencyDraft.value = values
    scheduleCurrencyFilter()
  }

  watch(currencyMenuOpen, open => {
    if (!open) {
      flushCurrencyFilter()
    }
  })

  onBeforeUnmount(() => {
    if (currencyQueryTimer) {
      clearTimeout(currencyQueryTimer)
    }
  })

  const clearFilters = () => {
    if (currencyQueryTimer) {
      clearTimeout(currencyQueryTimer)
      currencyQueryTimer = null
    }
    filters.value = defaultFilters()
    currencyDraft.value = [...filters.value.currency]
    if (serverTable) accountCode.value = ''
    clearAllColumnFilters()
    currencyMenuOpen.value = false
  }

  const refreshData = () => {
    flushCurrencyFilter()
    statistics?.refresh()
    if (serverTable) serverTable.refresh()
    else currentPage.value = 1
  }

  const goShipments = () => router.push('/shipments')
  const goSettings = () => router.push('/settings')

  const exportTransactions = () => {
    if (serverTable) return serverTable.downloadExcel()
    const header = transactionColumns.map(column => `"${L(column.label)}"`).join(',')
    const rows = displayRows.value.map(row =>
      transactionColumns
        .map(column => {
          const value = column.field === 'agingBucket' ? L(row[column.field]) : row[column.field]
          return `"${String(value ?? '').replaceAll('"', '""')}"`
        })
        .join(','),
    )
    const blob = new Blob([`\uFEFF${[header, ...rows].join('\n')}`], {
      type: 'text/csv;charset=utf-8',
    })
    downloadReport(blob, 'ar-transactions.csv')
  }
</script>

<style lang="scss" scoped>
  .ardash {
    width: 100%;
    padding: 20px 24px 28px;
    background: #f5f7fa;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .ardash__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }

  .ardash__title-wrap {
    display: flex;
    align-items: center;
    gap: 10px;

    h1 {
      margin: 0;
      color: #0f172a;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
  }

  .ardash__title-mark {
    width: 18px;
    height: 18px;
    display: flex;
    align-items: flex-end;
    gap: 2px;

    i {
      width: 3px;
      border-radius: 1px;
      background: #2563eb;
    }

    i:nth-child(1) { height: 8px; }
    i:nth-child(2) { height: 15px; }
    i:nth-child(3) { height: 11px; }
    i:nth-child(4) { height: 18px; }
  }

  .ardash__head-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .ardash__action {
    height: 32px;
    padding: 0 10px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1px solid #e2e8f0;
    border-radius: 7px;
    background: #fff;
    color: #475569;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: border-color 0.15s ease, color 0.15s ease;

    &:hover { border-color: #bfdbfe; color: #2563eb; }

    &--icon { width: 32px; padding: 0; justify-content: center; }
  }

  .ardash__filters {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    padding: 12px;
    border: 1px solid #e8edf4;
    border-radius: 9px;
    background: #fff;
  }

  .ardash-filter {
    position: relative;
    width: 220px;
    flex: 0 0 220px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;

    &__label {
      color: #64748b;
      font-size: 12px;
      font-weight: 600;
    }

    &__control {
      width: 100%;
      height: 42px; /* 与 Vuetify density=compact 原生高度一致 */
      padding: 0 12px;
      display: flex;
      align-items: center;
      gap: 6px;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      background: #fff;
      color: #334155;
      font-size: 14px;

      select {
        width: 100%;
        min-width: 0;
        border: 0;
        outline: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        appearance: none;
        cursor: pointer;
      }

      &--button { cursor: pointer; text-align: left; }

      .ardash-currency-values {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;

        &--empty { color: #94a3b8; }
      }
    }

    &__chevron { margin-left: auto; color: #94a3b8; }

    /* 复用项目日期组件：用原生 density=compact 尺寸，仅覆盖边框外观与字号 */
    &__date {
      width: 100%;

      :deep(.v-field) {
        border-radius: 6px;
        box-shadow: none !important;
      }

      :deep(.v-field__input) {
        color: #334155;
        font-size: 14px;
      }

      :deep(.v-field__append-inner) {
        color: #94a3b8;
      }
    }

    /* 下拉用 Vuetify 原生最小尺寸（density=compact）；尺寸走组件默认，仅覆盖边框外观与字号 */
    &__select {
      width: 100%;

      :deep(.v-field) {
        border-radius: 6px;
        box-shadow: none !important;
      }

      :deep(.v-field__input),
      :deep(.v-select__selection-text) {
        font-size: 14px;
      }
    }
  }

  .ardash-currency-flags {
    display: inline-flex;
    align-items: center;
    gap: 1px;

    i { font-style: normal; font-size: 14px; line-height: 1; }
  }

  .ardash__kpis {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 10px;

    @media (max-width: 1200px) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    @media (max-width: 760px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  .ardash-kpi {
    min-width: 0;
    padding: 10px;
    display: flex;
    align-items: flex-start;
    gap: 7px;
    border: 1px solid #e8edf4;
    border-radius: 9px;
    background: #fff;
    box-shadow: 0 1px 2px rgb(15 23 42 / 0.02);

    &__icon {
      width: 26px;
      height: 26px;
      flex-shrink: 0;
      border-radius: 50%;
      display: grid;
      place-items: center;
    }

    &__body {
      min-width: 0;
      display: flex;
      flex-direction: column;
    }

    &__label {
      color: #64748b;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    &__value {
      margin-top: 4px;
      color: #0f172a;
      font-size: 16px;
      font-weight: 700;
      letter-spacing: -0.03em;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__note {
      margin-top: 3px;
      color: #94a3b8;
      font-size: 12px;
      white-space: nowrap;
    }
  }

  .ardash__charts {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
    gap: 14px;
    align-items: stretch;

    @media (max-width: 1280px) { grid-template-columns: minmax(0, 1fr); }
  }

  .ardash-card {
    min-width: 0;
    padding: 14px 16px;
    border: 1px solid #e8edf4;
    border-radius: 9px;
    background: #fff;
    box-shadow: 0 1px 2px rgb(15 23 42 / 0.02);

    &--agents,
    &--buckets {
      display: flex;
      flex-direction: column;
      height: 100%;
    }

    &__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    &__title {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #0f172a;
      font-size: 16px;
      font-weight: 700;

      .v-icon { color: #94a3b8; }
    }

    &__note {
      margin: 8px 0 0;
      color: #94a3b8;
      font-size: 12px;
    }

    &__empty,
    &__loading {
      display: grid;
      place-items: center;
      min-height: 246px;
    }

    &__empty { color: #94a3b8; }
  }

  .ardash-legend {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;

    &__item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: #64748b;
      font-size: 12px;

      i {
        width: 9px;
        height: 9px;
        border-radius: 2px;
      }
    }
  }

  .agent-chart {
    --agent-label-width: 268px;
    --agent-code-width: 78px;

    flex: 1;
    margin-top: 12px;

    &__plot {
      position: relative;
      min-width: 0;
    }

    &__grid {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 18px;
      left: var(--agent-label-width);
      pointer-events: none;

      i {
        position: absolute;
        top: 0;
        bottom: 0;
        border-left: 1px solid #cbd5e1;
      }

      i:nth-child(1) { left: 0; }
      i:nth-child(2) { left: 25%; }
      i:nth-child(3) { left: 50%; }
      i:nth-child(4) { left: 75%; }
      i:nth-child(5) { left: 100%; }
    }

    &__row {
      position: relative;
      height: 21.7px;
      display: grid;
      grid-template-columns: var(--agent-label-width) minmax(0, 1fr);
      align-items: center;
      cursor: default;
    }

    &__name {
      min-width: 0;
      padding-right: 12px;
      display: flex;
      align-items: center;
      gap: 20px;
      color: #475569;

      strong {
        width: var(--agent-code-width);
        flex-shrink: 0;
        font-size: 12px;
        font-weight: 600;
        text-align: right;
        white-space: nowrap;
      }
      span {
        min-width: 0;
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    &__track {
      position: relative;
      z-index: 1;
      height: 12px;
      overflow: hidden;
      border-radius: 2px;

      span { position: absolute; top: 0; height: 100%; }

      &--stack {
        display: flex;

        span { position: static; flex-shrink: 0; }
      }
    }

    &__x {
      margin-left: var(--agent-label-width);
      display: flex;
      justify-content: space-between;
      color: #94a3b8;
      font-size: 12px;
    }

    &__tooltip {
      position: absolute;
      z-index: 3;
      min-width: 176px;
      padding: 8px 10px;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      background: #fff;
      box-shadow: 0 8px 20px rgb(15 23 42 / 0.12);
      color: #334155;
      font-size: 12px;
      pointer-events: none;

      strong,
      span { display: block; }

      span { margin-top: 2px; color: #64748b; }
    }

    &__tooltip-line {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 4px;

      i {
        width: 8px;
        height: 8px;
        border-radius: 2px;
      }
    }
  }

  .bucket-chart {
    flex: 1;
    margin-top: 12px;
    min-width: 0;
    min-height: 278px;
    overflow: visible;

    :deep(.apexcharts-tooltip) { z-index: 4; }
    :deep(.apexcharts-gridline) { stroke: #cbd5e1; }
    :deep(.vue-apexcharts),
    :deep(.apexcharts-canvas) {
      width: 100%;
      height: 100%;
    }
  }

  .ardash-detail-actions {
    display: flex;
    align-items: center;
    gap: 8px;

    button {
      height: 28px;
      padding: 0 10px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border: 1px solid #dbe4f0;
      border-radius: 6px;
      background: #f8fafc;
      color: #475569;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;

      &:hover:not(:disabled) { border-color: #bfdbfe; color: #2563eb; }
      &:disabled { cursor: not-allowed; opacity: 0.5; }
    }
  }

  /* 已应用筛选 chips 栏（与 ebooking 一致） */
  .ardash-applied-bar {
    margin-top: 12px;
    padding: 6px 10px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    border-bottom: 1px solid #e2e8f0;

    &__clear {
      padding: 2px 8px;
      border: 0;
      border-radius: 4px;
      background: transparent;
      color: #2563eb;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;

      &:hover { background: #eff6ff; }
    }

    &__label { color: #64748b; font-size: 12px; }
  }

  .ardash-applied-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 4px;
    background: #dbeafe;
    color: #1e40af;
    font-size: 12px;
    font-weight: 500;

    .v-icon { cursor: pointer; opacity: 0.7; &:hover { opacity: 1; } }
  }

  .ardash-table-wrap {
    width: 100%;
    margin-top: 12px;
    overflow-x: auto;
  }

  /* 使用 ebooking 原生的 .table-filter 表头样式；此处收紧内边距并保证单行展示 */
  .ardash-vtable {
    :deep(.v-data-table-header__content) {
      gap: 2px;
    }

    :deep(thead th),
    :deep(tbody td) {
      padding: 0 10px;
      white-space: nowrap;
    }
  }

  .ardash-bucket {
    color: #b45309;
    font-weight: 600;
  }

  .ardash-pagination {
    margin-top: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: #94a3b8;
    font-size: 12px;

    &__pages {
      display: flex;
      align-items: center;
      gap: 4px;

      button {
        min-width: 24px;
        height: 24px;
        padding: 0 5px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px solid #e2e8f0;
        border-radius: 5px;
        background: #fff;
        color: #64748b;
        font-size: 12px;
        cursor: pointer;

        &:disabled { cursor: not-allowed; opacity: 0.45; }

        &.is-active {
          border-color: #2563eb;
          background: #2563eb;
          color: #fff;
          font-weight: 700;
        }
      }
    }

    &__ellipsis { padding: 0 2px; }
  }
</style>
