import { toIsoWeekKey } from '@/utils/isoWeek'

export const agingFields = {
  code: 'aas_account_code',
  currency: 'aas_invoice_currency',
  amount: 'aas_invoice_amount',
  localCny: 'aas_local_equivalent',
}

const amountFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const formatAmount = value => Number.isFinite(value) ? amountFormat.format(value) : ''

// 统计接口没有提供币种及账龄分段，不能把本币直接标作 CNY，也不推算未到期金额。
export function mapArStatistics(data) {
  const amounts = data?.amount_summary
  return {
    totalDue: formatAmount(amounts?.total_ar_invoice_amount),
    localEquivalent: formatAmount(amounts?.total_ar_local_equivalent),
  }
}

// 账龄汇总不是逐笔发票，未提供的 UI 列留空，不从主键或多个账龄段推断。
export function mapArAgingRow(row) {
  return {
    key: row.pk || row.id,
    code: row.aas_account_code,
    currency: row.aas_invoice_currency,
    amount: formatAmount(row.aas_invoice_amount),
    localCny: row.aas_local_currency?.trim().toUpperCase() === 'CNY'
      ? formatAmount(row.aas_local_equivalent)
      : '',
  }
}

export function mapArAgingParams({ period, currency, agingMethod }, currencyCount, accountCode, sortBy) {
  const params = {}
  if (period) {
    params.aas_period = period
  }
  if (agingMethod) {
    params.aas_aging_method = agingMethod
  }
  if (accountCode) {
    params.aas_account_code = accountCode
  }
  if (currency.length === 1) {
    params.aas_invoice_currency = currency[0]
  } else if (currency.length > 1 && currency.length < currencyCount) {
    // ASP.NET 的 GET 查询按数组下标绑定 QueryFilterDto。
    params['filters[0].key'] = 'aas_invoice_currency'
    params['filters[0].op'] = 'In'
    params['filters[0].val'] = currency.join(',')
  }
  const sort = sortBy[0]
  if (sort && Object.hasOwn(agingFields, sort.key)) {
    params.Sorting = `${agingFields[sort.key]} ${sort.order === 'desc' ? 'desc' : 'asc'}`
  }
  return params
}

export function mapArImportLog(row) {
  return {
    ...row,
    key: row.pk || row.id || row.import_batch_no,
    week: row.import_year && row.import_week
      ? toIsoWeekKey(row.import_year, row.import_week).replace('-', ' ')
      : '—',
    upload_date: (row.upload_date || row.creationTime || '').replace('T', ' ').slice(0, 19) || '—',
    operator_name: row.operator_name || row.create_user || '—',
  }
}

export function validateArFiles(files) {
  const seen = new Set()
  for (const file of files) {
    if (!/\.xlsx?$/i.test(file.name)) {
      return 'upload.invalidFile'
    }
    const key = `${file.name}:${file.size}:${file.lastModified}`
    if (seen.has(key)) {
      return 'upload.duplicate'
    }
    seen.add(key)
  }
  return ''
}

// 只保留反馈需要的字段，避免将整个工作簿的 sheets/full_data 放入响应式状态。
export function mapArUploadResult(response, count) {
  const data = response?.data
  const results = Array.isArray(data?.results) ? data.results : []
  const errors = []
  for (const file of results) {
    if (file.is_duplicate || !file.is_recognized || file.error_message) {
      errors.push({
        name: file.file_name,
        reason: file.error_message || (!file.is_recognized && file.recognize_reason),
        duplicate: file.is_duplicate,
      })
    }
  }
  // HTTP 200 或批次成功都不能单独证明每个文件识别成功。
  const accepted = response?.success === true && response.errCode !== -1
  const success = accepted && Boolean(data) &&
    !data.has_duplicate && !data.duplicate_message && !data.unrecognized_files && errors.length === 0 &&
    (data.total_files == null || data.total_files === count) &&
    (data.recognized_files == null || data.recognized_files === count) &&
    (results.length === count || (results.length === 0 && data.recognized_files === count))
  return {
    success,
    batch: data?.import_batch_no,
    duplicate: data?.has_duplicate,
    message: data?.duplicate_message || (!accepted && response?.msg),
    errors,
  }
}
