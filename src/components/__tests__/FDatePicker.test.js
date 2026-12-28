import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createVuetify } from 'vuetify'
import FDatePicker from '@/components/FDatePicker.vue'

vi.mock('@/stores/app', () => ({
  useAppStore: () => ({
    utils: {
      isValidDate: value => /^\d{4}-\d{2}-\d{2}$/.test(value),
      formatDate: date => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`,
    },
  }),
}))

enableAutoUnmount(afterEach)

function mountPicker(props = {}) {
  return mount(FDatePicker, {
    props: { type: 'month', dateValue: '2026/10', valueFormat: 'yyyy/MM', ...props },
    global: {
      plugins: [createVuetify()],
      stubs: { VMenu: { template: '<div><slot /></div>' } },
    },
  })
}

describe('FDatePicker', () => {
  it('跨年后仍显示月份网格，选择相同月份也提交新年份', async () => {
    const wrapper = mountPicker()
    await wrapper.get('input').trigger('keydown.enter')
    await wrapper.get('[data-testid="year-btn"]').trigger('click')
    const year = wrapper.findAll('.v-date-picker-years button').find(button => button.text() === '2027')
    await year.trigger('click')
    expect(wrapper.emitted('update:date-value')).toBeUndefined()
    const months = wrapper.findAll('.v-date-picker-months button')
    expect(months).toHaveLength(12)
    await months[9].trigger('click')
    expect(wrapper.emitted('update:date-value')).toEqual([['2027/10']])
  })

  it('手输的非法或越界月份不写回，合法输入按指定格式提交', async () => {
    const wrapper = mountPicker({ min: '2026-01-01', max: '2026-12-31' })
    const field = wrapper.getComponent({ name: 'VTextField' })
    for (const value of ['2026/13', '2025/12', '2027/01']) {
      await wrapper.get('input').setValue(value)
      field.vm.$emit('update:focused', false)
      await nextTick()
      expect(wrapper.get('input').element.value).toBe('2026/10')
    }
    await wrapper.get('input').setValue('2026-02')
    field.vm.$emit('update:focused', false)
    expect(wrapper.emitted('update:date-value')).toEqual([['2026/02']])
  })

  it('默认日期模式显示日历网格并保留本地日期', async () => {
    const wrapper = mountPicker({ type: 'date', dateValue: '2026-10-01' })
    await wrapper.get('input').trigger('keydown.enter')
    expect(wrapper.find('.v-date-picker-month').exists()).toBe(true)
    const picker = wrapper.getComponent({ name: 'VDatePicker' })
    expect(picker.props('modelValue')).toEqual(new Date(2026, 9, 1))
    picker.vm.$emit('update:modelValue', new Date(2026, 10, 12))
    expect(wrapper.emitted('update:date-value')).toEqual([['2026-11-12']])
  })
})
