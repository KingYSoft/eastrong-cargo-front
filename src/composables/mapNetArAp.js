import { formatAmount, formatDate } from '@/composables/mapArReport'

const countFormat = new Intl.NumberFormat('en-US')

export function mapNetArApParams({ keyword, currency }) {
  const params = {}
  if (keyword) {
    params.search_keyword = keyword
  }
  if (currency) {
    params.nam_currency = currency
  }
  return params
}

export function mapNetArApStatisticsParams({ keyword, ledger, currency }) {
  const params = {}
  if (keyword) {
    params.search_keyword = keyword
  }
  if (ledger) {
    params.ar_ap_type = ledger
  }
  if (currency) {
    params.currency = currency
  }
  return params
}

const emptyStatistics = () => ({ count: '—', ar: '—', ap: '—', net: '—' })

function money(value, currency) {
  const amount = formatAmount(value)
  return currency ? `${currency} ${amount}` : amount
}

// 运单统计卡只使用独立统计接口，不从列表总数或当页金额汇总。
export function mapNetArApStatistics(data) {
  if (!data) {
    return emptyStatistics()
  }
  const currency = data.base_currency?.trim() || ''
  return {
    count: Number.isInteger(data.shipments_count) ? countFormat.format(data.shipments_count) : '—',
    ar: Number.isFinite(data.total_ar) ? money(data.total_ar, currency) : '—',
    ap: Number.isFinite(data.total_ap) ? money(data.total_ap, currency) : '—',
    net: Number.isFinite(data.net) ? money(data.net, currency) : '—',
  }
}

// 一条匹配记录可包含两个账别。内部主键只用于标识，不是交易单号。
export function mapNetArApRows(item, index) {
  const matchKey = item.pk || item.id || `row-${index}`
  const common = {
    etd: formatDate(item.nam_etd),
    invoiceDate: formatDate(item.nam_invoice_date),
    type: item.nam_type,
    transaction: item.nam_transaction_no,
    job: item.nam_job_number,
    house: item.nam_house,
    master: item.nam_master,
    mode: item.nam_transport_mode,
    vessel: item.nam_flight_vessel_voyage,
    currency: item.nam_currency,
  }
  const rows = []
  for (const side of ['ar', 'ap']) {
    const account = item[`nam_${side}_account`]?.trim()
    const invoice = item[`nam_${side}_invoice_amount`]
    const local = item[`nam_${side}_local_amount`]
    // 未匹配的一侧可能有默认的 0，不能凭此生成一笔交易。
    if (!account && !item[`${side}_tth_pk`] && !invoice && !local) {
      continue
    }
    rows.push({
      key: `${matchKey}:${side}`,
      account,
      ledger: side.toUpperCase(),
      invoiceTotal: formatAmount(invoice),
      localTotal: formatAmount(local),
    })
  }
  if (rows.length === 0) {
    rows.push({ key: `${matchKey}:unknown` })
  }
  return rows.map(row => ({ ...common, ...row }))
}
