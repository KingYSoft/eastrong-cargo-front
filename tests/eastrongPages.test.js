import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createVuetify } from 'vuetify'
import { en } from 'vuetify/locale'
import FDataTableHeaders from '@/components/FDataTableHeaders.vue'
import FWeekPicker from '@/components/FWeekPicker.vue'
import messages from '@/i18n/en'
import { previewNavigation } from '@/mock/eastrongPreview'
import Dashboard from '@/pages/index.vue'
import Shipments from '@/pages/shipments.vue'
import UploadCenter from '@/pages/upload-center.vue'

vi.mock('vue-router', () => ({ useRouter: () => ({}) }))
vi.mock('vue3-apexcharts', () => ({ default: { template: '<div />' } }))
vi.mock('@/components/FDatePicker.vue', () => ({ default: { template: '<input>' } }))

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.stubGlobal('definePage', vi.fn())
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

describe('Eastrong 页面', () => {
  it('首页明细、计数和导出使用相同的筛选结果，清除筛选恢复全部数据', async () => {
    const wrapper = mountPage(Dashboard)
    const rows = () => wrapper.findAll('tbody tr')
    expect(rows()).toHaveLength(8)
    expect(wrapper.get('.ardash-pagination').text()).toContain('Showing 1-8 of 8')
    const header = wrapper.findAllComponents(FDataTableHeaders)
      .find(item => item.props('slotProps').column.key === 'branch')
    header.vm.$emit('update:filter', 'branch', ['SHA'])
    await nextTick()
    expect(rows()).toHaveLength(2)
    expect(wrapper.get('.ardash-pagination').text()).toContain('Showing 1-2 of 2')
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:demo')
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await wrapper.get('.ardash-detail-actions button:last-child').trigger('click')
    const csv = await createUrl.mock.calls[0][0].text()
    expect(csv.split('\n')).toHaveLength(3)
    expect(csv).toContain('"SHA"')
    expect(csv).not.toContain('"NGB"')
    await wrapper.get('.ardash__head-actions button:nth-child(2)').trigger('click')
    expect(rows()).toHaveLength(8)
  })

  it('运单翻页后搜索回到第一页，清空搜索恢复原列表', async () => {
    const wrapper = mountPage(Shipments)
    await wrapper.get('.ship-pagination__pages button:last-child').trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
    const search = wrapper.get('.edash-search input')
    await search.setValue('MING YANG')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.get('tbody').text()).toContain('S00278817C')
    expect(wrapper.get('.ship-pagination__pages button:first-child').element.disabled).toBe(true)
    await search.setValue('')
    expect(wrapper.findAll('tbody tr')).toHaveLength(5)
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
    await selectFile(new File([], 'invoice.XLSX'))
    expect(ready()).toBe(true)
    await selectFile([new File([], 'statement.xls')])
    expect(ready()).toBe(true)
    wrapper.getComponent(FWeekPicker).vm.$emit('update:weeks', [])
    await nextTick()
    expect(ready()).toBe(false)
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
