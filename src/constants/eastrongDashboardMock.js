/**
 * Eastrong AR Dashboard 静态演示数据（接口就绪前）
 *
 * 数据来源：
 * 1. 视觉布局参考用户提供的 “Multi-Dimensional Overseas AR Analysis” 设计稿。
 * 2. 字段结构参考财务提供的四份 Excel 真实列头。
 *
 * 注意：
 * - label / note / title 等字段均为 i18n key（相对 custom.eastrong）。
 * - 客户代码、币种、单号、日期等业务值保持源系统原样，不做翻译。
 */

/** 品牌信息（设计稿左侧顶部） */
export const EASTRONG_BRAND = {
  name: 'Eastrong',
  subtitle: '上海东志国际货物运输代理有限公司',
}

/** 页面文案（值为 i18n key，相对 custom.eastrong） */
export const EASTRONG_DASHBOARD_TEXT = {
  title: 'dashboard.title',
  refreshData: 'dashboard.refreshData',
  clearFilters: 'dashboard.clearFilters',
  moreActions: 'dashboard.moreActions',
  customize: 'dashboard.customize',
  drillToInvoice: 'dashboard.drillToInvoice',
  export: 'dashboard.export',
  period: 'dashboard.filter.period',
  currency: 'dashboard.filter.currency',
  branch: 'dashboard.filter.branch',
  agingMethod: 'dashboard.filter.agingMethod',
  groupBy: 'dashboard.filter.groupBy',
  outstandingByAgent: 'dashboard.outstandingByAgent',
  topAgentsNote: 'dashboard.topAgentsNote',
  agingBucketsByCurrency: 'dashboard.agingBucketsByCurrency',
  outstandingCnyEquivalent: 'dashboard.outstandingCnyEquivalent',
  cnyLocal: 'dashboard.series.cnyLocal',
  usdEquivalent: 'dashboard.series.usdEquivalent',
  detailedArTransactions: 'dashboard.detailedArTransactions',
  showingTransactions: 'dashboard.showingTransactions',
  filterHint: 'dashboard.filterHint',
  refreshHint: 'dashboard.refreshHint',
  noTransactions: 'dashboard.noTransactions',
}

/** 保留旧名称，避免其他页面误引用时报错 */
export const EASTRONG_TEXT = EASTRONG_DASHBOARD_TEXT

/** 当前演示数据只有这一期的应收快照，可能包含往期未结发票。 */
export const EASTRONG_REPORT_PERIOD = '2026/10'

/** 币种选项固定为财务币种字典，不从接口或当前页补全 */
export const EASTRONG_CURRENCY_OPTIONS = [
  { value: 'AUD', label: 'dashboard.currency.aud' },
  { value: 'CNY', label: 'dashboard.currency.cny' },
  { value: 'EUR', label: 'dashboard.currency.eur' },
  { value: 'GBP', label: 'dashboard.currency.gbp' },
  { value: 'HKD', label: 'dashboard.currency.hkd' },
  { value: 'JPY', label: 'dashboard.currency.jpy' },
  { value: 'KRW', label: 'dashboard.currency.krw' },
  { value: 'MYR', label: 'dashboard.currency.myr' },
  { value: 'NZD', label: 'dashboard.currency.nzd' },
  { value: 'RUB', label: 'dashboard.currency.rub' },
  { value: 'SGD', label: 'dashboard.currency.sgd' },
  { value: 'THB', label: 'dashboard.currency.thb' },
  { value: 'TWD', label: 'dashboard.currency.twd' },
  { value: 'USD', label: 'dashboard.currency.usd' },
]

/** 分支选项 */
export const EASTRONG_BRANCH_OPTIONS = [
  { value: 'all', label: 'dashboard.filter.allBranches' },
  { value: 'SHA', label: 'SHA' },
  { value: 'CAN', label: 'CAN' },
  { value: 'NGB', label: 'NGB' },
  { value: 'SZX', label: 'SZX' },
]

/** 账龄口径 */
export const EASTRONG_AGING_METHOD_OPTIONS = [
  { value: 'invoiceDate', label: 'analytics.basis.byInvoice' },
  { value: 'postingDate', label: 'analytics.basis.byPosting' },
]

/** 分组维度 */
export const EASTRONG_GROUP_BY_OPTIONS = [
  { value: 'agent', label: 'dashboard.groupBy.agent' },
  { value: 'account', label: 'dashboard.groupBy.account' },
  { value: 'currency', label: 'dashboard.filter.currency' },
  { value: 'branch', label: 'dashboard.groupBy.branch' },
]

/**
 * 顶部 7 个指标卡。
 * noteParams 用于 vue-i18n 命名插值；业务数字保持设计与源数据原样。
 */
export const EASTRONG_KPIS = [
  {
    key: 'totalDue',
    label: 'dashboard.kpi.totalDue',
    value: 'CNY 128,746,821',
    icon: 'mdi-currency-cny',
    color: '#2563eb',
    note: 'dashboard.kpiNotes.exchange',
    noteParams: { period: '202610', change: '8.7%' },
  },
  {
    key: 'current',
    label: 'dashboard.kpi.current',
    value: 'CNY 32,184,556',
    icon: 'mdi-check-circle',
    color: '#16a34a',
    note: 'dashboard.kpiNotes.ofTotal',
    noteParams: { percent: '25.0%' },
  },
  {
    key: 'period1',
    label: 'dashboard.kpi.period1',
    value: 'CNY 28,975,312',
    icon: 'mdi-clock-outline',
    color: '#f59e0b',
    note: 'dashboard.kpiNotes.ofTotal',
    noteParams: { percent: '22.5%' },
  },
  {
    key: 'period2',
    label: 'dashboard.kpi.period2',
    value: 'CNY 24,681,097',
    icon: 'mdi-clock-alert-outline',
    color: '#ef4444',
    note: 'dashboard.kpiNotes.ofTotal',
    noteParams: { percent: '19.2%' },
  },
  {
    key: 'period3Plus',
    label: 'dashboard.kpi.period3Plus',
    value: 'CNY 42,905,856',
    icon: 'mdi-alert',
    color: '#dc2626',
    note: 'dashboard.kpiNotes.ofTotal',
    noteParams: { percent: '33.3%' },
  },
  {
    key: 'localEquivalent',
    label: 'dashboard.kpi.localEquivalent',
    value: 'CNY 128,746,821',
    icon: 'mdi-circle-outline',
    color: '#94a3b8',
    note: 'dashboard.kpiNotes.exchangeRate',
    noteParams: { period: '202610' },
  },
]

/** Outstanding by Agent 图例；单位百万 CNY */
export const EASTRONG_AGING_LEGEND = [
  { key: 'current', label: 'analytics.aging.current', color: '#10b981' },
  { key: 'p1', label: 'analytics.aging.p1', color: '#f59e0b' },
  { key: 'p2', label: 'analytics.aging.p2', color: '#ef4444' },
  { key: 'p3plus', label: 'analytics.aging.p3plus', color: '#e11d48' },
]

/**
 * Top 12 客户应收；segments 顺序与 EASTRONG_AGING_LEGEND 一致。
 * total 仅用于提示条宽，实际展示按 segments 堆叠。
 */
export const EASTRONG_TOP_AGENTS = [
  { code: 'SSHA0001', name: 'Shanghai Shine Logistics Ltd.', segments: [6.2, 3.5, 3.2, 6.1] },
  { code: 'SCAN0002', name: 'Scanwell Freight Ltd.', segments: [4.8, 4.2, 6, 1.7] },
  { code: 'OCEAN0003', name: 'Oceanlink Shipping Co.', segments: [2.3, 2.1, 1.5, 9.6] },
  { code: 'GLOA0004', name: 'Globalink Logistics LLC', segments: [3.4, 1.9, 2.3, 1.5] },
  { code: 'ASTRA0005', name: 'Asia Trans Shipping', segments: [2.6, 1.4, 0.8, 1] },
  { code: 'PACF0006', name: 'Pacific Freight Ltd.', segments: [2.2, 1.5, 1.2, 0.6] },
  { code: 'NEXP0007', name: 'Nexus Express Ltd.', segments: [1.8, 1.4, 1, 0.7] },
  { code: 'UNIT0008', name: 'United Freight Ltd.', segments: [1.5, 1.1, 0.8, 0.5] },
  { code: 'STAL0009', name: 'Star Alliance Logistics', segments: [1.4, 0.9, 0.6, 0.3] },
  { code: 'EAST0010', name: 'Eastbridge International', segments: [1.2, 0.8, 0.5, 0.2] },
  { code: 'WIDE0011', name: 'Worldwide Solutions', segments: [1, 0.6, 0.4, 0.2] },
  { code: 'FREI0012', name: 'Freight Line Ltd.', segments: [0.8, 0.5, 0.3, 0.1] },
]

/** 图例提示：Top 12 覆盖率 */
export const EASTRONG_TOP_AGENTS_COVERAGE = '78.6%'

/** Aging Buckets by Currency，单位百万 CNY */
export const EASTRONG_CURRENCY_BUCKETS = {
  categories: [
    'analytics.aging.current',
    'analytics.aging.p1',
    'analytics.aging.p2',
    'analytics.aging.p3plus',
  ],
  series: [
    { key: 'cnyLocal', name: 'dashboard.series.cnyLocal', color: '#2563eb', data: [18.7, 16.2, 13.6, 24.7] },
    { key: 'usdEquivalent', name: 'dashboard.series.usdEquivalent', color: '#14b8a6', data: [13.5, 12.8, 11.1, 18.2] },
  ],
}

/** 明细表列，label 为 i18n key，按单行展示设定列宽 */
export const EASTRONG_TRANSACTION_COLUMNS = [
  { field: 'code', label: 'dashboard.columns.agentCode', width: 130 },
  { field: 'name', label: 'dashboard.columns.agentName', width: 150 },
  { field: 'invoice', label: 'dashboard.columns.invoiceTransaction', width: 195 },
  { field: 'job', label: 'dashboard.columns.jobHouseRef', width: 150 },
  { field: 'invoiceDate', label: 'dashboard.columns.invoiceDate', width: 145 },
  { field: 'dueDate', label: 'dashboard.columns.dueDate', width: 120 },
  { field: 'currency', label: 'dashboard.columns.currency', width: 120 },
  { field: 'amount', label: 'dashboard.columns.amount', width: 120 },
  { field: 'agingDays', label: 'dashboard.columns.agingDays', width: 130 },
  { field: 'agingBucket', label: 'dashboard.columns.agingBucket', width: 145 },
  { field: 'branch', label: 'dashboard.columns.branch', width: 105 },
  { field: 'localCny', label: 'dashboard.columns.localCny', width: 125 },
]

/** 明细表数据；agingBucket 沿用 analytics.aging.* 的 i18n key */
export const EASTRONG_TRANSACTIONS = [
  { code: 'SSHA0001', name: 'Shanghai Shine Logistics Ltd.', invoice: 'INV-202610-00045', job: 'SSH202610-7781', invoiceDate: '15-Oct-2026', dueDate: '14-Nov-2026', currency: 'CNY', amount: '1,245,680.00', agingDays: 32, agingBucket: 'analytics.aging.p2', branch: 'SHA', localCny: '8,942,217' },
  { code: 'SCAN0002', name: 'Scanwell Freight Ltd.', invoice: 'INV-202610-00102', job: 'SCN202610-5522', invoiceDate: '21-Oct-2026', dueDate: '20-Nov-2026', currency: 'USD', amount: '2,354,000.00', agingDays: 26, agingBucket: 'analytics.aging.p1', branch: 'CAN', localCny: '2,354,000' },
  { code: 'OCEAN0003', name: 'Oceanlink Shipping Co.', invoice: 'INV-202610-00973', job: 'OCL202610-1531', invoiceDate: '10-Oct-2026', dueDate: '09-Nov-2026', currency: 'USD', amount: '845,320.00', agingDays: 37, agingBucket: 'analytics.aging.p2', branch: 'NGB', localCny: '6,921,894' },
  { code: 'GLOA0004', name: 'Globalink Logistics LLC', invoice: 'INV-202610-00521', job: 'GLB202610-8899', invoiceDate: '05-Oct-2026', dueDate: '04-Nov-2026', currency: 'CNY', amount: '1,130,000.00', agingDays: 46, agingBucket: 'analytics.aging.p2', branch: 'SHA', localCny: '1,130,000' },
  { code: 'ASTRA0005', name: 'Asia Trans Shipping', invoice: 'INV-202610-00481', job: 'ATS202610-3456', invoiceDate: '12-Oct-2026', dueDate: '11-Nov-2026', currency: 'CNY', amount: '780,500.00', agingDays: 34, agingBucket: 'analytics.aging.p2', branch: 'NGB', localCny: '780,500' },
  { code: 'PACF0006', name: 'Pacific Freight Ltd.', invoice: 'INV-202610-01501', job: 'PCF202610-4455', invoiceDate: '18-Oct-2026', dueDate: '17-Nov-2026', currency: 'USD', amount: '680,000.00', agingDays: 26, agingBucket: 'analytics.aging.p1', branch: 'NGB', localCny: '5,348,234' },
  { code: 'NEXP0007', name: 'Nexus Express Ltd.', invoice: 'INV-202610-01188', job: 'NEX202610-6677', invoiceDate: '28-Sep-2026', dueDate: '28-Oct-2026', currency: 'USD', amount: '415,750.00', agingDays: 49, agingBucket: 'analytics.aging.p2', branch: 'CAN', localCny: '2,991,590' },
  { code: 'UNIT0008', name: 'United Freight Ltd.', invoice: 'INV-202610-00777', job: 'UNF202610-3344', invoiceDate: '12-Oct-2026', dueDate: '11-Nov-2026', currency: 'CNY', amount: '925,600.00', agingDays: 33, agingBucket: 'analytics.aging.p2', branch: 'SZX', localCny: '925,600' },
]

/**
 * 上传后的字段列（来自四份 Excel 的真实列头，供 Upload Center 使用）。
 * 字段名保持源文件英文原样，label 为中文，方便界面统一展示。
 */
export const EASTRONG_UPLOAD_COLUMNS = {
  mainDetails: [
    { field: 'Organization', label: '往来单位代码' },
    { field: 'Name', label: '代理名称' },
    { field: 'UNLOCO', label: '国家/地区代码' },
    { field: 'Cur', label: '结算币种' },
    { field: 'Credit Rating', label: '信用评级' },
    { field: 'Credit Limit', label: '信用额度' },
    { field: 'Temporary Credit Increase', label: '临时额度' },
    { field: 'Adjusted Credit Limit', label: '调整后额度' },
    { field: 'Std. Terms', label: '标准账期' },
    { field: 'DSB Term', label: 'DSB 账期' },
    { field: 'Settlement Group', label: '结算组' },
  ],
  statementOfAccount: [
    { field: 'TRANSACTION', label: '交易类型' },
    { field: 'DATE', label: '交易日期' },
    { field: 'DESCRIPTION', label: '摘要' },
    { field: 'DUE DATE', label: '到期日' },
    { field: 'INV. AMT', label: '发票金额' },
    { field: 'BALANCE', label: '余额' },
    { field: 'TOTAL', label: '合计' },
  ],
  outstandingAR: [
    { field: 'Date', label: '日期' },
    { field: 'Brn.', label: '分支' },
    { field: 'Type', label: '类型' },
    { field: 'Transaction Number', label: '交易单号' },
    { field: 'Job Invoice Number', label: '账单号' },
    { field: 'Description', label: '摘要' },
    { field: 'Account', label: '往来单位' },
    { field: 'Invoiced', label: '开票金额' },
    { field: 'Cur', label: '币种' },
    { field: 'Due Date', label: '到期日' },
    { field: 'Current', label: '当期' },
    { field: '1 Period', label: '1 期' },
    { field: '2 Period', label: '2 期' },
    { field: '3 Period', label: '3 期' },
    { field: '3+ Period', label: '3 期以上' },
    { field: 'Equivalent', label: '折合本币' },
  ],
  netArAp: [
    { field: 'ETD', label: '预计离港日' },
    { field: 'Invoice', label: '发票日' },
    { field: 'Account', label: '往来单位' },
    { field: 'Lgr.', label: '应收/应付' },
    { field: 'Type', label: '类型' },
    { field: 'Transaction #', label: '交易单号' },
    { field: 'Cur', label: '币种' },
    { field: 'Invoice Total', label: '发票总额' },
    { field: 'Local Total', label: '本币总额' },
    { field: 'Job Number', label: 'Job 号' },
    { field: 'House', label: 'House 单号' },
    { field: 'Master', label: 'Master 单号' },
    { field: 'Transport Mode', label: '运输方式' },
    { field: 'Flight/Vessel/Voyage', label: '船名/航班/航次' },
  ],
}
