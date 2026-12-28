<template>
  <div class="edash">
    <!-- 页面标题 -->
    <div class="edash-page-head">
      <div>
        <h1 class="edash-title">{{ L(text.title) }}</h1>
        <p class="edash-subtitle">{{ L(text.subtitle) }}</p>
      </div>
    </div>

    <!-- 筛选栏 -->
    <form class="ship-filters" @submit.prevent="search">
      <v-text-field
        v-model="draft.keyword"
        :aria-label="searchPlaceholder"
        class="edash-search"
        clearable
        density="compact"
        hide-details
        :placeholder="searchPlaceholder"
        prepend-inner-icon="mdi-magnify"
        rounded="lg"
        variant="outlined"
      />

      <label v-for="f in filters" :key="f.key" class="ship-filter">
        <span>{{ L(f.label) }}</span>

        <v-select
          v-model="draft[f.key]"
          class="ship-filter__select"
          density="compact"
          :disabled="!previewMode && f.key === 'mode'"
          hide-details
          :items="filterOptions[f.key]"
          variant="outlined"
        />
      </label>

      <div class="d-flex ga-2">
        <v-btn
          color="primary"
          :loading="loading"
          prepend-icon="mdi-magnify"
          :text="t('$vuetify.custom.dialog.btn.search')"
          type="submit"
          variant="flat"
        />

        <v-btn
          prepend-icon="mdi-refresh"
          :text="t('$vuetify.custom.dialog.btn.reset')"
          type="button"
          variant="outlined"
          @click="reset"
        />
      </div>
    </form>

    <!-- 汇总卡 -->
    <section :aria-busy="statisticsLoading" class="edash-kpi-grid">
      <article v-for="item in summary" :key="item.key" class="edash-card edash-kpi">
        <div class="edash-kpi__head">
          <span class="edash-kpi__icon" :style="{ color: item.color, background: `${item.color}14` }">
            <v-icon :icon="item.icon" size="18" />
          </span>

          <span class="edash-kpi__label">{{ L(item.label) }}</span>
        </div>

        <div class="edash-kpi__value" :title="item.value">{{ item.value }}</div>
      </article>
    </section>

    <!-- 运单明细表 -->
    <article class="edash-card">
      <div class="edash-panel__header">
        <div class="edash-panel__title">{{ L('shipments.detailTitle') }}</div>

        <v-btn
          v-if="loadError"
          :aria-label="t('$vuetify.custom.dialog.btn.reload')"
          icon="mdi-refresh"
          size="small"
          variant="text"
          @click="retry"
        />

        <span v-else-if="!loading" class="ship-count">
          {{ previewMode ? `${total} ${L('common.demoRows')}` : L('shipments.pageRows', { count: displayRows.length }) }}
        </span>
      </div>

      <!-- 已应用筛选 chips（与 ebooking FTableAppliedFilterBar 一致） -->
      <div v-if="REPORT_COLUMN_FILTERS_ENABLED && appliedChips.length > 0" class="ship-applied-bar">
        <button class="ship-applied-bar__clear" type="button" @click="clearAllFilters">
          {{ L('tableFilter.clearAll') }}
        </button>

        <span class="ship-applied-bar__label">{{ L('tableFilter.applied') }}:</span>

        <span
          v-for="chip in appliedChips"
          :key="`${chip.field}-${chip.value}`"
          class="ship-applied-chip"
        >
          {{ chip.label }}
          <v-icon icon="mdi-close" size="12" @click.stop="removeChip(chip)" />
        </span>
      </div>

      <div class="ship-table-wrap">
        <v-data-table
          v-model:page="tablePage"
          class="table-filter edash-report-table ship-vtable"
          density="compact"
          fixed-header
          :headers="tableHeaders"
          hide-default-footer
          :item-value="previewMode ? 'transaction' : 'key'"
          :items="displayRows"
          :items-per-page="previewMode ? pageSize : -1"
          :loading="loading"
          :no-data-text="loadError ? '' : L('tableFilter.noData')"
        >
          <!-- 表头：直接复用 ebooking 的 FDataTableHeaders（hover 排序箭头 + 漏斗筛选） -->
          <template
            v-for="col in REPORT_COLUMN_FILTERS_ENABLED ? columns : []"
            :key="`header-${col.field}`"
            #[`header.${col.field}`]="slotProps"
          >
            <FDataTableHeaders
              :get-available-items="getAvailableItems"
              :selected-values="columnFilters[col.field]"
              :slot-props="slotProps"
              :source-items="filteredRows"
              @update:filter="setColumnFilter"
            />
          </template>

          <!-- 账别列：AR/AP 徽章 -->
          <template #item.ledger="{ item }">
            <span v-if="item.ledger" class="edash-chip" :class="item.ledger === 'AR' ? 'edash-chip--ar' : 'edash-chip--ap'">
              {{ item.ledger }}
            </span>
          </template>
        </v-data-table>
      </div>

      <!-- 分页（与首页一致：Showing + 页码，无每页条数下拉） -->
      <div v-if="!loading && !loadError" class="ship-pagination">
        <span>
          {{ L(previewMode ? 'tableFilter.showing' : 'shipments.showingMatches', { from: showingFrom, to: showingTo, total }) }}
        </span>

        <div class="ship-pagination__pages">
          <button :disabled="currentPage === 1" type="button" @click="currentPage--">
            <v-icon icon="mdi-chevron-left" size="15" />
          </button>

          <template v-for="(page, index) in visiblePages" :key="`${page}-${index}`">
            <span v-if="page === '...'" class="ship-pagination__ellipsis">...</span>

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
    </article>
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import FDataTableHeaders from '@/components/FDataTableHeaders.vue'
  import { useEastrongLocale } from '@/composables/useEastrongLocale'
  import {
    compareAmounts, REPORT_PAGE_SIZE as pageSize, REPORT_COLUMN_FILTERS_ENABLED, useEastrongTable,
  } from '@/composables/useEastrongTable'
  import { useNetArApMatching } from '@/composables/useNetArApMatching'
  import { useNetArApStatistics } from '@/composables/useNetArApStatistics'
  import { EASTRONG_CURRENCY_OPTIONS } from '@/constants/eastrongDashboardMock'
  import {
    PAGES_TEXT,
    SHIPMENT_COLUMNS,
    SHIPMENT_ROWS,
    SHIPMENT_SUMMARY,
  } from '@/constants/eastrongPagesMock'
  import { previewMode } from '@/mock/eastrongPreview'

  defineOptions({ name: 'Shipments' })

  definePage({
    name: 'shipments',
    icon: 'mdi-package-variant-closed',
    menu: false,
    order: 1,
    meta: { keepAlive: false, requiresAuth: true, isLayout: true },
  })

  const { L, t } = useEastrongLocale()

  const text = PAGES_TEXT.shipments
  const columns = SHIPMENT_COLUMNS
  const ALL = ''
  const defaultQuery = () => ({ keyword: '', ledger: ALL, mode: ALL, currency: ALL })
  const draft = ref(defaultQuery())
  const applied = ref(defaultQuery())

  const filters = [
    { key: 'ledger', label: 'shipments.filters.ledger', options: [
      { value: ALL, label: 'common.all' }, { value: 'AR', label: 'AR' }, { value: 'AP', label: 'AP' },
    ] },
    { key: 'mode', label: 'shipments.filters.mode', options: [
      { value: ALL, label: 'common.all' }, { value: 'SEA', label: 'SEA' }, { value: 'AIR', label: 'AIR' }, { value: 'ROA', label: 'ROA' },
    ] },
    { key: 'currency', label: 'shipments.filters.currency', options: [
      { value: ALL, label: 'common.all' },
      ...EASTRONG_CURRENCY_OPTIONS.map(item => ({ value: item.value, label: item.value })),
    ] },
  ]

  const searchPlaceholder = computed(() => L(text.searchPlaceholder))
  const serverTable = previewMode ? null : useNetArApMatching(applied, pageSize)
  const { rows, loading, loadError, retry } = serverTable ?? { rows: ref(SHIPMENT_ROWS) }
  const statistics = previewMode ? null : useNetArApStatistics(applied)
  const statisticsLoading = statistics?.loading

  function search() {
    applied.value = { ...draft.value, keyword: draft.value.keyword?.trim() || '' }
  }

  function reset() {
    draft.value = defaultQuery()
    clearAllFilters()
    search()
  }

  const filterOptions = computed(() => {
    const result = {}
    for (const filter of filters) {
      const options = new Map(filter.options.map(opt => [opt.value, L(opt.label)]))
      if (!previewMode && filter.key === 'mode') {
        for (const row of rows.value) {
          const value = row[filter.key]
          if (value) options.set(value, value)
        }
        const selected = draft.value[filter.key]
        if (selected && !options.has(selected)) options.set(selected, selected)
      }
      result[filter.key] = Array.from(options, ([value, title]) => ({ title, value }))
    }
    return result
  })

  // 正式查询由后端分页匹配，选定账别时只显示匹配记录的对应一侧。
  const filteredRows = computed(() => {
    const { keyword, ledger, mode, currency } = applied.value
    if (!previewMode) return ledger ? rows.value.filter(row => row.ledger === ledger) : rows.value
    const kw = keyword.toLowerCase()
    return rows.value.filter(row => {
      if (ledger !== ALL && row.ledger !== ledger) return false
      if (mode !== ALL && row.mode !== mode) return false
      if (currency !== ALL && row.currency !== currency) return false
      if (kw) {
        const hay = [row.account, row.transaction, row.job, row.house, row.master, row.vessel].join(' ').toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  })

  /** 传给 v-data-table 的列定义；sortable=true 让 FDataTableHeaders 渲染排序箭头 */
  const NUMERIC_FIELDS = new Set(['invoiceTotal', 'localTotal'])
  const tableHeaders = computed(() =>
    columns.map(col => ({
      key: col.field,
      title: L(col.label),
      width: col.width,
      sortable: true,
      sort: NUMERIC_FIELDS.has(col.field) ? compareAmounts : undefined,
      align: NUMERIC_FIELDS.has(col.field) ? 'end' : 'start',
    })),
  )

  // 真实数据已按匹配记录分页，表格只筛选、排序本页展开的行，不再二次切页。
  const table = useEastrongTable(filteredRows, tableHeaders, pageSize, () => L('tableFilter.blank'))
  const {
    appliedChips, clearAllFilters, columnFilters, displayRows, getAvailableItems,
    removeChip, setColumnFilter, currentPage: tablePage,
  } = table
  const { currentPage, total, totalPages, showingFrom, showingTo, visiblePages } = serverTable ?? table

  // 统计卡由独立接口提供，不使用匹配总数或当页金额。
  const summary = computed(() => {
    if (previewMode) {
      return SHIPMENT_SUMMARY
    }
    const values = statistics.summary.value
    return SHIPMENT_SUMMARY.map(item => ({ ...item, value: values[item.key] || '—' }))
  })
</script>

<style scoped lang="scss">
  .ship-filters {
    display: flex;
    align-items: center;
    gap: 12px 20px;
    flex-wrap: wrap;
    padding: 14px 18px;
    background: #fff;
    border: 1px solid #eef1f6;
    border-radius: 12px;
  }

  .ship-filter {
    display: flex;
    align-items: center;
    gap: 10px;

    span { color: #64748b; font-size: 14px; font-weight: 600; white-space: nowrap; }

    /* 与首页一致：不强制 .v-field 高度，保留 Vuetify 原生 compact 尺寸让文字自然垂直居中；仅覆盖外观与字号 */
    &__select {
      width: 130px;

      :deep(.v-field) {
        border-radius: 6px;
        box-shadow: none !important;
      }

      :deep(.v-field__input),
      :deep(.v-select__selection-text) { font-size: 14px; }
    }
  }

  .edash-search {
    flex: 1 1 220px;
    min-width: 0;
    max-width: 360px;

    :deep(.v-field__input) { font-size: 14px; }
  }

  .ship-count { color: #94a3b8; font-size: 0.72rem; }

  .edash-kpi__value {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 已应用筛选 chips 栏 */
  .ship-applied-bar {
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

  .ship-applied-chip {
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

  .ship-table-wrap {
    margin-top: 8px;
    overflow-x: auto;
  }

  /* 使用 ebooking 原生的 .table-filter 表头样式；此处收紧内边距并保证单行展示 */
  .ship-vtable {
    :deep(.v-data-table-header__content) {
      gap: 2px;
    }

    :deep(thead th),
    :deep(tbody td) {
      padding: 0 10px;
      white-space: nowrap;
    }
  }

  /* 分页：与首页明细表分页样式保持一致 */
  .ship-pagination {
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
