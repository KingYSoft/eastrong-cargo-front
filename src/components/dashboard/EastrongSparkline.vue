<template>
  <div class="eastrong-sparkline">
    <svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 160 44">
      <defs>
        <linearGradient :id="gradientId" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" :stop-color="color" stop-opacity="0.25" />
          <stop offset="100%" :stop-color="color" stop-opacity="0" />
        </linearGradient>
      </defs>

      <path :d="areaPath" :fill="`url(#${gradientId})`" />
      <path :d="linePath" fill="none" :stroke="color" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
    </svg>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  defineOptions({ name: 'EastrongSparkline' })

  const props = defineProps({
    values: { type: Array, default: () => [] },
    color: { type: String, default: '#3b82f6' },
  })

  const gradientId = computed(
    () => `spark-${Math.random().toString(36).slice(2, 9)}`,
  )

  const points = computed(() => {
    const data = props.values.length > 0 ? props.values : [0, 0]
    const min = Math.min(...data)
    const max = Math.max(...data)
    const range = max - min || 1
    const width = 160
    const height = 44
    const padding = 3
    return data.map((value, index) => ({
      x: (index / (data.length - 1 || 1)) * width,
      y: padding + (1 - (value - min) / range) * (height - padding * 2),
    }))
  })

  const linePath = computed(() =>
    points.value.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),
  )

  const areaPath = computed(() => {
    const pts = points.value
    if (pts.length === 0) return ''
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    return `${line} L ${pts[pts.length - 1].x.toFixed(1)} 44 L ${pts[0].x.toFixed(1)} 44 Z`
  })
</script>

<style lang="scss" scoped>
  .eastrong-sparkline {
    width: 100%;
    height: 44px;

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  }
</style>
