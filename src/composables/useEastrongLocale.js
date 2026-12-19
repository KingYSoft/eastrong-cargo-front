import { useLocale } from 'vuetify'

export function useEastrongLocale() {
  const { t, current } = useLocale()
  const L = (key, params = {}) => {
    // 业务代码（AR / CNY / SHA 等）不参与翻译。
    if (!String(key).includes('.')) {
      return String(key)
    }
    const path = `$vuetify.custom.eastrong.${key}`
    const value = t(path)
    if (value === path) {
      return String(key).split('.').pop()
    }
    return String(value).replace(/\[\[(\w+)\]\]/g, (token, name) => params[name] ?? token)
  }
  return { L, t, current }
}
