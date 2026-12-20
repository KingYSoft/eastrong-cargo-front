<template>
  <div class="edash">
    <!-- 页面标题 -->
    <div class="edash-page-head">
      <div>
        <h1 class="edash-title">{{ L(text.title) }}</h1>
        <p class="edash-subtitle">{{ L(text.subtitle) }}</p>
      </div>

      <div class="upload-head-actions">
        <span class="upload-week-btn">
          <v-icon icon="mdi-calendar-week" size="18" />
          {{ L('upload.currentWeek', { week: currentWeek }) }}
        </span>

        <button class="upload-main-btn" type="button" @click="openUploadDialog">
          <v-icon icon="mdi-cloud-upload-outline" size="18" />
          {{ L('upload.uploadFour') }}
        </button>
      </div>
    </div>

    <!-- 四份模板（精简：图标 + 名称 + 状态） -->
    <section class="upload-grid">
      <article v-for="tpl in templates" :key="tpl.key" class="edash-card upload-card">
        <span class="upload-card__icon" :style="{ color: tpl.color, background: `${tpl.color}14` }">
          <v-icon :icon="tpl.icon" size="20" />
        </span>

        <span class="upload-card__name">{{ tpl.name }}</span>
        <span class="edash-chip edash-chip--ok">{{ L('upload.templateReady') }}</span>
      </article>
    </section>

    <!-- 上传历史 -->
    <article class="edash-card">
      <div class="edash-panel__header">
        <div class="edash-panel__title">{{ L('upload.historyTitle') }}</div>
        <span class="edash-panel__select">{{ L('upload.byWeek') }}</span>
      </div>

      <!-- 已应用列筛选 chips -->
      <div v-if="appliedChips.length > 0" class="upload-applied-bar">
        <button class="upload-applied-bar__clear" type="button" @click="clearAllFilters">
          {{ L('tableFilter.clearAll') }}
        </button>

        <span class="upload-applied-bar__label">{{ L('tableFilter.applied') }}:</span>

        <span v-for="chip in appliedChips" :key="`${chip.field}-${chip.value}`" class="upload-applied-chip">
          {{ chip.label }}
          <v-icon icon="mdi-close" size="14" @click="removeChip(chip)" />
        </span>
      </div>

      <div class="upload-table-wrap">
        <v-data-table
          v-model:page="currentPage"
          class="table-filter upload-vtable"
          density="compact"
          :headers="tableHeaders"
          hide-default-footer
          item-value="week"
          :items="displayRows"
          :items-per-page="pageSize"
        >
          <!-- 表头：复用 ebooking 表头组件（漏斗筛选 + hover 排序箭头） -->
          <template
            v-for="col in columns"
            :key="`header-${col.field}`"
            #[`header.${col.field}`]="slotProps"
          >
            <FDataTableHeaders
              :get-available-items="getAvailableItems"
              :selected-values="columnFilters[col.field]"
              :slot-props="slotProps"
              :source-items="history"
              @update:filter="setColumnFilter"
            />
          </template>

          <!-- 四份文件状态列：Success 徽章 -->
          <template
            v-for="field in STATUS_FIELDS"
            :key="`item-${field}`"
            #[`item.${field}`]="{ item }"
          >
            <span class="edash-chip edash-chip--ok">{{ L(item[field]) }}</span>
          </template>
        </v-data-table>
      </div>

      <!-- 分页（与首页一致：Showing + 页码） -->
      <div class="upload-pagination">
        <span>
          {{ L('tableFilter.showing', { from: showingFrom, to: showingTo, total: displayRows.length }) }}
        </span>

        <div class="upload-pagination__pages">
          <button :disabled="currentPage === 1" type="button" @click="currentPage--">
            <v-icon icon="mdi-chevron-left" size="15" />
          </button>

          <template v-for="(page, index) in visiblePages" :key="`${page}-${index}`">
            <span v-if="page === '...'" class="upload-pagination__ellipsis">...</span>

            <button
              v-else
              :class="{ 'is-active': page === currentPage }"
              type="button"
              @click="currentPage = page"
            >
              {{ page }}
            </button>
          </template>

          <button :disabled="currentPage === totalPages" type="button" @click="currentPage++">
            <v-icon icon="mdi-chevron-right" size="15" />
          </button>
        </div>
      </div>
    </article>

    <!-- 统一上传弹框：4 个模板分别上传 -->
    <v-dialog v-model="uploadDialog" max-width="560" @after-leave="resetUploadDialog">
      <v-card class="upload-dialog">
        <v-card-title class="upload-dialog__title">
          <v-icon class="mr-2" icon="mdi-cloud-upload-outline" size="22" />
          {{ L('upload.dialogTitle') }}
        </v-card-title>

        <v-card-text class="upload-dialog__body">
          <p class="upload-dialog__hint">{{ L('upload.dialogHint') }}</p>

          <div class="upload-dialog__week">
            <span class="upload-dialog__week-label">{{ L('upload.week') }}</span>

            <FWeekPicker
              v-model:weeks="selectedWeeks"
              class="upload-dialog__week-picker"
              :placeholder="L('upload.weekPlaceholder')"
              single
              :week-label-prefix="L('upload.weekPrefix')"
              :week-window="weekWindow"
            />
          </div>

          <div class="upload-dialog__rows">
            <div v-for="tpl in templates" :key="tpl.key" class="upload-dialog__row">
              <div class="upload-dialog__row-main">
                <span class="upload-dialog__row-icon" :style="{ color: tpl.color, background: `${tpl.color}14` }">
                  <v-icon :icon="tpl.icon" size="16" />
                </span>

                <span class="upload-dialog__row-name">{{ tpl.name }}</span>

                <v-file-input
                  v-model="selectedFiles[tpl.key]"
                  accept=".xls,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  :aria-label="L('upload.dialogFileLabel')"
                  class="upload-dialog__row-input"
                  density="compact"
                  hide-details
                  hide-input
                  show-size
                />
              </div>

              <div
                v-if="selectedFileName(tpl.key)"
                class="upload-dialog__row-file"
                :title="selectedFileName(tpl.key)"
              >
                <v-icon icon="mdi-file-excel-outline" size="14" />
                <span>{{ selectedFileName(tpl.key) }}</span>

                <button
                  :aria-label="L('upload.dialogRemove')"
                  class="upload-dialog__row-remove"
                  :title="L('upload.dialogRemove')"
                  type="button"
                  @click.stop="clearFile(tpl.key)"
                >
                  <v-icon icon="mdi-close" size="14" />
                </button>
              </div>
            </div>
          </div>

          <div class="upload-dialog__status" :class="{ 'is-ready': isReady }">
            <v-icon :icon="isReady ? 'mdi-check-circle' : 'mdi-information-outline'" size="16" />
            {{
              L(isReady ? 'upload.dialogMatched' : 'upload.dialogPartial', {
                count: selectedFileCount,
              })
            }}
          </div>
        </v-card-text>

        <v-card-actions class="upload-dialog__actions">
          <v-spacer />

          <v-btn :text="t('$vuetify.custom.dialog.btn.cancel')" variant="text" @click="uploadDialog = false" />

          <v-btn
            color="primary"
            :disabled="!isReady"
            :text="L('upload.dialogStart')"
            variant="tonal"
            @click="handleUpload"
          />
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
  import { computed, reactive, ref } from 'vue'
  import FDataTableHeaders from '@/components/FDataTableHeaders.vue'
  import FWeekPicker from '@/components/FWeekPicker.vue'
  import { useEastrongLocale } from '@/composables/useEastrongLocale'
  import { compareAmounts, useEastrongTable } from '@/composables/useEastrongTable'
  import {
    PAGES_TEXT,
    UPLOAD_HISTORY,
    UPLOAD_TEMPLATES,
  } from '@/constants/eastrongPagesMock'
  import { getIsoWeekKey, listIsoWeekWindow } from '@/utils/isoWeek'

  defineOptions({ name: 'UploadCenter' })

  definePage({
    name: 'uploadCenter',
    icon: 'mdi-cloud-upload-outline',
    menu: false,
    order: 3,
    meta: { keepAlive: false, requiresAuth: true, isLayout: true },
  })

  const { L, t } = useEastrongLocale()

  const text = PAGES_TEXT.upload
  const templates = UPLOAD_TEMPLATES
  const history = UPLOAD_HISTORY

  /* ============================ 统一上传弹框（4 个模板分别上传） ============================ */
  const uploadDialog = ref(false)
  /** 按模板 key 存储各自选择的文件 */
  const selectedFiles = reactive({})
  /** 周选择器为单选，模型值固定为 0 或 1 个 ISO 周 key */
  const selectedWeeks = ref([])

  /** 周选项范围：本周 + 前 6 周 */
  const weekWindow = { back: 6, forward: 0 }

  const currentWeek = ref(getIsoWeekKey(new Date()).replace('-', ' '))

  const resetUploadDialog = () => {
    if (uploadDialog.value) return
    for (const tpl of templates) selectedFiles[tpl.key] = null
    selectedWeeks.value = []
  }

  const openUploadDialog = () => {
    resetUploadDialog()
    const [lastWeek, thisWeek] = listIsoWeekWindow(new Date(), 1, 0)
    currentWeek.value = thisWeek.replace('-', ' ')
    selectedWeeks.value = [lastWeek]
    uploadDialog.value = true
  }

  /** 兼容单文件 File 与数组两种模型值，返回用于展示的原始文件名 */
  const selectedFileName = key => {
    const value = selectedFiles[key]
    const file = Array.isArray(value) ? value[0] : value
    return file?.name || ''
  }

  const fileNames = computed(() => templates.map(tpl => selectedFileName(tpl.key)).filter(Boolean))
  const selectedFileCount = computed(() => fileNames.value.length)
  const isReady = computed(() =>
    selectedWeeks.value.length === 1 && selectedFileCount.value > 0 &&
    fileNames.value.every(name => /\.xlsx?$/i.test(name)),
  )

  /** 移除已选择的单个文件，允许重新选择同一文件 */
  const clearFile = key => {
    selectedFiles[key] = null
  }

  const handleUpload = () => {
    if (!isReady.value) return
    // mock：接入接口后在此分别上传 4 个文件并按周归档
    uploadDialog.value = false
  }

  /* ============================ Upload History 表格 ============================ */
  const columns = [
    { field: 'week', label: 'upload.th.week' },
    { field: 'date', label: 'upload.th.date' },
    { field: 'main', label: 'upload.th.main' },
    { field: 'statement', label: 'upload.th.statement' },
    { field: 'outstanding', label: 'upload.th.outstanding' },
    { field: 'net', label: 'upload.th.net' },
    { field: 'rows', label: 'upload.th.rows' },
    { field: 'operator', label: 'upload.th.operator' },
  ]

  const STATUS_FIELDS = new Set(['main', 'statement', 'outstanding', 'net'])

  const tableHeaders = computed(() =>
    columns.map(col => ({
      key: col.field,
      title: L(col.label),
      sortable: true,
      align: col.field === 'rows' ? 'end' : 'start',
      sort: col.field === 'rows' ? compareAmounts : undefined,
      filterLabel: STATUS_FIELDS.has(col.field) ? L : undefined,
    })),
  )

  const pageSize = 3
  const {
    appliedChips, clearAllFilters, columnFilters, displayRows, getAvailableItems,
    removeChip, setColumnFilter, currentPage, totalPages, showingFrom, showingTo, visiblePages,
  } = useEastrongTable(history, tableHeaders, pageSize, () => L('tableFilter.blank'))
</script>

<style scoped lang="scss">
  .upload-head-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .upload-week-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background: #fff;
    color: #334155;
    font-size: 0.78rem;
  }

  .upload-main-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border: 1px solid #2563eb;
    border-radius: 8px;
    background: #2563eb;
    color: #fff;
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;

    &:hover { background: #1d4ed8; }
  }

  .upload-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }

  .upload-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 16px;

    &__icon {
      width: 34px;
      height: 34px;
      flex: 0 0 auto;
      display: grid;
      place-items: center;
      border-radius: 8px;
    }

    &__name {
      flex: 1 1 auto;
      min-width: 0;
      color: #0f172a;
      font-size: 0.82rem;
      font-weight: 600;
      line-height: 1.3;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    :deep(.edash-chip) { flex: 0 0 auto; }
  }

  .upload-applied-bar {
    margin-top: 12px;
    padding: 6px 10px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    border-bottom: 1px solid #e2e8f0;

    &__clear {
      padding: 2px 8px;
      border: 0;
      border-radius: 4px;
      background: transparent;
      color: #2563eb;
      font-size: 0.72rem;
      font-weight: 600;
      cursor: pointer;
    }

    &__label { color: #94a3b8; font-size: 0.72rem; margin-left: 2px; }
  }

  .upload-applied-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 6px 3px 8px;
    border: 1px solid #bfdbfe;
    border-radius: 4px;
    background: #eff6ff;
    color: #1d4ed8;
    font-size: 0.72rem;

    .v-icon { cursor: pointer; }
  }

  .upload-table-wrap { margin-top: 8px; overflow-x: auto; }

  /* 分页（与首页一致） */
  .upload-pagination {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    color: #64748b;
    font-size: 0.72rem;

    &__pages {
      display: flex;
      align-items: center;
      gap: 4px;

      button {
        min-width: 28px;
        height: 28px;
        padding: 0 6px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        background: #fff;
        color: #475569;
        font-size: 0.72rem;
        cursor: pointer;

        &:hover:not(:disabled) { border-color: #2563eb; color: #2563eb; }
        &:disabled { opacity: 0.45; cursor: not-allowed; }
        &.is-active { border-color: #2563eb; background: #2563eb; color: #fff; }
      }
    }

    &__ellipsis { padding: 0 4px; color: #94a3b8; }
  }

  .upload-dialog {
    &__title {
      display: flex;
      align-items: center;
      color: #0f172a;
      font-size: 1rem;
      font-weight: 700;
      padding-bottom: 8px;
    }

    &__body { padding-top: 8px; }

    &__hint { color: #64748b; font-size: 0.8rem; line-height: 1.6; margin-bottom: 16px; }

    &__week {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
    }

    &__week-label {
      flex: 0 0 auto;
      color: #334155;
      font-size: 0.78rem;
      font-weight: 600;
    }

    &__week-picker {
      flex: 1 1 auto;
      min-width: 0;

      /* 与首页/其他页面的 select 保持一致 */
      :deep(.v-field__input),
      :deep(input) {
        font-size: 14px;
      }
    }

    &__rows {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    &__row {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    &__row-main {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 30px;
    }

    &__row-icon {
      width: 30px;
      height: 30px;
      flex: 0 0 auto;
      display: grid;
      place-items: center;
      border-radius: 8px;
    }

    &__row-name {
      flex: 0 0 150px;
      display: flex;
      align-items: center;
      color: #334155;
      font-size: 0.78rem;
      font-weight: 600;
      line-height: 1.3;
    }

    &__row-input {
      flex: 1 1 auto;
      min-width: 0;
      height: 30px;

      :deep(.v-input__prepend) {
        margin-right: 0 !important;
        margin-left: auto !important;
      }
    }

    &__row-file {
      display: flex;
      align-items: center;
      gap: 4px;
      padding-left: 40px;
      color: #2563eb;
      font-size: 0.7rem;
      line-height: 1.4;

      span {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    &__row-remove {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      border: 0;
      background: transparent;
      color: #94a3b8;
      cursor: pointer;

      &:hover { color: #2563eb; }
    }

    &__status {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 14px;
      color: #94a3b8;
      font-size: 0.75rem;

      &.is-ready { color: #2563eb; }
    }

    &__actions { padding: 8px 16px 16px; }
  }

  @media (max-width: 1100px) {
    .upload-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
</style>
