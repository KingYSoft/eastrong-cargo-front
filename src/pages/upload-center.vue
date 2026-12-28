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
          {{ L('upload.uploadExcel') }}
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

    <ArImportHistory ref="history" />

    <!-- 统一上传弹框：4 个模板分别上传 -->
    <v-dialog v-model="uploadDialog" max-width="560" :persistent="uploading" @after-leave="resetUploadDialog">
      <v-card class="upload-dialog">
        <v-card-title class="upload-dialog__title">
          <v-icon class="mr-2" icon="mdi-cloud-upload-outline" size="22" />
          {{ L('upload.dialogTitle') }}
        </v-card-title>

        <v-card-text class="upload-dialog__body">
          <p class="upload-dialog__hint">{{ L(previewMode ? 'upload.previewHint' : 'upload.dialogHint') }}</p>

          <div class="upload-dialog__week">
            <span class="upload-dialog__week-label">{{ L('upload.week') }}</span>

            <FWeekPicker
              v-model:weeks="selectedWeeks"
              class="upload-dialog__week-picker"
              :disabled="uploading"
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
                  :aria-label="`${L('upload.dialogFileLabel')}: ${tpl.name}`"
                  class="upload-dialog__row-input"
                  density="compact"
                  :disabled="uploading"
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
                  :disabled="uploading"
                  :title="L('upload.dialogRemove')"
                  type="button"
                  @click.stop="clearFile(tpl.key)"
                >
                  <v-icon icon="mdi-close" size="14" />
                </button>
              </div>
            </div>
          </div>

          <div v-if="!fileError" class="upload-dialog__status" :class="{ 'is-ready': isReady }">
            <v-icon :icon="isReady ? 'mdi-check-circle' : 'mdi-information-outline'" size="16" />
            {{ L(isReady ? 'upload.dialogMatched' : 'upload.dialogPartial', { count: files.length }) }}
          </div>
        </v-card-text>

        <v-card-actions class="upload-dialog__actions">
          <v-spacer />

          <v-btn
            :disabled="uploading"
            :text="t('$vuetify.custom.dialog.btn.cancel')"
            variant="text"
            @click="uploadDialog = false"
          />

          <v-btn
            color="primary"
            :disabled="!isReady || uploading"
            :loading="uploading"
            :text="L(previewMode ? 'upload.previewStart' : 'upload.dialogStart')"
            variant="tonal"
            @click="handleUpload"
          />
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
  import { computed, reactive, ref, watch } from 'vue'
  import { uploadArReports } from '@/api/ar-report'
  import ArImportHistory from '@/components/ArImportHistory.vue'
  import FWeekPicker from '@/components/FWeekPicker.vue'
  import { mapArUploadResult, validateArFiles } from '@/composables/mapArReport'
  import { useEastrongLocale } from '@/composables/useEastrongLocale'
  import { useReportToast } from '@/composables/useReportToast'
  import { PAGES_TEXT, UPLOAD_TEMPLATES } from '@/constants/eastrongPagesMock'
  import { previewMode } from '@/mock/eastrongPreview'
  import { getIsoWeekKey, listIsoWeekWindow, parseIsoWeekKey } from '@/utils/isoWeek'

  defineOptions({ name: 'UploadCenter' })

  definePage({
    name: 'uploadCenter',
    icon: 'mdi-cloud-upload-outline',
    menu: false,
    order: 3,
    meta: { keepAlive: false, requiresAuth: true, isLayout: true },
  })

  const { L, t } = useEastrongLocale()
  const toast = useReportToast()

  const text = PAGES_TEXT.upload
  const templates = UPLOAD_TEMPLATES
  const history = ref(null)
  const uploading = ref(false)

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
    if (uploading.value) return
    resetUploadDialog()
    const [lastWeek, thisWeek] = listIsoWeekWindow(new Date(), 1, 0)
    currentWeek.value = thisWeek.replace('-', ' ')
    selectedWeeks.value = [lastWeek]
    uploadDialog.value = true
  }

  /** 每个模板只取一个文件，显示和提交使用同一份选择。 */
  const selectedFile = key => {
    const value = selectedFiles[key]
    return Array.isArray(value) ? value[0] : value
  }
  const selectedFileName = key => selectedFile(key)?.name || ''
  const files = computed(() => templates.map(tpl => selectedFile(tpl.key)).filter(Boolean))
  const fileError = computed(() => validateArFiles(files.value))
  const importWeek = computed(() =>
    selectedWeeks.value.length === 1 ? parseIsoWeekKey(selectedWeeks.value[0]) : null,
  )
  const isReady = computed(() => Boolean(importWeek.value && files.value.length > 0 && !fileError.value))
  watch(files, () => {
    if (fileError.value) toast.error(L(fileError.value))
  })

  /** 移除已选择的单个文件，允许重新选择同一文件 */
  const clearFile = key => {
    selectedFiles[key] = null
  }

  const handleUpload = async () => {
    if (uploading.value || !isReady.value) return
    if (previewMode) {
      uploadDialog.value = false
      return
    }
    uploading.value = true
    const selected = files.value
    try {
      const response = await uploadArReports(selected, importWeek.value)
      const result = mapArUploadResult(response, selected.length)
      if (!result.success) {
        const details = result.errors.map(item => {
          const reason = item.reason || L(item.duplicate ? 'upload.duplicate' : 'upload.unrecognized')
          return item.name ? `${item.name}: ${reason}` : reason
        })
        const message = [result.message, ...details].filter(Boolean).join(' · ')
        toast.error(message || L(result.duplicate ? 'upload.duplicate' : 'upload.uploadFailed'), response)
        if (result.batch) history.value?.refresh()
        return
      }
      uploadDialog.value = false
      toast.success(L('upload.completed'))
      history.value?.afterUpload()
    } catch (error) {
      toast.error(error.response?.data?.msg || L('upload.uploadFailed'), error)
    } finally {
      uploading.value = false
    }
  }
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
