import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createVuetify } from 'vuetify'
import { en } from 'vuetify/locale'
import service from '@/api/index'
import FDataTableHeaders from '@/components/FDataTableHeaders.vue'
import FDatePicker from '@/components/FDatePicker.vue'
import FWeekPicker from '@/components/FWeekPicker.vue'
import { mapArAgentChart } from '@/composables/mapArAgentChart'
import { mapArAgingParams, mapArStatisticsParams } from '@/composables/mapArReport'
import messages from '@/i18n/en'
import { previewNavigation } from '@/mock/eastrongPreview'
import Dashboard from '@/pages/index.vue'
import Shipments from '@/pages/shipments.vue'
import UploadCenter from '@/pages/upload-center.vue'

vi.mock('vue-router', () => ({ useRouter: () => ({}) }))
vi.mock('@/api/index', () => ({ default: vi.fn() }))
const openMessage = vi.hoisted(() => vi.fn())
vi.mock('@/stores/app', () => ({ useAppStore: () => ({ openMessage }) }))
const preview = vi.hoisted(() => ({ enabled: false }))
vi.mock('@/mock/eastrongPreview', async importOriginal => ({
  ...await importOriginal(),
  get previewMode() {
    return preview.enabled
  },
}))
vi.mock('vue3-apexcharts', () => ({
  default: { name: 'ApexChart', props: ['series', 'options'], template: '<div />' },
}))
vi.mock('@/components/FDatePicker.vue', () => ({ default: { template: '<input>' } }))

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.stubGlobal('definePage', vi.fn())
  preview.enabled = false
  openMessage.mockClear()
  service.mockReset().mockImplementation(config => {
    if (config.url === '/ar-report/net-ar-ap-matching/statistics') {
      return Promise.resolve({
        success: true,
        data: { shipments_count: 0, total_ar: 0, total_ap: 0, net: 0 },
      })
    }
    return Promise.resolve({ success: true, data: { items: [], totalCount: 0 } })
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function mountPage(page) {
  const vuetify = createVuetify({
    locale: {
      messages: { en: { ...en, ...messages } },
    },
  })
  return mount(page, {
    global: {
      plugins: [vuetify],
      stubs: { VDialog: { template: '<div v-if="modelValue"><slot /></div>', props: ['modelValue'] } },
    },
  })
}

function expectErrorToast(wrapper, content) {
  expect(openMessage).toHaveBeenLastCalledWith({ content, color: 'error' })
  expect(wrapper.text()).not.toContain(content)
  expect(wrapper.find('.v-alert').exists()).toBe(false)
}

function mockShipments({ list, statistics } = {}) {
  const matching = vi.fn().mockImplementation(list ?? (() => Promise.resolve({
    success: true, data: { items: [], totalCount: 0 },
  })))
  const stats = vi.fn().mockImplementation(statistics ?? (() => Promise.resolve({
    success: true, data: { shipments_count: 0, total_ar: 0, total_ap: 0, net: 0 },
  })))
  service.mockImplementation(config => {
    if (config.url === '/ar-report/net-ar-ap-matching/statistics') {
      return stats(config)
    }
    if (config.url === '/ar-report/net-ar-ap-matching') {
      return matching(config)
    }
    throw new Error(`Unexpected shipments request: ${config.url}`)
  })
  return { matching, stats }
}

function mockDashboard() {
  const statistics = vi.fn().mockResolvedValue({ success: true, data: { summary: {} } })
  const aging = vi.fn().mockResolvedValue({ success: true, data: { items: [], totalCount: 0 } })
  service.mockImplementation(config => {
    if (config.url === '/ar-report/statistics') {
      return statistics(config)
    }
    if (config.url === '/ar-report/ar-aging-summary') {
      return aging(config)
    }
    throw new Error(`Unexpected dashboard request: ${config.url}`)
  })
  return { statistics, aging }
}

describe('Eastrong 页面', () => {
  it('首页看板展示统计金额、代理名称和币种账龄图', async () => {
    const { statistics } = mockDashboard()
    statistics.mockResolvedValue({
      success: true,
      data: {
        meta: {
          period: '202610', baseCurrency: 'CNY', exchangeRateDate: '202610',
          momChangePct: 8.7, momDirection: 'up',
        },
        summary: {
          totalDue: 12_345.6, localCnyEquivalent: 12_300,
          buckets: [
            { key: 'current', amount: 1000, ratioPct: 8.1 },
            { key: 'period1', amount: 2000, ratioPct: 16.2 },
            { key: 'period2', amount: 0, ratioPct: 0 },
            { key: 'period3', amount: 9345.6, ratioPct: 75.7 },
          ],
        },
        agentRanking: {
          coveragePctOfOverdueAR: 62.5,
          items: [{
            code: 'ABC', name: 'Alpha Logistics', current: 400, period1: -50, period2: 0, period3: 150,
          }],
        },
        agingByCurrency: [
          { key: 'current', cnyLocal: 600, usdEquivalent: 80 },
          { key: 'period1', cnyLocal: 400, usdEquivalent: 50 },
          { key: 'period2', cnyLocal: null, usdEquivalent: 20 },
          { key: 'period3', cnyLocal: 200, usdEquivalent: 10 },
        ],
      },
    })
    const wrapper = mountPage(Dashboard)
    await flushPromises()
    expect(statistics).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      url: '/ar-report/statistics', method: 'get', params: {},
    }))
    expect(wrapper.findAll('.ardash-kpi__value').map(card => card.text())).toEqual([
      'CNY 12,345.60', 'CNY 1,000.00', 'CNY 2,000.00', 'CNY 0.00', 'CNY 9,345.60', 'CNY 12,300.00',
    ])
    expect(wrapper.findAll('.ardash-kpi__note').map(note => note.text())).toEqual([
      'At 202610 · up 8.7%',
      '8.1% of Total Due', '16.2% of Total Due', '0.0% of Total Due', '75.7% of Total Due',
      'At 202610 Exchange Rate',
    ])
    expect(wrapper.findAll('.agent-chart__row')).toHaveLength(1)
    expect(wrapper.get('.agent-chart__name').text()).toContain('ABC')
    expect(wrapper.get('.agent-chart__name').text()).toContain('Alpha Logistics')
    expect(wrapper.get('.ardash-card--agents .ardash-card__note').text()).toContain('62.5%')
    expect(wrapper.getComponent({ name: 'ApexChart' }).props('series')).toEqual([
      expect.objectContaining({ name: 'CNY (Local)', data: [600, 400, null, 200] }),
      expect.objectContaining({ name: 'USD (Equivalent)', data: [80, 50, 20, 10] }),
    ])
    expect(wrapper.vm.currencyDraft).toHaveLength(0)
    expect(wrapper.get('.ardash-currency-values').text()).toBe('All')
    expect(wrapper.findAll('.ardash-filter__label').map(label => label.text())).toEqual([
      'Period', 'Currency', 'Aging Method', 'Group By',
    ])
    expect(wrapper.text()).not.toContain('All Branches')
    wrapper.getComponent(FDatePicker).vm.$emit('update:dateValue', '2026/11')
    await flushPromises()
    expect(statistics).toHaveBeenCalledTimes(2)
    expect(statistics.mock.lastCall[0].params).toEqual({ period: '2026-11' })
  })

  it('币种多选连续勾选只发一次查询，关闭下拉立即按最终选择查询', async () => {
    vi.useFakeTimers()
    try {
      const { statistics, aging } = mockDashboard()
      const wrapper = mountPage(Dashboard)
      await flushPromises()
      expect(statistics).toHaveBeenCalledTimes(1)
      expect(aging).toHaveBeenCalledTimes(1)

      wrapper.vm.toggleCurrency('USD')
      wrapper.vm.toggleCurrency('TWD')
      await nextTick()
      expect(wrapper.get('.ardash-currency-values').text()).toBe('USD+1')
      expect(statistics).toHaveBeenCalledTimes(1)
      expect(aging).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(999)
      await flushPromises()
      expect(statistics).toHaveBeenCalledTimes(1)
      expect(aging).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(1)
      await flushPromises()
      expect(statistics).toHaveBeenCalledTimes(2)
      expect(statistics.mock.lastCall[0].params.currencies).toEqual(['USD', 'TWD'])
      expect(aging).toHaveBeenCalledTimes(2)

      wrapper.vm.toggleCurrency('THB')
      await nextTick()
      expect(statistics).toHaveBeenCalledTimes(2)
      wrapper.vm.flushCurrencyFilter()
      await flushPromises()
      expect(statistics).toHaveBeenCalledTimes(3)
      expect(statistics.mock.lastCall[0].params.currencies).toEqual(['USD', 'TWD', 'THB'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('统计图会展示代理名称，并保留负数账龄段', async () => {
    const { statistics } = mockDashboard()
    statistics.mockResolvedValue({
      success: true,
      data: {
        meta: { baseCurrency: 'CNY' },
        summary: {
          totalDue: 363_394_322.06, localCnyEquivalent: 363_394_322.06,
          buckets: [
            { key: 'current', amount: 134_423_664.49578, ratioPct: 36.99 },
            { key: 'period1', amount: 84_293_498.42494, ratioPct: 23.2 },
            { key: 'period2', amount: 33_615_390.46244, ratioPct: 9.25 },
            { key: 'period3', amount: 111_061_757.75718, ratioPct: 30.56 },
          ],
        },
        agentRanking: {
          coveragePctOfOverdueAR: 94.05,
          items: [{
            code: 'EASINTHKG', name: 'Eastrong International',
            current: 91_239_972.791, period1: 55_739_920.80348,
            period2: 28_828_274.69112, period3: 106_001_935.94018,
          }, {
            code: 'JIASUGKUS', current: 848_217.96, period1: 1_016_814.5884,
            period2: 336_754.24, period3: -360,
          }],
        },
        agingByCurrency: [
          { key: 'current', cnyLocal: 128_123_554.42282, usdEquivalent: 18_000_000 },
          { key: 'period1', cnyLocal: 81_640_358.50494, usdEquivalent: 12_000_000 },
          { key: 'period2', cnyLocal: 33_119_727.66244, usdEquivalent: 4_000_000 },
          { key: 'period3', cnyLocal: 109_143_394.51718, usdEquivalent: 15_000_000 },
        ],
      },
    })
    const wrapper = mountPage(Dashboard)
    await flushPromises()
    expect(wrapper.findAll('.ardash-kpi__value').map(card => card.text())).toEqual([
      'CNY 363,394,322.06', 'CNY 134,423,664.50', 'CNY 84,293,498.42',
      'CNY 33,615,390.46', 'CNY 111,061,757.76', 'CNY 363,394,322.06',
    ])
    expect(wrapper.findAll('.ardash-kpi__note').map(note => note.text())).toEqual([
      '36.99% of Total Due', '23.2% of Total Due', '9.25% of Total Due', '30.56% of Total Due',
    ])
    expect(wrapper.findAll('.agent-chart__row')).toHaveLength(2)
    expect(wrapper.get('.agent-chart__name').text()).toContain('EASINTHKG')
    expect(wrapper.get('.agent-chart__name').text()).toContain('Eastrong International')
    await wrapper.get('.agent-chart__row').trigger('mouseenter')
    expect(wrapper.get('.agent-chart__tooltip').text()).toContain('EASINTHKG')
    expect(wrapper.get('.agent-chart__tooltip').text()).toContain('91,239,972.79')
    expect(wrapper.get('.ardash-card--agents .ardash-card__note').text()).toContain('94.05%')
    expect(wrapper.getComponent({ name: 'ApexChart' }).props('series').map(item => item.name)).toEqual([
      'CNY (Local)', 'USD (Equivalent)',
    ])
    expect(wrapper.get('.agent-chart__x').text()).toContain('281.8M')
  })

  it('统计刷新取消旧请求，失败独立于明细，重试后不被旧数据覆盖', async () => {
    const { statistics, aging } = mockDashboard()
    const pending = Promise.withResolvers()
    statistics.mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({ success: false, msg: 'Statistics unavailable' })
      .mockResolvedValueOnce({ success: true, data: { meta: { baseCurrency: 'CNY' }, summary: { totalDue: -10 } } })
    aging.mockResolvedValue({ success: true, data: { items: [{ pk: '1', aas_account_code: 'LIVE' }], totalCount: 1 } })
    const wrapper = mountPage(Dashboard)
    await flushPromises()
    expect(wrapper.findAll('.ardash-card__loading')).toHaveLength(2)
    const refresh = wrapper.get('.ardash__head-actions button:first-child')
    expect(refresh.find('.v-progress-circular').exists()).toBe(true)
    await refresh.trigger('click')
    await flushPromises()
    expect(statistics.mock.calls[0][0].signal.aborted).toBe(true)
    expect(refresh.find('.v-progress-circular').exists()).toBe(false)
    expect(wrapper.find('.ardash-card__loading').exists()).toBe(false)
    expectErrorToast(wrapper, 'Statistics unavailable')
    expect(wrapper.get('tbody').text()).toContain('LIVE')
    expect(wrapper.get('.ardash-kpi__value').text()).toBe('—')
    await refresh.trigger('click')
    await flushPromises()
    pending.resolve({ success: true, data: { amount_summary: { total_ar_invoice_amount: 1200 } } })
    await flushPromises()
    expect(wrapper.text()).not.toContain('Statistics unavailable')
    expect(wrapper.get('.ardash-kpi__value').text()).toBe('CNY -10.00')
    expect(wrapper.findAll('.ardash-kpi__value').at(-1).text()).toBe('—')
    expect(aging).toHaveBeenCalledTimes(3)
  })

  it('看板期间、币种、分支和账龄口径会发给 statistics，全部币种不传 currencies', () => {
    expect(mapArStatisticsParams({
      period: '2026/12', currency: ['USD'], branch: 'SHA', agingMethod: 'invoiceDate', groupBy: 'currency',
    }, 14)).toEqual({
      period: '2026-12', currencies: ['USD'], branch: 'SHA', aging_method: 'INVOICE_DATE', group_by: 'currency',
    })
    expect(mapArStatisticsParams({
      currency: [
        'AUD', 'CNY', 'EUR', 'GBP', 'HKD', 'JPY', 'KRW', 'MYR', 'NZD', 'RUB', 'SGD', 'THB', 'TWD', 'USD',
      ],
      branch: 'all', groupBy: 'agent',
    }, 14)).toEqual({})
    expect(mapArStatisticsParams({ currency: [], branch: 'all', groupBy: 'agent' }, 14)).toEqual({})
    const chart = mapArAgentChart([{ code: 'A', segments: [10, -4, 0, null] }])
    expect(chart.min).toBe(-4)
    expect(chart.max).toBe(10)
    expect(chart.rows[0].segments.map(item => item.index)).toEqual([0, 1])
  })

  it('请求拦截器已处理的错误和取消的请求不重复提示', async () => {
    const { statistics, aging } = mockDashboard()
    statistics.mockResolvedValueOnce({ success: false, errCode: -1, msg: 'Already shown' })
    aging.mockRejectedValueOnce({ isAxiosError: true, response: { status: 500 } })
    const wrapper = mountPage(Dashboard)
    await flushPromises()
    statistics.mockRejectedValueOnce({ name: 'CanceledError' })
    await wrapper.get('.ardash__head-actions button:first-child').trigger('click')
    await flushPromises()
    expect(openMessage).not.toHaveBeenCalled()
    expect(wrapper.find('.v-alert').exists()).toBe(false)
  })

  it('首页保留十二列，账龄汇总对接逐笔字段，缺失字段留空，零金额保留，非人民币不冒充人民币', async () => {
    const { aging } = mockDashboard()
    const items = [
      {
        pk: 'row-1', tth_pk: 'internal-id', org_detail: 'org-id', aas_account_code: 'ABC',
        aas_account_name: 'Alpha Logistics', aas_invoice_no: 'INV-1', aas_job_number: 'SCAN0320844',
        aas_invoice_date: '2026-10-01T00:00:00', aas_due_date: '2026-10-31T00:00:00',
        aas_aging_days: 78, aas_aging_bucket: 'Period2', aas_branch: 'CAN',
        aas_invoice_currency: 'USD', aas_invoice_amount: 0, aas_local_currency: 'CNY',
        aas_local_equivalent: 1250.5, aas_1_period_local: 10, aas_2_period_local: 20,
      },
      { pk: 'row-2', aas_account_code: 'ABC', aas_account_name: null, aas_job_number: null,
        aas_local_currency: 'HKD', aas_local_equivalent: 99 },
    ]
    aging.mockResolvedValueOnce({ success: true, data: { items, totalCount: 2 } })
    const wrapper = mountPage(Dashboard)
    await flushPromises()
    expect(aging).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      method: 'get', url: '/ar-report/ar-aging-summary', params: { SkipCount: 0, MaxResultCount: 200 },
    }))
    expect(wrapper.find('.edash-report-table.v-table--fixed-header > .v-table__wrapper').exists()).toBe(true)
    expect(wrapper.findAll('thead th')).toHaveLength(12)
    expect(wrapper.find('thead .mdi-filter-variant').exists()).toBe(false)
    const rows = wrapper.findAll('tbody tr')
    expect(rows[0].findAll('td').map(td => td.text())).toEqual([
      'ABC', 'Alpha Logistics', 'INV-1', 'SCAN0320844', '2026-10-01', '2026-10-31',
      'USD', '0.00', '78', '2 Period', 'CAN', '1,250.50',
    ])
    expect(rows[1].findAll('td').map(td => td.text())).toEqual([
      'ABC', '', '', '', '', '', '', '', '', '', '', '',
    ])
    expect(wrapper.get('.ardash-pagination').text()).toContain('Showing 1-2 of 2')
  })

  it('首页分页和排序请求使用后端字段，切换期间取消旧请求，Excel 导出使用全部匹配行', async () => {
    const { aging } = mockDashboard()
    const result = { success: true, data: { items: [{ pk: 'a', aas_account_code: 'NEW' }], totalCount: 219 } }
    aging.mockResolvedValue(result)
    const wrapper = mountPage(Dashboard)
    await flushPromises()
    await wrapper.findAll('thead th')[7].trigger('click')
    await flushPromises()
    const pending = Promise.withResolvers()
    aging.mockReturnValueOnce(pending.promise)
    await wrapper.get('.ardash-pagination__pages button:last-child').trigger('click')
    const [old] = service.mock.lastCall
    expect(old.params).toEqual({ Sorting: 'aas_invoice_amount asc', SkipCount: 200, MaxResultCount: 200 })
    wrapper.getComponent(FDatePicker).vm.$emit('update:dateValue', '2026/12')
    await flushPromises()
    const query = { Sorting: 'aas_invoice_amount asc', aas_period: '2026/12', SkipCount: 0 }
    expect(old.signal.aborted).toBe(true)
    expect(aging.mock.lastCall[0].params).toEqual({ ...query, MaxResultCount: 200 })
    pending.resolve({ success: true, data: { items: [], totalCount: 0 } })
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('NEW')
    expect(wrapper.get('.ardash-pagination').text()).toContain('Showing 1-200 of 219')
    const blob = new Blob(['excel'], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const download = Promise.withResolvers()
    service.mockReturnValueOnce(download.promise)
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:excel')
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const button = wrapper.get('.ardash-detail-actions button:last-child')
    await button.trigger('click')
    expect(button.element.disabled).toBe(true)
    expect(button.find('.v-progress-circular').exists()).toBe(true)
    expect(wrapper.find('.ardash__action--icon .v-progress-circular').exists()).toBe(true)
    await button.trigger('click')
    download.resolve(blob)
    await flushPromises()
    expect(button.element.disabled).toBe(false)
    expect(button.find('.v-progress-circular').exists()).toBe(false)
    expect(openMessage).toHaveBeenCalledExactlyOnceWith({
      color: 'success', content: messages.custom.eastrong.dashboard.exportReady,
    })
    expect(service.mock.lastCall[0]).toMatchObject({
      method: 'get', url: '/ar-report/ar-aging-summary/export', responseType: 'blob',
      params: { ...query, MaxResultCount: 219 },
    })
    expect(createUrl).toHaveBeenCalledWith(blob)
    expect(click.mock.contexts[0].download).toBe('ar-aging-summary.xlsx')
  })

  it('币种单选和多选按服务端条件查询，不发送无对应字段的分支和分组', () => {
    const filters = {
      currency: ['USD'], agingMethod: 'invoiceDate', localCurrency: 'CNY', branch: 'SHA', groupBy: 'agent',
    }
    expect(mapArAgingParams(filters, 14, 'ABC', [])).toEqual({
      aas_account_code: 'ABC', aas_invoice_currency: 'USD', aas_aging_method: 'invoiceDate',
      aas_local_currency: 'CNY',
    })
    expect(mapArAgingParams({ currency: ['CNY', 'USD'] }, 14, '', [])).toEqual({
      'filters[0].key': 'aas_invoice_currency', 'filters[0].op': 'In', 'filters[0].val': 'CNY,USD',
    })
    expect(mapArAgingParams({ currency: [] }, 14, '', [])).toEqual({})
  })

  it('首页加载错误不展示演示行，刷新重试成功，导出错误不会保存为 Excel', async () => {
    const { aging } = mockDashboard()
    aging.mockResolvedValueOnce({ success: false, msg: 'Query failed' })
    const wrapper = mountPage(Dashboard)
    await flushPromises()
    expectErrorToast(wrapper, 'Query failed')
    expect(wrapper.get('tbody').text()).not.toContain('INV-202610')
    const button = wrapper.get('.ardash-detail-actions button:last-child')
    expect(button.element.disabled).toBe(true)
    aging.mockResolvedValueOnce({ success: true, data: { items: [{ id: 1, aas_account_code: 'OK' }], totalCount: 1 } })
    await wrapper.get('.ardash__head-actions button:first-child').trigger('click')
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('OK')
    const createUrl = vi.spyOn(URL, 'createObjectURL')
    service.mockResolvedValueOnce(new Blob(['{"success":false}'], { type: 'application/json' }))
    await button.trigger('click')
    await flushPromises()
    expect(createUrl).not.toHaveBeenCalled()
    expectErrorToast(wrapper, messages.custom.eastrong.dashboard.exportFailed)
    expect(button.element.disabled).toBe(false)
  })

  it('预览首页明细、计数和导出使用相同的筛选结果，清除筛选恢复全部数据', async () => {
    preview.enabled = true
    const wrapper = mountPage(Dashboard)
    expect(wrapper.get('.ardash-kpi__value').text()).toBe('CNY 128,746,821')
    expect(wrapper.findAll('.agent-chart__row')).toHaveLength(12)
    expect(wrapper.find('.bucket-chart').exists()).toBe(true)
    const rows = () => wrapper.findAll('tbody tr')
    expect(rows()).toHaveLength(8)
    expect(wrapper.get('.ardash-pagination').text()).toContain('Showing 1-8 of 8')
    expect(wrapper.findComponent(FDataTableHeaders).exists()).toBe(false)
    wrapper.vm.toggleCurrency('USD')
    wrapper.vm.flushCurrencyFilter()
    await nextTick()
    expect(rows()).toHaveLength(4)
    expect(wrapper.get('.ardash-pagination').text()).toContain('Showing 1-4 of 4')
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:demo')
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await wrapper.get('.ardash-detail-actions button:last-child').trigger('click')
    const csv = await createUrl.mock.calls[0][0].text()
    expect(csv.split('\n')).toHaveLength(5)
    expect(csv).toContain('"USD"')
    expect(csv).not.toContain('"CNY"')
    await wrapper.get('.ardash__head-actions button:nth-child(2)').trigger('click')
    expect(rows()).toHaveLength(8)
    expect(service).not.toHaveBeenCalled()
  })

  it('运单保留 14 列和排序，关闭表头筛选，匹配双方分行展示，统计卡取独立统计接口', async () => {
    const match = {
      pk: 'match-1', ar_tth_pk: 'ar-id', ap_tth_pk: 'ap-id', nam_match_date: '2026-12-01',
      nam_etd: '2026-01-30T00:00:00', nam_invoice_date: '2026-01-31T00:00:00',
      nam_type: 'INV', nam_transaction_no: 'ZIMUSHM3203942',
      nam_job_number: 'JOB1', nam_house: 'H1', nam_master: 'M1', nam_transport_mode: 'SEA',
      nam_flight_vessel_voyage: 'OCEAN', nam_currency: 'USD', nam_net_amount: 750,
      nam_ar_account: 'Buyer', nam_ar_invoice_amount: 1000, nam_ar_local_amount: 7200,
      nam_ap_account: 'Seller', nam_ap_invoice_amount: -250, nam_ap_local_amount: -1800,
    }
    const { matching, stats } = mockShipments({
      list: () => Promise.resolve({ success: true, data: { items: [match], totalCount: 1 } }),
      statistics: () => Promise.resolve({
        success: true,
        data: {
          base_currency: 'CNY',
          shipments_count: 65_204, total_ar: 57_566_880.7, total_ap: -11_256_885.84, net: 68_823_766.54,
        },
      }),
    })
    const wrapper = mountPage(Shipments)
    await flushPromises()
    expect(matching).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      method: 'get', url: '/ar-report/net-ar-ap-matching',
      params: { SkipCount: 0, MaxResultCount: 200 },
    }))
    expect(stats).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      method: 'get', url: '/ar-report/net-ar-ap-matching/statistics', params: {},
    }))
    expect(wrapper.find('.edash-report-table.v-table--fixed-header > .v-table__wrapper').exists()).toBe(true)
    expect(wrapper.findAll('thead th')).toHaveLength(14)
    expect(wrapper.findComponent(FDataTableHeaders).exists()).toBe(false)
    expect(wrapper.find('thead .v-data-table-header__sort-icon').exists()).toBe(true)
    const rows = wrapper.findAll('tbody tr')
    expect(rows[0].findAll('td').map(td => td.text())).toEqual([
      '2026-01-30', '2026-01-31', 'Buyer', 'AR', 'INV', 'ZIMUSHM3203942',
      'JOB1', 'H1', 'M1', 'SEA', 'OCEAN', 'USD', '1,000.00', '7,200.00',
    ])
    expect(rows[1].findAll('td').map(td => td.text())).toEqual([
      '2026-01-30', '2026-01-31', 'Seller', 'AP', 'INV', 'ZIMUSHM3203942',
      'JOB1', 'H1', 'M1', 'SEA', 'OCEAN', 'USD', '-250.00', '-1,800.00',
    ])
    expect(wrapper.get('.ship-count').text()).toContain('2 rows')
    expect(wrapper.get('.ship-pagination').text()).toContain('Showing 1-1 of 1')
    expect(wrapper.findAll('.edash-kpi__value').map(card => card.text())).toEqual([
      '65,204', 'CNY 57,566,880.70', 'CNY -11,256,885.84', 'CNY 68,823,766.54',
    ])
    expect(wrapper.findAllComponents({ name: 'VSelect' })[2].props('items').map(item => item.value)).toEqual([
      '', 'AUD', 'CNY', 'EUR', 'GBP', 'HKD', 'JPY', 'KRW', 'MYR', 'NZD', 'RUB', 'SGD', 'THB', 'TWD', 'USD',
    ])
  })

  it('运单每次仅查询一页，展开行不二次分页，切换币种从首页查询一次', async () => {
    const items = Array.from({ length: 200 }, (_, id) => ({
      id, nam_job_number: `JOB${id}`, nam_ar_account: 'A', nam_ap_account: id === 0 ? 'B' : null, nam_currency: 'USD',
    }))
    const last = {
      id: 200, nam_job_number: 'JOB200', nam_ar_account: 'B', nam_currency: 'CNY', nam_flight_vessel_voyage: 'Vessel B',
      nam_ar_invoice_amount: 0, nam_ap_invoice_amount: 0, nam_ap_local_amount: 0,
    }
    const { matching, stats } = mockShipments({
      list: vi.fn()
        .mockResolvedValueOnce({ success: true, data: { items, totalCount: 201 } })
        .mockResolvedValueOnce({ success: true, data: { items: [last], totalCount: 201 } })
        .mockResolvedValue({ success: true, data: { items: [last], totalCount: 1 } }),
    })
    const wrapper = mountPage(Shipments)
    await flushPromises()
    expect(matching).toHaveBeenCalledTimes(1)
    expect(stats).toHaveBeenCalledTimes(1)
    expect(wrapper.findAll('tbody tr')).toHaveLength(201)
    expect(wrapper.get('.ship-pagination').text()).toContain('Showing 1-200 of 201')
    await wrapper.get('.ship-pagination__pages button:last-child').trigger('click')
    await flushPromises()
    expect(matching).toHaveBeenCalledTimes(2)
    expect(stats).toHaveBeenCalledTimes(1)
    expect(matching.mock.lastCall[0].params).toEqual({ SkipCount: 200, MaxResultCount: 200 })
    expect(wrapper.get('.ship-pagination').text()).toContain('Showing 201-201 of 201')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.find('.edash-page-head .edash-search').exists()).toBe(false)
    await wrapper.get('.ship-filters > .edash-search:first-child input').setValue('  JOB42  ')
    expect(wrapper.get('.ship-pagination').text()).toContain('Showing 201-201 of 201')
    expect(wrapper.get('tbody').text()).toContain('JOB200')
    expect(wrapper.get('tbody').text()).toContain('0.00')
    wrapper.findAllComponents({ name: 'VSelect' })[2].vm.$emit('update:modelValue', 'CNY')
    await flushPromises()
    expect(matching).toHaveBeenCalledTimes(2)
    await wrapper.get('.ship-filters').trigger('submit')
    await flushPromises()
    expect(matching).toHaveBeenCalledTimes(3)
    expect(stats).toHaveBeenCalledTimes(2)
    expect(matching.mock.lastCall[0].params).toEqual({
      search_keyword: 'JOB42', nam_currency: 'CNY', SkipCount: 0, MaxResultCount: 200,
    })
    expect(stats.mock.lastCall[0].params).toEqual({ search_keyword: 'JOB42', currency: 'CNY' })
  })

  it('运单按账别查客户，翻页沿用已提交条件，重置清空条件并从第一页重新查询', async () => {
    const item = { id: 1, nam_ar_account: 'Buyer', nam_ap_account: 'Seller' }
    const { matching, stats } = mockShipments({
      list: () => Promise.resolve({ success: true, data: { items: [item], totalCount: 401 } }),
    })
    const wrapper = mountPage(Shipments)
    await flushPromises()
    const form = wrapper.get('.ship-filters')
    const input = form.get('.edash-search input')
    const [ledger, mode, currency] = wrapper.findAllComponents({ name: 'VSelect' })
    expect(mode.props('disabled')).toBe(true)
    expect(form.get('button[type="submit"]').text()).toBe('Search')
    const reset = form.get('button[type="button"].v-btn')
    expect(reset.text()).toBe('Reset')
    ledger.vm.$emit('update:modelValue', 'AR')
    currency.vm.$emit('update:modelValue', 'USD')
    await nextTick()
    await form.trigger('submit')
    await flushPromises()
    expect(matching.mock.lastCall[0].params).toEqual({
      nam_currency: 'USD', SkipCount: 0, MaxResultCount: 200,
    })
    expect(stats.mock.lastCall[0].params).toEqual({ ar_ap_type: 'AR', currency: 'USD' })
    expect(wrapper.get('tbody').text()).not.toContain('Seller')
    await input.setValue(' Buyer ')
    await form.trigger('submit')
    await flushPromises()
    expect(matching.mock.lastCall[0].params).toEqual({
      search_keyword: 'Buyer', nam_currency: 'USD', SkipCount: 0, MaxResultCount: 200,
    })
    expect(stats.mock.lastCall[0].params).toEqual({
      search_keyword: 'Buyer', ar_ap_type: 'AR', currency: 'USD',
    })
    ledger.vm.$emit('update:modelValue', 'AP')
    await input.setValue('Seller')
    await wrapper.get('.ship-pagination__pages button:last-child').trigger('click')
    await flushPromises()
    expect(matching.mock.lastCall[0].params).toEqual({
      search_keyword: 'Buyer', nam_currency: 'USD', SkipCount: 200, MaxResultCount: 200,
    })
    await form.trigger('submit')
    await flushPromises()
    expect(matching.mock.lastCall[0].params).toEqual({
      search_keyword: 'Seller', nam_currency: 'USD', SkipCount: 0, MaxResultCount: 200,
    })
    expect(stats.mock.lastCall[0].params).toEqual({
      search_keyword: 'Seller', ar_ap_type: 'AP', currency: 'USD',
    })
    expect(wrapper.get('tbody').text()).not.toContain('Buyer')
    await reset.trigger('click')
    await flushPromises()
    expect(input.element.value).toBe('')
    expect(matching).toHaveBeenCalledTimes(6)
    expect(stats).toHaveBeenCalledTimes(5)
    expect(matching.mock.lastCall[0].params).toEqual({ SkipCount: 0, MaxResultCount: 200 })
    expect(stats.mock.lastCall[0].params).toEqual({})
    expect(wrapper.findAll('tbody tr')).toHaveLength(2)
  })

  it('超过五万条匹配时仍只加载首屏，点击末页直接按偏移量查询', async () => {
    const items = [{ id: 1, nam_ar_account: 'Buyer' }]
    const { matching } = mockShipments({
      list: vi.fn()
        .mockResolvedValueOnce({ success: true, data: { items, totalCount: 50_001 } })
        .mockResolvedValueOnce({ success: true, data: { items: [{ id: 50_001, nam_ar_account: 'Last' }], totalCount: 50_001 } }),
    })
    const wrapper = mountPage(Shipments)
    await flushPromises()
    expect(matching).toHaveBeenCalledTimes(1)
    expect(wrapper.get('tbody').text()).toContain('Buyer')
    expect(wrapper.get('.ship-pagination').text()).toContain('Showing 1-200 of 50001')
    await wrapper.get('.ship-pagination__pages button:nth-last-child(2)').trigger('click')
    await flushPromises()
    expect(matching).toHaveBeenCalledTimes(2)
    expect(matching.mock.lastCall[0].params).toEqual({ SkipCount: 50_000, MaxResultCount: 200 })
    expect(wrapper.get('tbody').text()).toContain('Last')
    expect(openMessage).not.toHaveBeenCalled()
  })

  it('运单提交新查询取消旧请求，加载失败不回退到演示值，可重试', async () => {
    const pending = Promise.withResolvers()
    const { matching } = mockShipments({
      list: vi.fn()
        .mockReturnValueOnce(pending.promise)
        .mockResolvedValueOnce({ success: false, msg: 'Ledger failed' })
        .mockResolvedValueOnce({
          success: true,
          data: { items: [{ pk: 'new', nam_job_number: 'NEW', nam_currency: 'USD', nam_ap_account: 'AP-A' }], totalCount: 1 },
        }),
    })
    const wrapper = mountPage(Shipments)
    expect(wrapper.getComponent({ name: 'VDataTable' }).props('loading')).toBe(true)
    wrapper.findAllComponents({ name: 'VSelect' })[2].vm.$emit('update:modelValue', 'USD')
    await wrapper.get('.ship-filters').trigger('submit')
    await flushPromises()
    expect(matching.mock.calls[0][0].signal.aborted).toBe(true)
    expect(matching.mock.lastCall[0].params.nam_currency).toBe('USD')
    expectErrorToast(wrapper, 'Ledger failed')
    expect(wrapper.text()).not.toContain('16,059')
    await wrapper.get('.edash-panel__header button').trigger('click')
    await flushPromises()
    pending.resolve({ success: true, data: { items: [], totalCount: 0 } })
    await flushPromises()
    expect(wrapper.text()).not.toContain('Ledger failed')
    expect(wrapper.get('tbody').text()).toContain('NEW')
  })

  it('预览运单不足一页时禁用下一页，清空搜索恢复原列表', async () => {
    preview.enabled = true
    const wrapper = mountPage(Shipments)
    expect(wrapper.get('.ship-pagination__pages button:last-child').element.disabled).toBe(true)
    expect(wrapper.findAll('tbody tr')).toHaveLength(8)
    const search = wrapper.get('.edash-search input')
    await search.setValue('MING YANG')
    expect(wrapper.findAll('tbody tr')).toHaveLength(8)
    await wrapper.get('.ship-filters').trigger('submit')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.get('tbody').text()).toContain('S00278817C')
    expect(wrapper.get('.ship-pagination__pages button:first-child').element.disabled).toBe(true)
    await wrapper.get('.ship-filters button[type="button"].v-btn').trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(8)
    expect(service).not.toHaveBeenCalled()
  })

  it('上传中心单文件和数组模型共用校验，空数组不算已选文件', async () => {
    const wrapper = mountPage(UploadCenter)
    await wrapper.get('.upload-main-btn').trigger('click')
    const fileInput = wrapper.getComponent({ name: 'VFileInput' })
    const ready = () => !wrapper.get('.upload-dialog__actions button:last-child').element.disabled
    const selectFile = async value => {
      fileInput.vm.$emit('update:modelValue', value)
      await nextTick()
    }
    await selectFile([])
    expect(ready()).toBe(false)
    await selectFile(new File([], 'wrong.txt'))
    expect(ready()).toBe(false)
    expectErrorToast(wrapper, messages.custom.eastrong.upload.invalidFile)
    await selectFile(new File([], 'invoice.XLSX'))
    expect(ready()).toBe(true)
    await selectFile([new File([], 'statement.xls')])
    expect(ready()).toBe(true)
    wrapper.getComponent(FWeekPicker).vm.$emit('update:weeks', [])
    await nextTick()
    expect(ready()).toBe(false)
  })

  it('按 ISO 周把多个文件合并为一次请求，禁止重复提交，成功刷新历史', async () => {
    const wrapper = mountPage(UploadCenter)
    await flushPromises()
    expect(service).toHaveBeenCalledTimes(1)
    expect(service).toHaveBeenCalledWith(expect.objectContaining({
      method: 'get',
      url: '/ar-report/import-log',
      params: { SkipCount: 0, MaxResultCount: 200, Sorting: 'upload_date desc' },
    }))
    await wrapper.get('.upload-main-btn').trigger('click')
    const inputs = wrapper.findAllComponents({ name: 'VFileInput' })
    const files = [new File(['a'], 'a.xls'), new File(['b'], 'b.xlsx')]
    wrapper.getComponent(FWeekPicker).vm.$emit('update:weeks', ['2026-W53'])
    inputs[0].vm.$emit('update:modelValue', files[0])
    inputs[1].vm.$emit('update:modelValue', [files[0]])
    await nextTick()
    const submit = wrapper.get('.upload-dialog__actions button:last-child')
    expect(submit.element.disabled).toBe(true)
    expectErrorToast(wrapper, messages.custom.eastrong.upload.duplicate)
    openMessage.mockClear()
    inputs[1].vm.$emit('update:modelValue', [files[1]])
    await nextTick()
    const request = Promise.withResolvers()
    service.mockReturnValueOnce(request.promise)
    await submit.trigger('click')
    expect(submit.classes()).toContain('v-btn--loading')
    await submit.trigger('click')
    expect(service).toHaveBeenCalledTimes(2)
    const [config] = service.mock.calls[1]
    expect(config).toMatchObject({
      url: '/ar-report/upload',
      method: 'post',
    })
    expect(config.params).toEqual({ import_year: 2026, import_week: 53 })
    expect(config.data).toBeInstanceOf(FormData)
    expect(config.data.getAll('files').map(file => file.name)).toEqual(['a.xls', 'b.xlsx'])
    expect(inputs[0].props('disabled')).toBe(true)
    request.resolve({
      success: true,
      data: { import_batch_no: 'BATCH-42', recognized_files: 2, total_files: 2, unrecognized_files: 0 },
    })
    await flushPromises()
    expect(wrapper.find('.upload-dialog').exists()).toBe(false)
    expect(openMessage).toHaveBeenCalledExactlyOnceWith({ content: 'Upload successful', color: 'success' })
    expect(wrapper.find('.v-alert').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('BATCH-42')
    expect(service).toHaveBeenCalledTimes(3)
    expect(service.mock.calls[2][0].url).toBe('/ar-report/import-log')
  })

  it('服务端识别失败或类型重复时显示错误并保留文件和周次', async () => {
    const wrapper = mountPage(UploadCenter)
    await wrapper.get('.upload-main-btn').trigger('click')
    const input = wrapper.getComponent({ name: 'VFileInput' })
    input.vm.$emit('update:modelValue', new File(['a'], 'main.xlsx'))
    await nextTick()
    const submit = wrapper.get('.upload-dialog__actions button:last-child')
    service.mockResolvedValueOnce({
      success: true,
      data: {
        recognized_files: 1,
        has_duplicate: true,
        duplicate_message: 'Duplicate type',
        results: [{ file_name: 'main.xlsx', is_recognized: true, is_duplicate: true }],
      },
    })
    await submit.trigger('click')
    await flushPromises()
    expectErrorToast(wrapper, `Duplicate type · main.xlsx: ${messages.custom.eastrong.upload.duplicate}`)
    service.mockResolvedValueOnce({
      success: true,
      data: { results: [{ file_name: 'main.xlsx', is_recognized: false, recognize_reason: 'Invalid header' }] },
    })
    await submit.trigger('click')
    await flushPromises()
    expectErrorToast(wrapper, 'main.xlsx: Invalid header')
    service.mockResolvedValueOnce({ success: false, msg: 'Invalid week' })
    await submit.trigger('click')
    await flushPromises()
    expectErrorToast(wrapper, 'Invalid week')
    service.mockRejectedValueOnce(new Error('timeout'))
    await submit.trigger('click')
    await flushPromises()
    expect(wrapper.get('.upload-dialog__row-file').text()).toContain('main.xlsx')
    expectErrorToast(wrapper, messages.custom.eastrong.upload.uploadFailed)
    expect(submit.element.disabled).toBe(false)
    expect(wrapper.getComponent(FWeekPicker).props('weeks')).toHaveLength(1)
  })

  it('上传历史保留原有八列表头，不显示表头筛选和独立查询栏', async () => {
    const wrapper = mountPage(UploadCenter)
    await flushPromises()
    expect(wrapper.findAll('thead th').map(header => header.text())).toEqual([
      'Week', 'Upload Date', 'Main Details', 'Statement', 'Outstanding AR', 'Net AR&AP', 'Detail Rows', 'Operator',
    ])
    expect(wrapper.findComponent(FDataTableHeaders).exists()).toBe(false)
    expect(wrapper.find('.import-filters').exists()).toBe(false)
  })

  it('历史按服务端总数翻页和排序，过期响应不覆盖最新结果', async () => {
    const log = {
      pk: 'log1', import_batch_no: 'B1', import_year: 2026, import_week: 3,
      upload_date: '2026-01-12T13:14:15', import_status: 'Failed', error_message: 'Bad sheet',
      main_details_rows: 0, detail_rows: 100, operator_name: 'Alice',
    }
    service.mockResolvedValueOnce({ success: true, data: { items: [log], totalCount: 213 } })
    const wrapper = mountPage(UploadCenter)
    await flushPromises()
    const table = wrapper.getComponent({ name: 'VDataTableServer' })
    expect(table.props('itemsLength')).toBe(213)
    expect(table.props('itemsPerPage')).toBe(200)
    expect(wrapper.find('.edash-report-table.v-table--fixed-header > .v-table__wrapper').exists()).toBe(true)
    expect(wrapper.get('tbody').text()).toContain('2026 W03')
    expect(wrapper.get('tbody').text()).not.toContain('Bad sheet')
    expect(openMessage).not.toHaveBeenCalled()
    await wrapper.get('tbody button[aria-label="Error Message"]').trigger('click')
    expectErrorToast(wrapper, 'Bad sheet')
    expect(wrapper.get('tbody').text()).toContain('Alice')
    expect(wrapper.findAll('tbody td').some(cell => cell.text() === '0')).toBe(true)
    const pending = Promise.withResolvers()
    service.mockReturnValueOnce(pending.promise)
    table.vm.$emit('update:page', 2)
    await nextTick()
    const [oldRequest] = service.mock.calls[1]
    expect(oldRequest.params.SkipCount).toBe(200)
    table.vm.$emit('update:page', 1)
    await flushPromises()
    expect(oldRequest.signal.aborted).toBe(true)
    expect(service.mock.calls[2][0].params).toEqual({
      SkipCount: 0, MaxResultCount: 200, Sorting: 'upload_date desc',
    })
    pending.resolve({ success: true, data: { items: [log], totalCount: 213 } })
    await flushPromises()
    expect(table.props('itemsLength')).toBe(0)
    expect(wrapper.text()).not.toContain('Bad sheet')
    await wrapper.get('thead th').trigger('click')
    await flushPromises()
    expect(service.mock.calls[3][0].params.Sorting).toBe('import_year asc, import_week asc')
  })

  it('历史加载失败时不会显示演示数据，点击刷新可以恢复', async () => {
    service.mockResolvedValueOnce({ success: false, msg: 'History unavailable' })
    const wrapper = mountPage(UploadCenter)
    await flushPromises()
    expectErrorToast(wrapper, 'History unavailable')
    expect(wrapper.text()).not.toContain('2026 W51')
    expect(wrapper.findAll('thead th')).toHaveLength(8)
    expect(wrapper.get('tbody').text()).not.toContain(messages.custom.eastrong.tableFilter.noData)
    await wrapper.get('.edash-panel__header button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).not.toContain('History unavailable')
    expect(wrapper.get('tbody').text()).toContain(messages.custom.eastrong.tableFilter.noData)
    expect(service).toHaveBeenCalledTimes(2)
  })

  it('开发预览只使用演示历史，不发送文件', async () => {
    preview.enabled = true
    const wrapper = mountPage(UploadCenter)
    await wrapper.get('.upload-main-btn').trigger('click')
    expect(wrapper.get('tbody').text()).toContain('2026 W51')
    expect(wrapper.get('tbody [title="DEMO-51"]').text()).toBe('2026 W51')
    expect(wrapper.text()).toContain('Simulate Upload')
    wrapper.getComponent({ name: 'VFileInput' }).vm.$emit('update:modelValue', new File(['a'], 'main.xlsx'))
    await nextTick()
    await wrapper.get('.upload-dialog__actions button:last-child').trigger('click')
    expect(service).not.toHaveBeenCalled()
  })

  it('预览只在设计菜单页面之间延续，保留原查询参数', () => {
    const target = { name: 'shipments', path: '/shipments', query: { page: '2' }, hash: '#table' }
    expect(previewNavigation(target)).toEqual({
      path: '/shipments', query: { page: '2', preview: '1' }, hash: '#table',
    })
    expect(previewNavigation({ name: 'uploadCenter', query: { preview: '1' } })).toBe(true)
    expect(previewNavigation({ name: 'other', query: {} })).toEqual({
      name: 'dashboard', query: { preview: '1' },
    })
  })
})
