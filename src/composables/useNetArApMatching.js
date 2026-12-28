import { ref, shallowRef, watch } from 'vue'
import { queryNetArApMatching } from '@/api/ar-report'
import { mapNetArApParams, mapNetArApRows } from '@/composables/mapNetArAp'
import { useEastrongLocale } from '@/composables/useEastrongLocale'
import { useEastrongPagination } from '@/composables/useEastrongTable'
import { useReportToast } from '@/composables/useReportToast'

export function useNetArApMatching(query, pageSize) {
  const { L } = useEastrongLocale()
  const toast = useReportToast()
  const pagination = useEastrongPagination(ref(0), pageSize)
  const { currentPage, total, totalPages } = pagination
  const rows = shallowRef([])
  const loading = ref(false)
  const loadError = ref(false)
  function fail(message, source) {
    loadError.value = true
    toast.error(message || L('shipments.loadFailed'), source)
  }

  const revision = ref(0)
  const retry = () => {
    revision.value++
  }

  watch(query, () => {
    currentPage.value = 1
  })
  watch([query, currentPage, revision], async ([criteria, page], previous, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    const { signal } = controller
    loading.value = true
    loadError.value = false
    rows.value = []
    try {
      const response = await queryNetArApMatching({
        ...mapNetArApParams(criteria),
        SkipCount: (page - 1) * pageSize,
        MaxResultCount: pageSize,
      }, signal)
      if (signal.aborted) {
        return
      }
      const { items, totalCount } = response?.data ?? {}
      if (!response?.success || response.errCode === -1 || !Array.isArray(items) ||
        !Number.isInteger(totalCount) || totalCount < 0) {
        return fail(response?.msg, response)
      }
      // 按匹配记录分页，同一条匹配展开的 AR/AP 两行始终在同一页。
      total.value = totalCount
      if (page > totalPages.value) {
        currentPage.value = totalPages.value
        return
      }
      rows.value = items.flatMap(mapNetArApRows)
    } catch (error) {
      if (!signal.aborted) {
        fail(error.response?.data?.msg, error)
      }
    } finally {
      if (!signal.aborted) {
        loading.value = false
      }
    }
  }, { immediate: true })

  return { ...pagination, rows, loading, loadError, retry }
}
