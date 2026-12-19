<template>
  <div class="edash">
    <!-- 页面标题 -->
    <div class="edash-page-head">
      <div>
        <h1 class="edash-title">{{ L(text.title) }}</h1>
        <p class="edash-subtitle">{{ L(text.subtitle) }}</p>
      </div>

      <v-text-field
        v-model="keyword"
        class="edash-search"
        density="compact"
        hide-details
        :placeholder="L(text.searchPlaceholder)"
        prepend-inner-icon="mdi-magnify"
        rounded="lg"
        variant="outlined"
      />
    </div>

    <!-- 筛选栏 -->
    <div class="ship-filters">
      <label v-for="f in filters" :key="f.key" class="ship-filter">
        <span>{{ L(f.label) }}</span>

        <v-select
          v-model="f.value"
          class="ship-filter__select"
          density="compact"
          hide-details
          :items="f.options.map(opt => ({ title: L(opt.label), value: opt.value }))"
          variant="outlined"
        />
      </label>
    </div>

    <!-- 汇总卡 -->
    <section class="edash-kpi-grid">
      <article v-for="item in summary" :key="item.key" class="edash-card edash-kpi">
        <div class="edash-kpi__head">
          <span class="edash-kpi__icon" :style="{ color: item.color, background: `${item.color}14` }">
            <v-icon :icon="item.icon" size="18" />
          </span>

          <span class="edash-kpi__label">{{ L(item.label) }}</span>
        </div>

        <div class="edash-kpi__value">{{ item.value }}</div>
      </article>
    </section>

    <!-- 运单明细表 -->
    <article class="edash-card">
      <div class="edash-panel__header">
        <div class="edash-panel__title">{{ L('shipments.detailTitle') }}</div>
        <span class="ship-count">{{ displayRows.length }} {{ L('common.demoRows') }}</span>
      </div>

      <!-- 已应用筛选 chips（与 ebooking FTableAppliedFilterBar 一致） -->
      <div v-if="appliedChips.length > 0" class="ship-applied-bar">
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
          v-model:page="currentPage"
          class="table-filter ship-vtable"
          density="compact"
          :headers="tableHeaders"
          hide-default-footer
          item-value="transaction"
          :items="displayRows"
          :items-per-page="pageSize"
        >
          <!-- 表头：直接复用 ebooking 的 FDataTableHeaders（hover 排序箭头 + 漏斗筛选） -->
          <template
            v-for="col in columns"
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
            <span class="edash-chip" :class="item.ledger === 'AR' ? 'edash-chip--ar' : 'edash-chip--ap'">
              {{ item.ledger }}
            </span>
          </template>
        </v-data-table>
      </div>

      <!-- 分页（与首页一致：Showing + 页码，无每页条数下拉） -->
      <div class="ship-pagination">
        <span>
          {{ L('tableFilter.showing', { from: showingFrom, to: showingTo, total: displayRows.length }) }}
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
  import { computed, reactive, ref } from 'vue'
  import FDataTableHeaders from '@/components/FDataTableHeaders.vue'
  import { useEastrongLocale } from '@/composables/useEastrongLocale'
  import { compareAmounts, useEastrongTable } from '@/composables/useEastrongTable'
  import {
    PAGES_TEXT,
    SHIPMENT_COLUMNS,
    SHIPMENT_ROWS,
    SHIPMENT_SUMMARY,
  } from '@/constants/eastrongPagesMock'

  defineOptions({ name: 'Shipments' })

  definePage({
    name: 'shipments',
    icon: 'mdi-package-variant-closed',
    menu: false,
    order: 1,
    meta: { keepAlive: false, requiresAuth: true, isLayout: true },
  })

  const { L } = useEastrongLocale()

  const text = PAGES_TEXT.shipments
  const summary = SHIPMENT_SUMMARY
  const columns = SHIPMENT_COLUMNS
  const keyword = ref('')
  const ALL = '__all__'

  const filters = reactive([
    { key: 'ledger', label: 'shipments.filters.ledger', value: ALL, options: [
      { value: ALL, label: 'common.all' }, { value: 'AR', label: 'AR' }, { value: 'AP', label: 'AP' },
    ] },
    { key: 'mode', label: 'shipments.filters.mode', value: ALL, options: [
      { value: ALL, label: 'common.all' }, { value: 'SEA', label: 'SEA' }, { value: 'AIR', label: 'AIR' }, { value: 'ROA', label: 'ROA' },
    ] },
    { key: 'currency', label: 'shipments.filters.currency', value: ALL, options: [
      { value: ALL, label: 'common.all' }, { value: 'CNY', label: 'CNY' }, { value: 'USD', label: 'USD' }, { value: 'HKD', label: 'HKD' },
    ] },
  ])

  const filterValue = key => filters.find(item => item.key === key)?.value

  /** 顶部筛选栏 + 搜索框过滤后的行（表头列筛选基于该结果） */
  const filteredRows = computed(() => {
    const kw = (keyword.value ?? '').trim().toLowerCase()
    const ledger = filterValue('ledger')
    const mode = filterValue('mode')
    const currency = filterValue('currency')
    return SHIPMENT_ROWS.filter(row => {
      if (ledger !== ALL && row.ledger !== ledger) return false
      if (mode !== ALL && row.mode !== mode) return false
      if (currency !== ALL && row.currency !== currency) return false
      if (kw) {
        const hay = `${row.account} ${row.transaction} ${row.job} ${row.house} ${row.master} ${row.vessel}`.toLowerCase()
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
      sortable: true,
      sort: NUMERIC_FIELDS.has(col.field) ? compareAmounts : undefined,
      align: NUMERIC_FIELDS.has(col.field) ? 'end' : 'start',
    })),
  )

  const pageSize = 5
  const {
    appliedChips, clearAllFilters, columnFilters, displayRows, getAvailableItems,
    removeChip, setColumnFilter, currentPage, totalPages, showingFrom, showingTo, visiblePages,
  } = useEastrongTable(filteredRows, tableHeaders, pageSize, () => L('tableFilter.blank'))
</script>

<style scoped lang="scss">
  .ship-filters {
    display: flex;
    gap: 24px;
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
    :deep(.v-field__input) { font-size: 14px; }
  }

  .ship-count { color: #94a3b8; font-size: 0.72rem; }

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

  /* 使用 ebooking 原生的 .table-filter 表头样式；此处仅补充与当前页面对齐的细节 */
  .ship-vtable {
    :deep(.v-data-table-header__content) {
      gap: 2px;
    }

    :deep(thead th) {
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
