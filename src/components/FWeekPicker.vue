<template>
  <v-autocomplete
    v-if="single"
    clearable
    :custom-filter="filterSingleWeek"
    density="compact"
    hide-details
    :items="allWeekItems"
    :menu-props="{ contentClass: 'week-picker-menu' }"
    :model-value="weeks[0] ?? null"
    :placeholder="placeholder"
    single-line
    variant="outlined"
    @update:focused="onSingleFocus"
    @update:model-value="onSingleSelect"
  >
    <template v-if="$slots.prepend" #prepend>
      <slot name="prepend" />
    </template>
  </v-autocomplete>

  <div
    v-else
    v-click-outside="closeMenu"
    class="week-picker"
  >
    <div class="week-picker-main">
      <div class="week-picker-row d-flex align-center">
        <div v-if="$slots.prepend" class="week-picker-prepend">
          <slot name="prepend" />
        </div>

        <div
          class="week-picker-control"
          :class="{ 'week-picker-control--focused': menuOpen }"
          :style="controlStyle"
          @click="focusInput"
        >
          <div class="week-picker-chips d-flex align-center ga-1">
            <v-chip
              v-for="key in visibleWeeks"
              :key="key"
              class="week-picker-chip"
              color="primary"
              label
              size="small"
              variant="tonal"
            >
              {{ weekLabel(key) }}
            </v-chip>

            <v-chip
              v-if="hiddenWeekCount > 0"
              class="week-picker-chip week-picker-chip--more"
              color="primary"
              label
              size="small"
              variant="outlined"
            >
              +{{ hiddenWeekCount }}
            </v-chip>
          </div>

          <input
            ref="inputRef"
            v-model="search"
            class="week-picker-search"
            :placeholder="sortedWeeks.length > 0 ? '' : placeholder"
            type="text"
            @focus="openMenu"
            @keydown.enter.prevent="selectFirstFiltered"
            @keydown.esc="closeMenu"
          >

          <v-btn
            v-if="sortedWeeks.length > 0 || search"
            class="week-picker-clear"
            density="compact"
            icon="mdi-close"
            size="x-small"
            variant="text"
            @click.stop="onClear"
          />

          <v-icon class="week-picker-caret" icon="mdi-menu-down" size="18" />
        </div>
      </div>

      <v-card
        v-show="menuOpen"
        class="week-picker-panel"
        elevation="4"
        min-width="360"
      >
        <div class="px-3 py-2 text-caption text-medium-emphasis">
          {{ placeholder }}
        </div>

        <v-divider />

        <div ref="scrollHostRef" class="week-picker-scroll-host">
          <v-virtual-scroll
            class="week-picker-scroll"
            height="320"
            :item-height="ITEM_HEIGHT"
            :items="filteredWeekItems"
          >
            <template #default="{ item }">
              <div
                class="week-picker-item d-flex align-center px-3"
                :class="{ 'week-picker-item--active': weeks.includes(item.value) }"
                @click="toggleWeek(item.value)"
              >
                <v-checkbox
                  class="week-picker-checkbox flex-grow-0"
                  density="compact"
                  hide-details
                  :model-value="weeks.includes(item.value)"
                  @click.stop
                  @update:model-value="toggleWeek(item.value)"
                />

                <div class="week-picker-item-text d-flex align-center justify-space-between min-w-0 flex-grow-1 ga-2">
                  <span class="text-body-2 text-truncate">{{ item.title }}</span>

                  <span class="week-picker-item-year text-caption text-medium-emphasis flex-shrink-0">
                    {{ item.yearLabel }}
                  </span>
                </div>
              </div>
            </template>
          </v-virtual-scroll>
        </div>

        <div
          v-if="filteredWeekItems.length === 0"
          class="text-center text-medium-emphasis text-body-2 pa-4"
        >
          {{ t('$vuetify.noDataText') }}
        </div>
      </v-card>
    </div>
  </div>
</template>

<script setup>
  import { computed, nextTick, ref, toRefs, watch } from 'vue'
  import { useLocale } from 'vuetify'
  import {
    formatWeekChipLabel,
    getIsoWeekKey,
    listIsoWeeksAround,
    listIsoWeekWindow,
    matchIsoWeekQuery,
    parseIsoWeekKey,
  } from '@/utils/isoWeek'

  defineOptions({
    name: 'FWeekPicker',
  })

  const props = defineProps({
    width: {
      type: String,
      default: null,
    },
    minWidth: {
      type: String,
      default: '360px',
    },
    placeholder: {
      type: String,
      default: 'Search WK5 / 5 → Week 5, 15, 51, 52…',
    },
    weekLabelPrefix: {
      type: String,
      default: 'Week',
    },
    yearsBack: {
      type: Number,
      default: 2,
    },
    yearsForward: {
      type: Number,
      default: 1,
    },
    single: Boolean,
    weekWindow: {
      type: Object,
      default: null,
    },
  })

  const { width, minWidth, placeholder, weekLabelPrefix, yearsBack, yearsForward } = toRefs(props)
  const { current, t } = useLocale()

  /** 周选项文案跟随当前语言，避免日期月份与界面语言混用 */
  const weekLabel = key => formatWeekChipLabel(key, weekLabelPrefix.value, current.value)

  const weeks = defineModel('weeks', {
    type: Array,
    default: () => [],
  })

  const search = ref('')
  const menuOpen = ref(false)
  const scrollHostRef = ref(null)
  const inputRef = ref(null)
  const weekReference = ref(new Date())

  const ITEM_HEIGHT = 40
  const MAX_VISIBLE_CHIPS = 2

  const controlStyle = computed(() => ({
    width: width.value || undefined,
    minWidth: minWidth.value || undefined,
  }))

  const sortedWeeks = computed(() =>
    [...weeks.value].sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })),
  )

  const visibleWeeks = computed(() => sortedWeeks.value.slice(0, MAX_VISIBLE_CHIPS))

  const hiddenWeekCount = computed(() =>
    Math.max(0, sortedWeeks.value.length - MAX_VISIBLE_CHIPS),
  )

  const allWeekItems = computed(() => {
    const keys = props.weekWindow
      ? listIsoWeekWindow(weekReference.value, props.weekWindow.back, props.weekWindow.forward)
      : listIsoWeeksAround(yearsBack.value, yearsForward.value)
    return keys.map(key => {
      const parsed = parseIsoWeekKey(key)
      return {
        value: key,
        title: weekLabel(key),
        week: parsed?.week ?? 0,
        year: parsed?.year ?? 0,
        yearLabel: parsed ? String(parsed.year) : '',
      }
    })
  })

  function filterSingleWeek(title, query, item) {
    return matchIsoWeekQuery(query, item.raw.week, title, item.raw.value)
  }

  function onSingleFocus(focused) {
    if (focused && props.weekWindow) weekReference.value = new Date()
  }

  function onSingleSelect(key) {
    weeks.value = key ? [key] : []
  }

  const filteredWeekItems = computed(() => {
    const q = search.value ?? ''
    return allWeekItems.value.filter(item =>
      matchIsoWeekQuery(q, item.week, item.title, item.value),
    )
  })

  watch(menuOpen, async open => {
    if (!open) {
      search.value = ''
      return
    }
    await nextTick()
    requestAnimationFrame(() => {
      scrollToFirstSelected()
    })
  })

  function focusInput() {
    openMenu()
    inputRef.value?.focus()
  }

  function openMenu() {
    if (props.weekWindow && !menuOpen.value) weekReference.value = new Date()
    menuOpen.value = true
  }

  function closeMenu() {
    menuOpen.value = false
    search.value = ''
  }

  function toggleWeek(key) {
    weeks.value = weeks.value.includes(key)
      ? weeks.value.filter(item => item !== key)
      : [...weeks.value, key]
  }

  function onClear() {
    if (search.value) {
      search.value = ''
      return
    }
    weeks.value = []
  }

  function selectFirstFiltered() {
    const first = filteredWeekItems.value[0]
    if (!first) return
    if (!weeks.value.includes(first.value)) {
      weeks.value = [...weeks.value, first.value]
    }
    search.value = ''
  }

  function scrollToFirstSelected() {
    const firstSelected = sortedWeeks.value[0] || getIsoWeekKey(new Date())
    const index = filteredWeekItems.value.findIndex(item => item.value === firstSelected)
    if (index < 0) return

    const host = scrollHostRef.value
    const scroller = host?.querySelector?.('.v-virtual-scroll')
    if (!scroller) return
    scroller.scrollTop = index * ITEM_HEIGHT
  }

</script>

<style lang="scss" scoped>
  .week-picker {
    display: flex;
    align-items: center;
    flex: 1 1 420px;
    min-width: 360px;
    max-width: 640px;
  }

  .week-picker-main {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    width: 100%;
  }

  .week-picker-row {
    width: 100%;
    gap: 8px;
  }

  .week-picker-prepend {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    color: rgba(var(--v-theme-on-surface), 0.7);
  }

  .week-picker-control {
    display: flex;
    align-items: center;
    flex: 1 1 auto;
    gap: 6px;
    min-width: 0;
    min-height: var(--ref-form-input-height, 32px);
    height: var(--ref-form-input-height, 32px);
    padding: 0 8px 0 10px;
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
    border-radius: 4px;
    background: rgb(var(--v-theme-surface));
    cursor: text;
  }

  .week-picker-control--focused {
    border-color: rgb(var(--v-theme-primary));
    outline: 1px solid rgb(var(--v-theme-primary));
  }

  .week-picker-chips {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    max-width: calc(100% - 96px);
    overflow: hidden;
  }

  .week-picker-chip {
    flex: 0 0 auto;
    max-width: none;
  }

  .week-picker-chip--more {
    padding-inline: 8px;
  }

  .week-picker-chip :deep(.v-chip__content) {
    overflow: visible;
    text-overflow: clip;
    white-space: nowrap;
  }

  .week-picker-search {
    flex: 1 1 auto;
    min-width: 0;
    width: 100%;
    border: 0;
    outline: 0;
    background: transparent;
    color: rgba(var(--v-theme-text-input-color), 1);
    font-size: var(--ref-form-input-font-size, xx-small);
    line-height: 1.4;
    overflow: visible;
    text-overflow: clip;
  }

  .week-picker-search::placeholder {
    color: rgba(var(--v-theme-on-surface), 0.45);
    font-size: var(--ref-form-input-font-size, xx-small);
    opacity: 1;
  }

  .week-picker-clear {
    flex: 0 0 auto;
  }

  .week-picker-caret {
    flex: 0 0 auto;
    opacity: 0.7;
  }

  .week-picker-panel {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    z-index: 10;
    width: max(100%, 360px);
  }

  .week-picker-scroll-host,
  .week-picker-scroll {
    width: 100%;
  }

  .week-picker-item {
    height: 40px;
    cursor: pointer;
    border-bottom: 1px solid rgba(var(--v-border-color), 0.08);
  }

  .week-picker-item:hover,
  .week-picker-item--active {
    background: rgba(var(--v-theme-primary), 0.06);
  }

  .week-picker-checkbox {
    margin-inline-end: 4px;
  }

  .week-picker-checkbox :deep(.v-selection-control) {
    --v-selection-control-size: 18px;
    min-height: 18px;
  }

  .week-picker-checkbox :deep(.v-selection-control__wrapper),
  .week-picker-checkbox :deep(.v-selection-control__input) {
    width: 18px;
    height: 18px;
  }

  .week-picker-checkbox :deep(.v-icon) {
    font-size: 18px;
  }
</style>

<!-- 单选下拉菜单 teleport 到 body，scoped 样式无法覆盖，改用 contentClass 限定作用域 -->
<style lang="scss">
  .week-picker-menu {
    /* 菜单项的灰底来自 overlay 的 currentColor + opacity；统一替换为主题色。
       未选中/未 hover 项 opacity 为 0 不可见，选中与 hover 项自然呈现主题色。 */
    .v-list-item > .v-list-item__overlay {
      background-color: rgb(var(--v-theme-primary)) !important;
    }

    .v-list-item--active .v-list-item-title,
    .v-list-item--active .v-list-item__prepend .v-icon {
      color: rgb(var(--v-theme-primary)) !important;
    }
  }
</style>
