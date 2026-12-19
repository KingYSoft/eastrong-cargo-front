<template>
  <v-text-field
    v-model="inputValue"
    :active="open"
    append-inner-icon="mdi-calendar-month"
    class="date-picker"
    :focused="open"
    :rules="rules"
    v-bind="getProps"
    :width="width"
    @click:control="openPicker"
    @keydown.enter="openPicker"
    @update:focused="focused => !focused && updateVal()"
  >
    <v-menu
      v-model="open"
      activator="parent"
      class="date-picker_menu"
      :close-delay="100"
      :close-on-content-click="false"
      :open-delay="0"
      :open-on-click="false"
      :open-on-focus="false"
      :open-on-hover="false"
      :transition="false"
    >
      <v-card>
        <v-date-picker
          v-if="open"
          bg-color="date-picker-background"
          color="red"
          hide-header
          :max="max"
          :min="min"
          :model-value="newDate"
          show-adjacent-months
          :view-mode="pickerView"
          @update:model-value="selectDate"
          @update:view-mode="changeView"
          @update:year="pickerYear = $event"
        >
          <!-- 同一个月份跨年选择时，Vuetify 不一定触发 update:month。 -->
          <template v-if="type === 'month'" #month="{ i, props: monthProps }">
            <v-btn v-bind="{ ...monthProps, onClick: () => selectMonth(i) }" />
          </template>
        </v-date-picker>
      </v-card>
    </v-menu>

    <template v-if="$slots.prepend" #prepend>
      <slot name="prepend" />
    </template>
  </v-text-field>
</template>
<script setup>
  import { computed, ref, toRefs, watch } from 'vue'
  import { useAppStore } from '@/stores/app'

  const appStore = useAppStore()
  defineOptions({
    name: 'FDatePicker',
  })

  const props = defineProps({
    min: {
      type: String,
      default: () => {
        return '2000-01-01'
      },
    },
    max: {
      type: String,
      default: () => {
        return '2099-12-31'
      },
    },
    width: {
      type: String,
      default: () => {
        return null
      },
    },
    minWidth: {
      type: String,
      default: () => {
        return '100%'
      },
    },
    label: {
      type: String,
      default: () => {
        return null
      },
    },
    rules: {
      type: Array,
      default: () => {
        return []
      },
    },
    dateProps: {
      type: Object,
      default: () => {
        return {}
      },
    },
    /** Vuetify v-date-picker 类型：date（完整日期）/ month（仅选月份） */
    type: {
      type: String,
      default: 'date',
    },
    /** month 模式输出格式：yyyy-MM / yyyy/MM */
    valueFormat: {
      type: String,
      default: 'yyyy-MM',
    },
  })
  const { dateProps, min, max, label, minWidth, width, type, valueFormat } = toRefs(props)

  const dateValue = defineModel('date-value', {
    type: String,
    default: () => null,
  })
  const getProps = computed(() => ({
    clearable: true,
    color: 'primary',
    density: 'compact',
    hideDetails: true,
    placeholder: type.value === 'month' ? valueFormat.value : 'yyyy-MM-dd',
    variant: 'outlined',
    ...dateProps.value,
    label: label.value,
    minWidth: minWidth.value,
  }))
  const open = ref(false)
  const newDate = ref(new Date())
  const pickerYear = ref(newDate.value.getFullYear())
  const pickerView = ref('month')
  const monthDraft = ref(dateValue.value)
  watch(dateValue, value => {
    monthDraft.value = value
  })
  const inputValue = computed({
    get: () => type.value === 'month' ? monthDraft.value : dateValue.value,
    set: value => {
      if (type.value === 'month') {
        monthDraft.value = value
        if (value === null) dateValue.value = null
      } else {
        dateValue.value = value
      }
    },
  })
  const isReadonly = computed(
    () => Boolean(dateProps.value?.readonly) || Boolean(dateProps.value?.disabled),
  )
  const changeView = view => {
    // Vuetify 的 month 是日期网格，months 才是月份网格。
    pickerView.value = type.value === 'month' && view === 'month' ? 'months' : view
  }
  const openPicker = () => {
    if (isReadonly.value || open.value) return
    updateVal()
    pickerYear.value = newDate.value.getFullYear()
    changeView('month')
    open.value = true
  }
  const selectDate = date => {
    if (date) newDate.value = date
    dateValue.value = date ? appStore.utils.formatDate(date) : null
    open.value = false
  }
  const setMonth = (year, monthIndex) => {
    newDate.value = new Date(year, monthIndex, 1)
    const separator = valueFormat.value.includes('/') ? '/' : '-'
    monthDraft.value = `${year}${separator}${String(monthIndex + 1).padStart(2, '0')}`
    dateValue.value = monthDraft.value
  }
  const selectMonth = index => {
    setMonth(pickerYear.value, index)
    open.value = false
  }
  const isValidMonth = month =>
    /^\d{4}-(0[1-9]|1[0-2])$/.test(month) &&
    (!min.value || month >= min.value.slice(0, 7)) &&
    (!max.value || month <= max.value.slice(0, 7))

  const updateVal = () => {
    const value = inputValue.value
    if (type.value === 'month') {
      const month = value?.replace('/', '-')
      if (!month && getProps.value.clearable !== false) {
        dateValue.value = null
      } else if (isValidMonth(month)) {
        setMonth(Number(month.slice(0, 4)), Number(month.slice(5)) - 1)
      } else {
        monthDraft.value = dateValue.value
      }
    } else if (value) {
      if (appStore.utils.isValidDate(value)) {
        newDate.value = new Date(`${value}T00:00:00`)
      } else {
        dateValue.value = appStore.utils.formatDate(newDate.value)
      }
    }
  }
</script>
<style lang="scss" scoped>
  .date-picker {
    :deep(.v-field) {
      .v-field__append-inner {
        .mdi-calendar-month {
          margin-inline-end: 4px !important;
          // &.v-icon {
          //   --v-icon-size-multiplier: 0.8 !important;
          // }
        }
      }
    }
  }
  .date-picker_menu {
    :deep(.v-overlay__content) {
      min-width: auto !important;
      width: auto !important;
    }
  }
</style>
