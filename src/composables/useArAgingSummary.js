import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { exportArAgingSummary, queryArAgingSummary } from '@/api/ar-report'
import { mapArAgingParams, mapArAgingRow } from '@/composables/mapArReport'
import { useEastrongLocale } from '@/composables/useEastrongLocale'
import { useEastrongPagination } from '@/composables/useEastrongTable'
import { useReportToast } from '@/composables/useReportToast'

export function useArAgingSummary(filters, currencyCount, pageSize) {
  const { L } = useEastrongLocale()
  const toast = useReportToast()
  const pagination = useEastrongPagination(ref(0), pageSize)
  const { currentPage, total, totalPages } = pagination
  const rows = ref([])
  const loading = ref(false)
  const loadError = ref(false)
  const accountCode = ref('')
  const sortBy = ref([])
  const revision = ref(0)
  const params = computed(() =>
    mapArAgingParams(filters.value, currencyCount, accountCode.value, sortBy.value),
  )

  function refresh() {
    currentPage.value = 1
    revision.value++
  }

  watch(params, () => {
    currentPage.value = 1
  })
  watch([params, currentPage, revision], async ([query, page], previous, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    loadError.value = false
    rows.value = []
    try {
      const result = await queryArAgingSummary({
        ...query,
        SkipCount: (page - 1) * pageSize,
        MaxResultCount: pageSize,
      }, controller.signal)
      if (controller.signal.aborted) {
        return
      }
      const { items, totalCount } = result?.data ?? {}
      if (!result?.success || result.errCode === -1 || !Array.isArray(items) ||
        !Number.isInteger(totalCount) || totalCount < 0) {
        total.value = 0
        loadError.value = true
        toast.error(result?.msg || L('dashboard.loadFailed'), result)
        return
      }
      total.value = totalCount
      if (page > totalPages.value) {
        currentPage.value = totalPages.value
        return
      }
      rows.value = items.map(mapArAgingRow)
    } catch (error) {
      if (!controller.signal.aborted) {
        total.value = 0
        loadError.value = true
        toast.error(error.response?.data?.msg || L('dashboard.loadFailed'), error)
      }
    } finally {
      if (!controller.signal.aborted) {
        loading.value = false
      }
    }
  }, { immediate: true })

  const exporting = ref(false)
  const exportDisabled = computed(() => loading.value || exporting.value || total.value === 0)
  const exportController = new AbortController()
  onBeforeUnmount(() => exportController.abort())

  async function downloadExcel() {
    if (exportDisabled.value) {
      return
    }
    exporting.value = true
    const { signal } = exportController
    try {
      const blob = await exportArAgingSummary({
        ...params.value, SkipCount: 0, MaxResultCount: total.value,
      }, signal)
      if (signal.aborted) {
        return
      }
      if (!(blob instanceof Blob) || blob.size === 0 || /json|^text\//i.test(blob.type)) {
        toast.error(L('dashboard.exportFailed'), blob)
        return
      }
      downloadReport(blob, 'ar-aging-summary.xlsx')
      toast.success(L('dashboard.exportReady'))
    } catch (error) {
      if (!signal.aborted) {
        toast.error(L('dashboard.exportFailed'), error)
      }
    } finally {
      exporting.value = false
    }
  }

  return { ...pagination, rows, loading, loadError, sortBy, accountCode, refresh, downloadExcel, exporting, exportDisabled }
}

export function downloadReport(blob, filename) {
  const url = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
  } finally {
    URL.revokeObjectURL(url)
  }
}
