import service from './index'

const baseURL = import.meta.env.VITE_AR_REPORT_BASE_API || import.meta.env.VITE_APP_BASE_API

export function uploadArReports(files, { year, week }) {
  const data = new FormData()
  for (const file of files) {
    data.append('files', file)
  }
  return service({
    baseURL,
    url: '/ar-report/upload',
    method: 'post',
    params: { import_year: year, import_week: week },
    data,
  })
}

export const queryArImportLog = (params, signal) =>
  service({ baseURL, url: '/ar-report/import-log', method: 'get', params, signal })

export const queryArStatistics = (params, signal) =>
  service({
    baseURL,
    url: '/ar-report/statistics',
    method: 'get',
    params,
    paramsSerializer: { indexes: null },
    signal,
  })

const agingSummaryUrl = '/ar-report/ar-aging-summary'

export const queryArAgingSummary = (params, signal) =>
  service({ baseURL, url: agingSummaryUrl, method: 'get', params, signal })

export const exportArAgingSummary = (params, signal) =>
  service({ baseURL, url: `${agingSummaryUrl}/export`, method: 'get', params, signal, responseType: 'blob' })

export const queryNetArApMatching = (params, signal) =>
  service({ baseURL, url: '/ar-report/net-ar-ap-matching', method: 'get', params, signal })

export const queryNetArApMatchingStatistics = (params, signal) =>
  service({ baseURL, url: '/ar-report/net-ar-ap-matching/statistics', method: 'get', params, signal })
