import Decimal from 'decimal.js'
import { computed, ref, toValue, watch } from 'vue'

export const REPORT_PAGE_SIZE = 200
// 仅控制报表列头的筛选菜单，不影响顶部查询或列排序。
export const REPORT_COLUMN_FILTERS_ENABLED = false

export function compareAmounts(a, b) {
  const parse = value => {
    const text = String(value ?? '').trim().replaceAll(',', '')
    return /^[-+]?\d+(?:\.\d+)?$/.test(text) ? new Decimal(text) : null
  }
  const x = parse(a)
  const y = parse(b)
  if (!x || !y) {
    return Number(Boolean(x)) - Number(Boolean(y))
  }
  return x.cmp(y)
}

export function columnValues(row, column) {
  const raw = row[column.filterNewKey || column.key]
  const values = column.filterIsArr && Array.isArray(raw) ? raw : [raw]
  return values.map(value => {
    const filtered = column.filterValue ? column.filterValue(value, row) : value
    return String(filtered ?? '').trim()
  })
}

export function columnLabel(column, value, blankLabel) {
  if (value === '') {
    return blankLabel
  }
  return column.filterLabel ? column.filterLabel(value) : value
}

// 筛选保留原始值，翻译只用于展示。排序和切页由 v-data-table 在筛选后执行。
export function useEastrongTable(items, headers, pageSize, blankLabel) {
  const columnFilters = ref({})
  const activeFilters = computed(() => headers.value
    .filter(column => columnFilters.value[column.key]?.length)
    .map(column => ({ column, values: columnFilters.value[column.key] })))

  // 统计某一列的可选值时，仅应用其他列的条件。
  const getAvailableItems = excludedKey => {
    const active = activeFilters.value.filter(({ column }) => column.key !== excludedKey)
    const rows = toValue(items)
    if (active.length === 0) {
      return rows
    }
    return rows.filter(row => active.every(({ column, values }) =>
      columnValues(row, column).some(value => values.includes(value)),
    ))
  }
  const displayRows = computed(() => getAvailableItems())
  const appliedChips = computed(() => activeFilters.value.flatMap(({ column, values }) =>
    values.map(value => ({
      field: column.key,
      value,
      label: `${column.title}: ${columnLabel(column, value, toValue(blankLabel))}`,
    })),
  ))
  const setColumnFilter = (field, values) => {
    columnFilters.value = { ...columnFilters.value, [field]: values }
  }
  const removeChip = ({ field, value }) => {
    setColumnFilter(field, columnFilters.value[field].filter(item => item !== value))
  }
  const clearAllFilters = () => {
    columnFilters.value = {}
  }

  const total = computed(() => displayRows.value.length)
  const pagination = useEastrongPagination(total, pageSize)
  watch(displayRows, () => {
    pagination.currentPage.value = 1
  })

  return {
    appliedChips, clearAllFilters, columnFilters, displayRows, getAvailableItems,
    removeChip, setColumnFilter, ...pagination,
  }
}

export function useEastrongPagination(total, pageSize) {
  const currentPage = ref(1)
  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
  const showingFrom = computed(() => total.value ? (currentPage.value - 1) * pageSize + 1 : 0)
  const showingTo = computed(() => Math.min(currentPage.value * pageSize, total.value))
  const visiblePages = computed(() => {
    const last = totalPages.value
    const page = currentPage.value
    if (last <= 5) {
      return Array.from({ length: last }, (_, index) => index + 1)
    }
    if (page <= 3) {
      return [1, 2, 3, '...', last]
    }
    if (page >= last - 2) {
      return [1, '...', last - 2, last - 1, last]
    }
    return [1, '...', page - 1, page, page + 1, '...', last]
  })

  return { total, currentPage, totalPages, showingFrom, showingTo, visiblePages }
}
