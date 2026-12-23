import { formatAmount } from '@/composables/mapArReport'

const countFormat = new Intl.NumberFormat('en-US')

export function mapNetArApParams({ keyword, ledger, currency }) {
  const params = {}
  if (keyword) {
    // 三个 Contains 条件在服务端按 AND 组合，只传当前查询的字段。
    const field = ledger === 'AR' ? 'nam_ar_account' : ledger === 'AP' ? 'nam_ap_account' : 'nam_job_number'
    params[field] = keyword
  }
  if (currency) {
    params.nam_currency = currency
  }
  return params
}

const emptyStatistics = () => ({ count: '—', ar: '—', ap: '—', net: '—' })

// 运单统计卡只使用独立统计接口，不从列表总数或当页金额汇总。
export function mapNetArApStatistics(data) {
  if (!data) {
    return emptyStatistics()
  }
  return {
    count: Number.isInteger(data.shipments_count) ? countFormat.format(data.shipments_count) : '—',
    ar: Number.isFinite(data.total_ar) ? formatAmount(data.total_ar) : '—',
    ap: Number.isFinite(data.total_ap) ? formatAmount(data.total_ap) : '—',
    net: Number.isFinite(data.net) ? formatAmount(data.net) : '—',
  }
}

// 一条匹配记录可包含两个账别。内部主键只用于标识，不是交易单号。
export function mapNetArApRows(item, index) {
  const matchKey = item.pk || item.id || `row-${index}`
  const common = {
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
