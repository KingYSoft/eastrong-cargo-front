import { toIsoWeekKey } from '@/utils/isoWeek'

export const agingFields = {
  code: 'aas_account_code',
  currency: 'aas_invoice_currency',
  amount: 'aas_invoice_amount',
  localCny: 'aas_local_equivalent',
}

const amountFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const formatAmount = value => Number.isFinite(value) ? amountFormat.format(value) : ''
// 后端日期为 ISO 字符串，表格只展示日期部分
export const formatDate = value => String(value ?? '').slice(0, 10)
const chartAmountFormat = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export const formatChartAmount = value => Number.isFinite(value) ? chartAmountFormat.format(value) : ''
const percentFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
const formatPercent = value => Number.isFinite(value) ? `${percentFormat.format(value)}%` : ''
const statisticsBuckets = [
  ['current', 'current'],
  ['period1', 'period1'],
  ['period2', 'period2'],
  ['period3Plus', 'period3'],
]
const statisticsAgingMethods = {
  invoiceDate: 'INVOICE_DATE',
  postingDate: 'POSTING_DATE',
}

export function mapArStatisticsParams({ period, currency, branch, agingMethod, groupBy }, currencyCount) {
  const params = {}
  if (period) {
    params.period = period.replace('/', '-')
  }
  if (currency.length > 0 && currency.length < currencyCount) {
    params.currencies = currency
  }
  if (branch && branch !== 'all') {
    params.branch = branch
  }
  if (agingMethod) {
    params.aging_method = statisticsAgingMethods[agingMethod] || agingMethod
  }
  if (groupBy && groupBy !== 'agent') {
    params.group_by = groupBy
  }
  return params
}

function money(value, currency) {
  const amount = formatAmount(value)
  return amount && currency ? `${currency} ${amount}` : amount
}

function bucketAmount(buckets, key) {
  const bucket = Array.isArray(buckets) ? buckets.find(item => item.key === key) : null
  return bucket ?? {}
}

function mapAgingByCurrency(items) {
  if (!Array.isArray(items)) {
    return null
  }
  return {
    cnyLocal: statisticsBuckets.map(([, key]) => {
      const value = items.find(item => item.key === key)?.cnyLocal
      return Number.isFinite(value) ? value : null
    }),
    usdEquivalent: statisticsBuckets.map(([, key]) => {
      const value = items.find(item => item.key === key)?.usdEquivalent
      return Number.isFinite(value) ? value : null
    }),
  }
}

// 首页统计按 statistics 契约映射。缺失分段不补零。
export function mapArStatistics(data) {
  const summary = data?.summary
  const meta = data?.meta ?? {}
  const currency = meta.baseCurrency?.trim() || ''
  const amounts = {}
  const percents = {}
  if (summary) {
    amounts.totalDue = money(summary.totalDue, currency)
    amounts.localEquivalent = money(summary.localCnyEquivalent, currency || 'CNY')
    for (const [key, bucketKey] of statisticsBuckets) {
      const bucket = bucketAmount(summary.buckets, bucketKey)
      amounts[key] = money(bucket.amount, currency)
      percents[key] = formatPercent(bucket.ratioPct)
    }
  }
  const ranking = data?.agentRanking
  return {
    currency,
    amounts,
    percents,
    momChangePct: formatPercent(meta.momChangePct),
    momDirection: meta.momDirection === 'down' ? 'down' : meta.momDirection === 'up' ? 'up' : '',
    exchangeRateDate: meta.exchangeRateDate?.trim() || meta.period?.trim() || '',
    agents: Array.isArray(ranking?.items)
      ? ranking.items.flatMap(item => {
          const key = item.code?.trim()
          if (!key) {
            return []
          }
          return [{
            key,
            name: item.name?.trim() || '',
            segments: statisticsBuckets.map(([, field]) => Number.isFinite(item[field]) ? item[field] : null),
          }]
        })
      : null,
    agingByCurrency: mapAgingByCurrency(data?.agingByCurrency),
    topOverduePercent: formatPercent(ranking?.coveragePctOfOverdueAR),
  }
}

// 账龄分桶后端枚举映射到 analytics.aging.* 的 i18n key，无匹配则留空
const agingBucketKeys = {
  current: 'analytics.aging.current',
  period1: 'analytics.aging.p1',
  period2: 'analytics.aging.p2',
  period3: 'analytics.aging.p3',
  '3+ period': 'analytics.aging.p3plus',
  period3plus: 'analytics.aging.p3plus',
}

function mapAgingBucket(value) {
  return agingBucketKeys[String(value ?? '').trim().toLowerCase()] || ''
}

export function mapArAgingRow(row) {
  return {
    key: row.pk || row.id,
    code: row.aas_account_code,
    name: row.aas_account_name,
    invoice: row.aas_invoice_no,
    job: row.aas_job_number,
    invoiceDate: formatDate(row.aas_invoice_date),
    dueDate: formatDate(row.aas_due_date),
    currency: row.aas_invoice_currency,
    amount: formatAmount(row.aas_invoice_amount),
    agingDays: row.aas_aging_days,
    agingBucket: mapAgingBucket(row.aas_aging_bucket),
    branch: row.aas_branch,
    localCny: row.aas_local_currency?.trim().toUpperCase() === 'CNY'
      ? formatAmount(row.aas_local_equivalent)
      : '',
  }
}

export function mapArAgingParams({ period, currency, agingMethod, localCurrency }, currencyCount, accountCode, sortBy) {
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
  if (localCurrency) {
    params.aas_local_currency = localCurrency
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
