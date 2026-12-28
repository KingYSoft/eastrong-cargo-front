import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import { countColumnValues, useFilterDraft } from '@/components/FDataTableHeaders.vue'
import { compareAmounts, useEastrongTable } from '@/composables/useEastrongTable'

describe('Eastrong 表格', () => {
  it('搜索和列筛选改变后重置页码，统计其他列条件下的可用值', async () => {
    const rows = ref([
      { branch: ' SHA ', currency: 'CNY' },
      { branch: 'SHA', currency: 'USD' },
      { branch: 'CAN', currency: 'USD' },
    ])
    const headers = ref([{ key: 'branch' }, { key: 'currency' }])
    const table = useEastrongTable(rows, headers, 2)
    table.currentPage.value = 2
    expect(table.showingFrom.value).toBe(3)
    expect(table.showingTo.value).toBe(3)
    table.setColumnFilter('branch', ['SHA'])
    await nextTick()
    expect(table.currentPage.value).toBe(1)
    expect(table.totalPages.value).toBe(1)
    expect(table.displayRows.value).toHaveLength(2)
    table.setColumnFilter('currency', ['CNY'])
    expect(table.displayRows.value).toEqual([rows.value[0]])
    expect(table.getAvailableItems('currency')).toHaveLength(2)
    expect(countColumnValues(table.getAvailableItems('branch'), headers.value[0])).toEqual(new Map([['SHA', 1]]))
    table.clearAllFilters()
    await nextTick()
    table.currentPage.value = 2
    rows.value = []
    await nextTick()
    expect(table.currentPage.value).toBe(1)
    expect(table.showingFrom.value).toBe(0)
    expect(table.showingTo.value).toBe(0)
  })

  it('切换语言只改变标签，保留筛选值和命中的行', () => {
    const label = ref('Success')
    const headers = ref([{ key: 'status', title: 'Status', filterLabel: () => label.value }])
    const rows = [{ status: 'upload.success' }, { status: null }]
    const table = useEastrongTable(rows, headers, 3, '(Blank)')
    table.setColumnFilter('status', ['upload.success'])
    expect(table.appliedChips.value[0].label).toBe('Status: Success')
    label.value = '成功'
    expect(table.appliedChips.value[0].label).toBe('Status: 成功')
    expect(table.displayRows.value).toEqual([rows[0]])
    table.removeChip(table.appliedChips.value[0])
    expect(table.displayRows.value).toEqual(rows)
    table.setColumnFilter('status', [''])
    expect(table.appliedChips.value[0].label).toBe('Status: (Blank)')
    expect(table.displayRows.value).toEqual([rows[1]])
  })

  it('关闭筛选菜单丢弃草稿，确认才生效', () => {
    const applied = ref(['SHA'])
    const draft = useFilterDraft(applied, values => {
      applied.value = values
    })
    draft.resetDraft()
    draft.discardDraft()
    expect(draft.selected.value).toEqual(['SHA'])
    draft.selected.value.push('CAN')
    expect(applied.value).toEqual(['SHA'])
    draft.confirmDraft()
    expect(applied.value).toEqual(['SHA', 'CAN'])
  })

  it('负数、千分位和小数按金额大小排序', () => {
    const amounts = ['1,000.01', '-300', '999.99', '-1,005', '1,000.00']
    expect(amounts.sort(compareAmounts)).toEqual(['-1,005', '-300', '999.99', '1,000.00', '1,000.01'])
  })
})
