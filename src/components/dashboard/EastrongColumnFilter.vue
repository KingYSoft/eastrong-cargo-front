<template>
  <v-menu v-model="menuOpen" :close-on-content-click="false" location="bottom start">
    <template #activator="{ props: activatorProps }">
      <span v-bind="activatorProps" class="ecol-filter__activator" @click.stop>
        <v-badge v-if="applied.length > 0" bordered class="ecol-filter__badge" color="primary" dot :offset-x="0" :offset-y="0">
          <span class="ecol-filter__btn">
            <v-icon icon="mdi-filter-variant" size="14" />
          </span>
        </v-badge>

        <span v-else class="ecol-filter__btn">
          <v-icon icon="mdi-filter-variant" size="14" />
        </span>
      </span>
    </template>

    <v-card class="ecol-filter" max-width="260" min-width="230">
      <v-card-text class="ecol-filter__search">
        <v-text-field
          v-model="inputText"
          clearable
          density="compact"
          hide-details
          :placeholder="L('tableFilter.searchPlaceholder')"
          variant="outlined"
        />
      </v-card-text>

      <v-divider />

      <v-list v-model:selected="selected" class="ecol-filter__list" density="compact" select-strategy="leaf">
        <v-list-item
          v-for="option in visibleOptions"
          :key="option.value"
          :disabled="!option.count"
          :title="formatLabel(option.value)"
          :value="option.value"
        >
          <template #prepend="{ isSelected, select }">
            <v-checkbox-btn
              :disabled="!option.count"
              :model-value="isSelected"
              @update:model-value="select"
            />
          </template>

          <template #append>
            <span class="ecol-filter__count">{{ option.count }}</span>
          </template>
        </v-list-item>
      </v-list>

      <v-divider />

      <v-card-actions class="ecol-filter__actions">
        <v-btn
          :prepend-icon="
            someVisibleSelected && !allVisibleSelected
              ? 'mdi-checkbox-intermediate'
              : allVisibleSelected
                ? 'mdi-checkbox-marked'
                : 'mdi-checkbox-blank-outline'
          "
          size="small"
          variant="outlined"
          @click="invertVisible"
        >
          {{ selectAllLabel }}
        </v-btn>

        <div class="d-flex align-center">
          <v-btn size="small" variant="plain" @click="resetDraft">{{ L('tableFilter.reset') }}</v-btn>

          <v-btn color="primary" size="small" variant="tonal" @click="confirmHandle">
            {{ L('tableFilter.confirm') }}
          </v-btn>
        </div>
      </v-card-actions>
    </v-card>
  </v-menu>
</template>

<script setup>
  import { computed, ref, toRef, watch } from 'vue'
  import { useLocale } from 'vuetify'

  defineOptions({ name: 'EastrongColumnFilter' })

  const props = defineProps({
    /** 该列所有可选值及出现次数：[{ value, count }] */
    options: { type: Array, default: () => [] },
    /** 已应用（确认）的选中值 */
    applied: { type: Array, default: () => [] },
    /** 空值展示文案 */
    blankLabel: { type: String, default: '(Blank)' },
  })

  const emit = defineEmits(['update:filter'])

  const { t } = useLocale()
  const L = key => {
    const path = `$vuetify.custom.eastrong.${key}`
    const value = t(path)
    return value === path ? String(key).split('.').pop() : value
  }

  const formatLabel = value => (value === '' ? props.blankLabel : String(value ?? ''))

  const menuOpen = ref(false)
  const inputText = ref('')
  const appliedRef = toRef(props, 'applied')

  /** 草稿选中值：打开面板时复制已应用值，关闭时丢弃未确认改动 */
  const selected = ref([...appliedRef.value])
  const discardDraft = () => {
    selected.value = [...appliedRef.value]
  }
  watch(appliedRef, discardDraft)

  const onMenuChange = open => {
    if (!open) {
      inputText.value = ''
      discardDraft()
    }
  }
  watch(menuOpen, onMenuChange)

  /** 搜索过滤 + 可用项（count > 0）优先排序，与 ebooking 行为一致 */
  const visibleOptions = computed(() => {
    const kw = (inputText.value || '').trim().toLowerCase()
    const list = props.options.filter(option => formatLabel(option.value).toLowerCase().includes(kw))
    return [...list].sort((a, b) => Number(b.count > 0) - Number(a.count > 0))
  })

  const selectableVisible = computed(() => visibleOptions.value.filter(option => option.count > 0))
  const someVisibleSelected = computed(() =>
    selectableVisible.value.some(option => selected.value.includes(option.value)),
  )
  const allVisibleSelected = computed(
    () =>
      selectableVisible.value.length > 0 &&
      selectableVisible.value.every(option => selected.value.includes(option.value)),
  )
  const selectAllLabel = computed(() =>
    someVisibleSelected.value && !allVisibleSelected.value
      ? L('tableFilter.selectAll')
      : allVisibleSelected.value
        ? L('tableFilter.deselectAll')
        : L('tableFilter.selectAll'),
  )

  /** 全选/反选当前可见且可用的选项 */
  const invertVisible = () => {
    const values = selectableVisible.value.map(option => option.value)
    if (allVisibleSelected.value) {
      selected.value = selected.value.filter(value => !values.includes(value))
    } else {
      selected.value = [...new Set([...selected.value, ...values])]
    }
  }

  const resetDraft = () => {
    selected.value = []
  }

  const confirmHandle = () => {
    emit('update:filter', [...selected.value])
    menuOpen.value = false
  }
</script>

<style scoped lang="scss">
  .ecol-filter__activator {
    display: inline-flex;
    align-items: center;
    cursor: pointer;
  }

  .ecol-filter__btn {
    width: 22px;
    height: 22px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    color: #94a3b8;

    .ecol-filter__activator:hover & { background: #f1f5f9; color: #475569; }
  }

  .ecol-filter__badge {
    :deep(.v-badge__wrapper) { padding: 0; margin: 0; }
  }

  .ecol-filter {
    border: 1px solid #e2e8f0;
    box-shadow: 0 12px 30px rgba(15, 23, 42, 0.12) !important;

    &__search {
      padding: 10px 12px 6px;

      :deep(.v-field__input) { font-size: 14px; }
    }

    &__list {
      max-height: 240px;
      overflow-y: auto;
      padding: 0;
    }

    &__count { color: #94a3b8; font-size: 11px; }

    &__actions {
      padding: 6px 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
  }
</style>
