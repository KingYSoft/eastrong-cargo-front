import { computed, ref, watch } from 'vue'
import { queryArStatistics } from '@/api/ar-report'
import { mapArStatistics, mapArStatisticsParams } from '@/composables/mapArReport'
import { useEastrongLocale } from '@/composables/useEastrongLocale'
import { useReportToast } from '@/composables/useReportToast'

export function useArStatistics(filters, currencyCount) {
  const { L } = useEastrongLocale()
  const toast = useReportToast()
  const dashboard = ref(mapArStatistics())
  const loading = ref(false)
  const revision = ref(0)
  const params = computed(() => mapArStatisticsParams(filters.value, currencyCount))

  function refresh() {
    revision.value++
  }

  watch([params, revision], async ([query], previous, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    const { signal } = controller
    loading.value = true
    dashboard.value = mapArStatistics()
    try {
      const result = await queryArStatistics(query, signal)
      if (signal.aborted) {
        return
      }
      if (!result?.success || result.errCode === -1 || !result.data?.summary) {
        toast.error(result?.msg || L('dashboard.statisticsFailed'), result)
        return
      }
      dashboard.value = mapArStatistics(result.data)
    } catch (error) {
      if (!signal.aborted) {
        toast.error(error.response?.data?.msg || L('dashboard.statisticsFailed'), error)
      }
    } finally {
      if (!signal.aborted) {
        loading.value = false
      }
    }
  }, { immediate: true })

  return { dashboard, loading, refresh }
}
