import { onBeforeUnmount, ref } from 'vue'
import { queryArStatistics } from '@/api/ar-report'
import { mapArStatistics } from '@/composables/mapArReport'
import { useEastrongLocale } from '@/composables/useEastrongLocale'
import { useReportToast } from '@/composables/useReportToast'

export function useArStatistics() {
  const { L } = useEastrongLocale()
  const toast = useReportToast()
  const amounts = ref({})
  const loading = ref(false)
  let controller

  async function refresh() {
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller
    loading.value = true
    amounts.value = {}
    try {
      // 导入周与账龄期间不是同一维度，首页统计默认覆盖全部导入。
      const result = await queryArStatistics({}, signal)
      if (signal.aborted) {
        return
      }
      if (!result?.success || result.errCode === -1 || !result.data) {
        toast.error(result?.msg || L('dashboard.statisticsFailed'), result)
        return
      }
      amounts.value = mapArStatistics(result.data)
    } catch (error) {
      if (!signal.aborted) {
        toast.error(error.response?.data?.msg || L('dashboard.statisticsFailed'), error)
      }
    } finally {
      if (!signal.aborted) {
        loading.value = false
      }
    }
  }

  onBeforeUnmount(() => controller?.abort())
  refresh()
  return { amounts, loading, refresh }
}
