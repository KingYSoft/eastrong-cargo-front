import { useAppStore } from '@/stores/app'

export function useReportToast() {
  const appStore = useAppStore()

  function error(content, source) {
    // HTTP、网络、登录失效及 errCode=-1 已由请求拦截器处理，取消请求不提示。
    if (source?.isAxiosError || source?.errCode === -1 || source?.name === 'CanceledError' ||
      source?.name === 'AbortError' || appStore.reloginDialogOpen) {
      return
    }
    appStore.openMessage({ content, color: 'error' })
  }

  function success(content) {
    appStore.openMessage({ content, color: 'success' })
  }

  return { error, success }
}
