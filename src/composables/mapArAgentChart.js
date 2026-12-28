// 代理图以零为起点分别堆叠正、负金额。坐标范围取全部可见分段，避免负数抵销后截断柱条。
export function mapArAgentChart(agents) {
  let min = 0
  let max = 0
  const rows = (agents ?? []).map(agent => {
    let positive = 0
    let negative = 0
    const segments = agent.segments.map((value, index) => {
      if (!Number.isFinite(value) || value === 0) {
        return null
      }
      const start = value > 0 ? positive : negative + value
      if (value > 0) {
        positive += value
      } else {
        negative += value
      }
      return { index, value, start }
    }).filter(Boolean)
    min = Math.min(min, negative)
    max = Math.max(max, positive)
    return { ...agent, segments }
  })
  const span = max - min || 1
  return {
    min,
    max,
    ticks: [0, 0.25, 0.5, 0.75, 1].map(ratio => min + span * ratio),
    rows: rows.map(row => ({
      ...row,
      segments: row.segments.map(segment => ({
        ...segment,
        left: ((Math.min(segment.start, segment.start + segment.value) - min) / span) * 100,
        width: (Math.abs(segment.value) / span) * 100,
      })),
    })),
  }
}
