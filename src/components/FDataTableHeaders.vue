<template>
  <div class="v-data-table-header__content">
    <v-menu v-model="menuOpened" :close-on-content-click="false" @update:model-value="onMenuChange">
      <template #activator="{ props: activatorProps }">
        <div v-bind="activatorProps" class="d-flex align-center ga-1" @click.stop>
          <span class="flex-1-1">{{ slotProps.column.title }}</span>

          <v-badge
            v-if="selectedValues.length > 0"
            bordered
            class="ma-0 badge-d"
            color="primary"
            dot
            :offset-x="0"
            :offset-y="0"
          >
            <v-btn
              class="ma-0 pa-0"
              density="comfortable"
              rounded="md"
              style="width: 20px; height: 20px; min-width: 20px"
              variant="text"
            >
              <v-icon icon="mdi-filter-variant" size="14" />
            </v-btn>
          </v-badge>

          <v-btn
            v-else
            class="ma-0 pa-0"
            density="comfortable"
            rounded="md"
            style="width: 20px; height: 20px; min-width: 20px"
            variant="text"
          >
            <v-icon icon="mdi-filter-variant" size="14" />
          </v-btn>
        </div>
      </template>

      <v-card class="overflow-y-auto" min-width="240px">
        <v-card-text class="py-3">
          <v-form class="ref-form-pre" @submit.prevent>
            <v-text-field
              v-model="inputText"
              clearable
              density="compact"
              hide-details
              :placeholder="t('$vuetify.custom.dataTable.menus.inputPlaceholder')"
              type="text"
            />
          </v-form>
        </v-card-text>

        <v-divider />

        <v-list
          v-model:selected="selected"
          class="pa-0 filter-options"
          select-strategy="leaf"
          width="280px"
        >
          <v-virtual-scroll :items="visibleOptions" :style="{ maxHeight: diaTblMaxHeight }">
            <template #default="{ item }">
              <v-list-item
                :key="item"
                :disabled="!optionCounts.get(item)"
                :title="formatOptionLabel(item)"
                :value="item"
              >
                <template #append>
                  <span class="text-medium-emphasis">{{ optionCounts.get(item) ?? 0 }}</span>
                </template>

                <template #prepend="{ isSelected, select }">
                  <v-list-item-action class="ma-0" start>
                    <v-checkbox-btn
                      :disabled="!optionCounts.get(item)"
                      :model-value="isSelected"
                      @update:model-value="select"
                    />
                  </v-list-item-action>
                </template>
              </v-list-item>
            </template>
          </v-virtual-scroll>
        </v-list>

        <v-divider />

        <v-card-actions class="justify-space-between align-end">
          <v-btn
            :prepend-icon="
              someVisibleSelected && !allVisibleSelected
                ? 'mdi-checkbox-intermediate'
                : allVisibleSelected
                  ? 'mdi-checkbox-marked'
                  : 'mdi-checkbox-blank-outline'
            "
            size="small"
            :text="t('$vuetify.custom.dataTable.selectAll')"
            variant="outlined"
            @click="invertVisible"
          />

          <div class="d-flex align-center">
            <v-btn
              size="small"
              :text="t('$vuetify.custom.dialog.btn.reset')"
              variant="plain"
              @click="resetDraft"
            />

            <v-btn
              color="primary"
              size="small"
              :text="t('$vuetify.custom.dialog.btn.confirm')"
              variant="tonal"
              @click="confirmHandle"
            />
          </div>
        </v-card-actions>
      </v-card>
    </v-menu>

    <v-icon
      v-if="slotProps.column.sortable"
      class="v-data-table-header__sort-icon"
      :icon="slotProps.getSortIcon(slotProps.column)"
      size="16"
      @click.stop="slotProps.toggleSort(slotProps.column)"
    />
  </div>
</template>

<script>
  import { computed, ref, toRef, watch } from 'vue'
  import { useDisplay, useLocale } from 'vuetify'
  import { columnLabel, columnValues, compareAmounts } from '@/composables/useEastrongTable'

  export function useFilterDraft(appliedValues, apply) {
    const selected = ref([...appliedValues.value])
    const discardDraft = () => {
      selected.value = [...appliedValues.value]
    }
    const resetDraft = () => {
      selected.value = []
    }
    const confirmDraft = () => {
      apply([...selected.value])
    }
    watch(appliedValues, discardDraft)
    return { selected, discardDraft, resetDraft, confirmDraft }
  }

  export function invertVisibleSelection(current, visible) {
    const selected = new Set(current)
    const allSelected = visible.length > 0 && visible.every(value => selected.has(value))
    for (const value of visible) {
      if (allSelected) selected.delete(value)
      else selected.add(value)
    }
    return [...selected]
  }

  export function sortOptionsByAvailability(options, counts) {
    return [...options].sort((a, b) => Number(counts.get(b) > 0) - Number(counts.get(a) > 0))
  }

  export function countColumnValues(items, column) {
    const counts = new Map()
    for (const row of items) {
      for (const value of new Set(columnValues(row, column))) {
        counts.set(value, (counts.get(value) || 0) + 1)
      }
    }
    return counts
  }
</script>

<script setup>
  defineOptions({ name: 'FDataTableHeaders' })
  const props = defineProps({
    slotProps: { type: Object, required: true },
    sourceItems: { type: Array, default: () => [] },
    getAvailableItems: { type: Function, default: null },
    selectedValues: { type: Array, default: () => [] },
  })
  const emit = defineEmits(['update:filter'])
  const { t } = useLocale()
  const blankLabel = computed(() => t('$vuetify.custom.dataTable.blank'))
  const formatOptionLabel = value => columnLabel(column.value, value, blankLabel.value)
  const display = useDisplay()
  const diaTblMaxHeight = computed(() => (display.name.value === 'xs' ? '200px' : '240px'))
  const menuOpened = ref(false)
  const inputText = ref('')
  const { selected, discardDraft, resetDraft, confirmDraft } = useFilterDraft(
    toRef(props, 'selectedValues'),
    values => {
      emit('update:filter', props.slotProps.column.key, values)
    },
  )
  const column = computed(() => props.slotProps.column)
  const optionCounts = computed(() =>
    countColumnValues(
      props.getAvailableItems ? props.getAvailableItems(column.value.key) : props.sourceItems,
      column.value,
    ),
  )
  const options = computed(() => {
    const callback = column.value.filterGenItemCallback
    const source = callback
      ? callback(column.value.key, props.sourceItems)
      : props.sourceItems.flatMap(row => columnValues(row, column.value))
    const values = [...new Set((Array.isArray(source) ? source : []).map(value => String(value ?? '').trim()))]
    if (typeof column.value.sort === 'function') {
      values.sort(column.value.sort)
    } else if (column.value.filterItemSortType === 'Number') {
      values.sort(compareAmounts)
    } else if (column.value.filterItemSortType === 'Date') {
      values.sort((a, b) => (Date.parse(a) || 0) - (Date.parse(b) || 0))
    } else {
      values.sort((a, b) => formatOptionLabel(a).localeCompare(formatOptionLabel(b)))
    }
    return values
  })
  const visibleOptions = computed(() =>
    sortOptionsByAvailability(
      options.value.filter(value =>
        formatOptionLabel(value).toLowerCase().includes((inputText.value || '').toLowerCase()),
      ),
      optionCounts.value,
    ),
  )
  const selectableVisibleOptions = computed(() =>
    visibleOptions.value.filter(value => optionCounts.value.get(value) > 0),
  )
  const someVisibleSelected = computed(() =>
    selectableVisibleOptions.value.some(value => selected.value.includes(value)),
  )
  const allVisibleSelected = computed(
    () =>
      selectableVisibleOptions.value.length > 0 &&
      selectableVisibleOptions.value.every(value => selected.value.includes(value)),
  )

  const invertVisible = () => {
    selected.value = invertVisibleSelection(selected.value, selectableVisibleOptions.value)
  }
  const confirmHandle = () => {
    confirmDraft()
    menuOpened.value = false
  }
  const onMenuChange = () => {
    inputText.value = ''
    discardDraft()
  }
</script>
<style lang="scss" scoped>
  .filter-options :deep(.v-list-item--active > .v-list-item__overlay) {
    opacity: 0;
  }

  .badge-d {
    :deep(.v-badge__wrapper) {
      padding: 0;
      margin: 0;
    }
  }
</style>
