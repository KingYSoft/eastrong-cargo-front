import { ref, watch } from 'vue'
import { queryNetArApMatchingStatistics } from '@/api/ar-report'
import { mapNetArApStatistics, mapNetArApStatisticsParams } from '@/composables/mapNetArAp'
import { useEastrongLocale } from '@/composables/useEastrongLocale'
import { useReportToast } from '@/composables/useReportToast'

export function useNetArApStatistics(query) {
  const { L } = useEastrongLocale()
  const toast = useReportToast()
  const summary = ref(mapNetArApStatistics())
  const loading = ref(false)
  const revision = ref(0)

  function refresh() {
    revision.value++
  }

  watch([query, revision], async ([criteria], previous, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    const { signal } = controller
    loading.value = true
    summary.value = mapNetArApStatistics()
    try {
      const result = await queryNetArApMatchingStatistics(mapNetArApStatisticsParams(criteria), signal)
      if (signal.aborted) {
        return
      }
      if (!result?.success || result.errCode === -1 || !result.data) {
        toast.error(result?.msg || L('shipments.statisticsFailed'), result)
        return
      }
      summary.value = mapNetArApStatistics(result.data)
    } catch (error) {
      if (!signal.aborted) {
        toast.error(error.response?.data?.msg || L('shipments.statisticsFailed'), error)
      }
    } finally {
      if (!signal.aborted) {
        loading.value = false
      }
    }
  }, { immediate: true })

  return { summary, loading, refresh }
}
