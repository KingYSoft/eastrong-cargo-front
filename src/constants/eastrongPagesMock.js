/**
 * Eastrong 四个静态页面的 mock 数据（接口就绪前）
 *
 * 字段结构来自财务提供的四份 Excel 真实列头：
 * - Net AR&AP Outstanding Transactions  -> shipments / analytics 的应收应付维度
 * - Outstanding AR in Invoice Currency  -> analytics 的账龄分桶
 * - Main Details                        -> settings 的信用参数
 * - Statement of Account                -> shipments 的对账单明细
 *
 * 所有金额/数量均为演示值，界面标签统一中文。
 */

/** 页面通用文案 */
export const PAGES_TEXT = {
  shipments: {
    title: 'shipments.title',
    subtitle: 'shipments.subtitle',
    searchPlaceholder: 'shipments.searchPlaceholder',
  },
  analytics: {
    title: 'analytics.title',
    subtitle: 'analytics.subtitle',
  },
  upload: {
    title: 'upload.title',
    subtitle: 'upload.subtitle',
  },
  settings: {
    title: 'settings.title',
    subtitle: 'settings.subtitle',
  },
}

/** 时间范围（四页通用） */
export const PAGES_PERIODS = [
  { key: 'last1Month', label: 'Last 1 Month' },
  { key: 'last3Months', label: 'Last 3 Months' },
  { key: 'last6Months', label: 'Last 6 Months' },
  { key: 'custom', label: 'Custom' },
]

/* ============================ Shipments ============================ */

/** Shipments 顶部汇总卡 */
export const SHIPMENT_SUMMARY = [
  { key: 'count', label: 'shipments.summary.count', value: '16,059', icon: 'mdi-file-document-outline', color: '#3b82f6' },
  { key: 'ar', label: 'shipments.summary.ar', value: 'HK$ 42.6M', icon: 'mdi-arrow-down-bold-circle-outline', color: '#22c55e' },
  { key: 'ap', label: 'shipments.summary.ap', value: 'HK$ 24.3M', icon: 'mdi-arrow-up-bold-circle-outline', color: '#f59e0b' },
  { key: 'net', label: 'shipments.summary.net', value: 'HK$ 18.3M', icon: 'mdi-scale-balance', color: '#8b5cf6' },
]

/** Shipments 表格列（来自 Net AR&AP 真实字段，中文标签） */
export const SHIPMENT_COLUMNS = [
  { field: 'etd', label: 'shipments.columns.etd', },
  { field: 'invoiceDate', label: 'shipments.columns.invoiceDate', },
  { field: 'account', label: 'shipments.columns.account', },
  { field: 'ledger', label: 'shipments.columns.ledger', },
  { field: 'type', label: 'shipments.columns.type', },
  { field: 'transaction', label: 'shipments.columns.transaction', },
  { field: 'job', label: 'shipments.columns.job', },
  { field: 'house', label: 'shipments.columns.house', },
  { field: 'master', label: 'shipments.columns.master', },
  { field: 'mode', label: 'shipments.columns.mode', },
  { field: 'vessel', label: 'shipments.columns.vessel', },
  { field: 'currency', label: 'shipments.columns.currency', },
  { field: 'invoiceTotal', label: 'shipments.columns.invoiceTotal', },
  { field: 'localTotal', label: 'shipments.columns.localTotal', }
]

/** Shipments 表格数据（静态 mock） */
export const SHIPMENT_ROWS = [
  { etd: '2026-12-14', invoiceDate: '2026-12-16', account: '10000FOS', ledger: 'AP', type: 'INV', transaction: 'S00278817C', job: 'S00278817', house: '25SECAN2788172', master: '261151775', mode: 'SEA', vessel: 'MING YANG 658 5485', currency: 'CNY', invoiceTotal: '-264.00', localTotal: '-264.00' },
  { etd: '2026-12-11', invoiceDate: '2026-12-15', account: '10000FOS', ledger: 'AR', type: 'INV', transaction: '2511005144', job: 'S00275901', house: '25SECAN275901D', master: 'ZIMUGZH0617343', mode: 'SEA', vessel: 'MSC BARBARA 48/S', currency: 'CNY', invoiceTotal: '52,933.18', localTotal: '52,933.18' },
  { etd: '2026-12-10', invoiceDate: '2026-12-15', account: '10000FOS', ledger: 'AR', type: 'INV', transaction: '2511005149', job: 'S00276848', house: '25SECAN2768480', master: '260426099', mode: 'SEA', vessel: 'MAERSK FUKUOKA 543S', currency: 'CNY', invoiceTotal: '1,580.00', localTotal: '1,580.00' },
  { etd: '2026-12-09', invoiceDate: '2026-12-14', account: 'EASINTHKG', ledger: 'AR', type: 'INV', transaction: '2512006590', job: 'S00281965', house: '26SESHA3227591', master: '261151801', mode: 'AIR', vessel: 'Cathay Pacific 078', currency: 'USD', invoiceTotal: '7,300.00', localTotal: '49,165.33' },
  { etd: '2026-12-08', invoiceDate: '2026-12-13', account: 'EASINTHKG', ledger: 'AR', type: 'INV', transaction: '2602002643', job: 'S00286446', house: '26SESHA3264461', master: 'ZIMUSHA0617902', mode: 'SEA', vessel: 'EVER GREEN 012E', currency: 'USD', invoiceTotal: '6,800.00', localTotal: '45,798.68' },
  { etd: '2026-12-06', invoiceDate: '2026-12-12', account: '10000FOS', ledger: 'AR', type: 'REC', transaction: 'SSHA0322759/B', job: 'S00274210', house: '25SECAN2742100', master: '261145233', mode: 'SEA', vessel: 'COSCO SHIPPING 028W', currency: 'USD', invoiceTotal: '201.41', localTotal: '1,355.89' },
  { etd: '2026-12-05', invoiceDate: '2026-12-11', account: 'EASINTHKG', ledger: 'AP', type: 'INV', transaction: 'S00278120C', job: 'S00278120', house: '26SESHA2781200', master: '261151655', mode: 'AIR', vessel: 'China Cargo 321', currency: 'HKD', invoiceTotal: '-1,260.00', localTotal: '-1,161.47' },
  { etd: '2026-12-03', invoiceDate: '2026-12-10', account: '10000FOS', ledger: 'AR', type: 'INV', transaction: '2602002651', job: 'S00286212', house: '25SECAN2862120', master: '260426311', mode: 'ROA', vessel: 'TRUCK CN-8821', currency: 'CNY', invoiceTotal: '5,800.00', localTotal: '5,800.00' },
]

/* ============================ Analytics ============================ */

/** Analytics 顶部 KPI */
export const ANALYTICS_KPIS = [
  { key: 'ar', label: 'analytics.kpi.ar', value: 'HK$ 42.6M', color: '#3b82f6', trend: [4, 4.6, 4.3, 5.1, 5.6, 5.3, 6.1, 6.6, 6.2, 7] },
  { key: 'overdue', label: 'analytics.kpi.overdue', value: 'HK$ 6.8M', color: '#ef4444', trend: [3, 3.2, 3.6, 3.4, 4, 4.3, 4.1, 4.8, 5, 5.4] },
  { key: 'rate', label: 'analytics.kpi.rate', value: '16.0%', color: '#f59e0b', trend: [4.2, 4, 4.4, 4.1, 4.6, 4.3, 4.8, 4.5, 4.9, 4.6] },
  { key: 'net', label: 'analytics.kpi.net', value: 'HK$ 18.3M', color: '#8b5cf6', trend: [3.5, 3.8, 3.6, 4.2, 4, 4.6, 4.4, 5, 4.8, 5.4] },
]

/** 账龄分布（按发票日，来自 Outstanding AR 账龄分桶） */
export const ANALYTICS_AGING = [
  { label: 'analytics.aging.current', value: 52, color: '#3b82f6', amount: '22.2M' },
  { label: 'analytics.aging.p1', value: 21, color: '#14b8a6', amount: '8.9M' },
  { label: 'analytics.aging.p2', value: 12, color: '#f59e0b', amount: '5.1M' },
  { label: 'analytics.aging.p3', value: 8, color: '#8b5cf6', amount: '3.4M' },
  { label: 'analytics.aging.p3plus', value: 7, color: '#ef4444', amount: '3.0M' },
]

/** 账龄口径切换 */
export const ANALYTICS_AGING_BASIS = ['analytics.basis.byInvoice', 'analytics.basis.byPosting', 'analytics.basis.notDue', 'analytics.basis.overdue']

/** 逾期余额按月趋势 */
export const ANALYTICS_OVERDUE_TREND = {
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
  values: [3.2, 4.1, 3.7, 5, 4.6, 5.7, 5.2, 6.3, 6, 6.8],
}

/** 币种分布 */
export const ANALYTICS_CURRENCY = [
  { label: 'CNY', percent: 46, color: '#3b82f6' },
  { label: 'USD', percent: 38, color: '#14b8a6' },
  { label: 'HKD', percent: 11, color: '#f59e0b' },
  { label: 'analytics.currency.other', percent: 5, color: '#94a3b8' },
]

/** 客户应收排行 */
export const ANALYTICS_TOP_ACCOUNTS = [
  { name: 'EASINTHKG', amount: 8.2, pct: 100 },
  { name: '10000FOS', amount: 6.4, pct: 78 },
  { name: 'MAERSK', amount: 5.6, pct: 68 },
  { name: 'MSC', amount: 4.1, pct: 50 },
  { name: 'COSCO', amount: 3.3, pct: 40 },
]

/** 运输方式占比 */
export const ANALYTICS_MODES = [
  { label: 'analytics.modes.sea', percent: 62, color: '#14b8a6' },
  { label: 'analytics.modes.air', percent: 24, color: '#8b5cf6' },
  { label: 'analytics.modes.roa', percent: 8, color: '#f59e0b' },
  { label: 'analytics.modes.cou', percent: 6, color: '#94a3b8' },
]

/** 应收应付对比 */
export const ANALYTICS_ARAP = [
  { label: 'analytics.arap.ar', value: 42.6, color: '#3b82f6' },
  { label: 'analytics.arap.ap', value: 24.3, color: '#f59e0b' },
]

/* ============================ Upload Center ============================ */

/** 四份上传模板（表头行号来自真实 Excel） */
export const UPLOAD_TEMPLATES = [
  {
    key: 'mainDetails',
    name: 'Main Details',
    desc: 'upload.templates.mainDetails',
    headerRow: 10,
    columns: 27,
    icon: 'mdi-account-card-outline',
    color: '#3b82f6',
    rows: 1,
  },
  {
    key: 'statementOfAccount',
    name: 'Statement of Account',
    desc: 'upload.templates.statement',
    headerRow: 13,
    columns: 7,
    icon: 'mdi-file-document-outline',
    color: '#14b8a6',
    rows: 38,
  },
  {
    key: 'outstandingAR',
    name: 'Outstanding AR in Invoice Currency',
    desc: 'upload.templates.outstanding',
    headerRow: 20,
    columns: 60,
    icon: 'mdi-clock-alert-outline',
    color: '#f59e0b',
    rows: 12_153,
  },
  {
    key: 'netArAp',
    name: 'Net AR&AP Outstanding Transactions',
    desc: 'upload.templates.netArAp',
    headerRow: 21,
    columns: 15,
    icon: 'mdi-swap-horizontal-bold',
    color: '#8b5cf6',
    rows: 16_059,
  },
]

/** 解析规则说明 */
export const UPLOAD_RULES = [
  'upload.rules.0',
  'upload.rules.1',
  'upload.rules.2',
  'upload.rules.3',
]

/** 上传历史（按周） */
export const UPLOAD_HISTORY = [
  { week: '2026 W51', date: '2026-12-18', main: 'upload.success', statement: 'upload.success', outstanding: 'upload.success', net: 'upload.success', rows: '28,251', operator: 'Eric' },
  { week: '2026 W50', date: '2026-12-11', main: 'upload.success', statement: 'upload.success', outstanding: 'upload.success', net: 'upload.success', rows: '28,104', operator: 'Eric' },
  { week: '2026 W49', date: '2026-12-04', main: 'upload.success', statement: 'upload.success', outstanding: 'upload.success', net: 'upload.success', rows: '27,986', operator: 'Eric' },
  { week: '2026 W48', date: '2026-11-27', main: 'upload.success', statement: 'upload.success', outstanding: 'upload.success', net: 'upload.success', rows: '27,842', operator: 'Eric' },
]

/* ============================ Settings ============================ */

/** 信用参数（来自 Main Details） */
export const SETTINGS_CREDIT = [
  { field: 'Organization', label: 'settings.fields.organization', value: 'EASINTHKG', type: 'settings.types.code' },
  { field: 'Name', label: 'settings.fields.name', value: 'EASTRONG INTERNATIONAL LOGISTICS CO., LIMITED', type: 'settings.types.text' },
  { field: 'Cur', label: 'settings.fields.cur', value: 'USD', type: 'settings.types.enum' },
  { field: 'Credit Rating', label: 'settings.fields.creditRating', value: 'A', type: 'settings.types.enum' },
  { field: 'Credit Limit', label: 'settings.fields.creditLimit', value: '500,000', type: 'settings.types.amount' },
  { field: 'Temporary Credit Increase', label: 'settings.fields.temporaryCreditIncrease', value: '100,000', type: 'settings.types.amount' },
  { field: 'Adjusted Credit Limit', label: 'settings.fields.adjustedCreditLimit', value: '600,000', type: 'settings.types.amount' },
  { field: 'Std. Terms', label: 'settings.fields.stdTerms', value: 'COD', type: 'settings.types.enum' },
  { field: 'DSB Term', label: 'settings.fields.dsbTerm', value: 'COD', type: 'settings.types.enum' },
  { field: 'Credit on Hold', label: 'settings.fields.creditOnHold', value: 'N', type: 'Y/N' },
]

/** 报表参数 */
export const SETTINGS_REPORT = [
  { label: 'settings.report.agingBasis', value: 'analytics.basis.byInvoice', options: ['analytics.basis.byInvoice', 'analytics.basis.byPosting', 'analytics.basis.notDue', 'analytics.basis.overdue'] },
  { label: 'settings.report.currency', value: 'USD', options: ['USD', 'CNY', 'HKD', 'settings.reportOptions.original'] },
  { label: 'settings.report.groupBy', value: 'settings.reportOptions.account', options: ['settings.reportOptions.account', 'settings.reportOptions.group', 'settings.reportOptions.currency', 'settings.reportOptions.branch'] },
  { label: 'settings.report.bucket', value: 'settings.reportOptions.days', options: ['settings.reportOptions.days', 'settings.reportOptions.currentPlus4'] },
]

/** 汇率设置 */
export const SETTINGS_EXCHANGE = [
  { currency: 'CNY', label: 'settings.currencyName.cny', rate: '6.7351', date: '2026-12-18' },
  { currency: 'HKD', label: 'settings.currencyName.hkd', rate: '0.9243', date: '2026-12-18' },
  { currency: 'AUD', label: 'settings.currencyName.aud', rate: '4.6120', date: '2026-12-18' },
  { currency: 'EUR', label: 'settings.currencyName.eur', rate: '7.8420', date: '2026-12-18' },
]
