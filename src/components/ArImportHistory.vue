<template>
  <article class="edash-card">
    <div class="edash-panel__header">
      <div class="edash-panel__title">{{ L('upload.historyTitle') }}</div>

      <v-btn
        :aria-label="t('$vuetify.custom.dialog.btn.reload')"
        icon="mdi-refresh"
        :loading="loading"
        size="small"
        variant="text"
        @click="refresh"
      />
    </div>

    <v-data-table-server
      v-model:page="page"
      v-model:sort-by="sortBy"
      class="table-filter edash-report-table upload-vtable mt-3"
      density="compact"
      fixed-header
      :headers="headers"
      :hide-default-footer="historyError"
      item-value="key"
      :items="rows"
      :items-length="total"
      :items-per-page="pageSize"
      :loading="loading"
      :no-data-text="historyError ? '' : L('tableFilter.noData')"
    >
      <template #item.week="{ item }">
        <span :title="item.import_batch_no">{{ item.week }}</span>

        <span v-if="item.import_status" class="edash-chip ml-1" :class="`edash-chip--${statusColor(item)}`">
          {{ statusText(item.import_status) }}
        </span>

        <v-btn
          v-if="item.error_message"
          :aria-label="L('upload.th.error')"
          color="error"
          icon="mdi-information-outline"
          size="x-small"
          variant="text"
          @click="toast.error(item.error_message)"
        />
      </template>
    </v-data-table-server>
  </article>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'
  import { queryArImportLog } from '@/api/ar-report'
  import { mapArImportLog } from '@/composables/mapArReport'
  import { useEastrongLocale } from '@/composables/useEastrongLocale'
  import { REPORT_PAGE_SIZE as pageSize } from '@/composables/useEastrongTable'
  import { useReportToast } from '@/composables/useReportToast'
  import { UPLOAD_HISTORY } from '@/constants/eastrongPagesMock'
  import { previewMode } from '@/mock/eastrongPreview'

  const { L, t } = useEastrongLocale()
  const toast = useReportToast()
  const columns = [
    ['week', 'week'],
    ['upload_date', 'date'],
    ['main_details_rows', 'main'],
    ['statement_rows', 'statement'],
    ['outstanding_ar_rows', 'outstanding'],
    ['net_ar_ap_rows', 'net'],
    ['detail_rows', 'rows'],
    ['operator_name', 'operator'],
  ]
  const headers = computed(() => columns.map(([key, label]) => ({
    key,
    title: L(`upload.th.${label}`),
    align: key.endsWith('_rows') ? 'end' : 'start',
    sortable: true,
    nowrap: true,
  })))
  const statusText = status => {
    if (/^success$/i.test(status)) return L('upload.success')
    if (/^(failed|failure)$/i.test(status)) return L('upload.failed')
    return status || '—'
  }
  const statusColor = item => {
    if (item.error_message || /^(failed|failure)$/i.test(item.import_status)) return 'bad'
    return /^success$/i.test(item.import_status) ? 'ok' : 'neutral'
  }

  const page = ref(1)
  const sortBy = ref([])
  const rows = ref([])
  const total = ref(0)
  const loading = ref(false)
  const historyError = ref(false)
  const revision = ref(0)

  function refresh() {
    revision.value++
  }
  function afterUpload() {
    sortBy.value = []
    page.value = 1
    refresh()
  }
  defineExpose({ afterUpload, refresh })

  const query = computed(() => {
    const { key = 'upload_date', order = 'desc' } = sortBy.value[0] ?? {}
    return {
      Sorting: key === 'week' ? `import_year ${order}, import_week ${order}` : `${key} ${order}`,
      SkipCount: (page.value - 1) * pageSize,
      MaxResultCount: pageSize,
    }
  })

  function previewPage() {
    const { key = 'upload_date', order = 'desc' } = sortBy.value[0] ?? {}
    const items = UPLOAD_HISTORY.map(mapArImportLog)
    items.sort((a, b) => String(a[key]).localeCompare(String(b[key]), undefined, { numeric: true }) *
      (order === 'desc' ? -1 : 1))
    const start = (page.value - 1) * pageSize
    return { items: items.slice(start, start + pageSize), totalCount: items.length }
  }

  watch([query, revision], async ([params], previous, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    historyError.value = false
    rows.value = []
    try {
      const response = previewMode
        ? { success: true, data: previewPage() }
        : await queryArImportLog(params, controller.signal)
      if (controller.signal.aborted) return
      const { items, totalCount } = response?.data ?? {}
      if (!response?.success || response.errCode === -1 || !Array.isArray(items) ||
        !Number.isInteger(totalCount) || totalCount < 0) {
        historyError.value = true
        toast.error(response?.msg || L('upload.historyFailed'), response)
        return
      }
      total.value = totalCount
      rows.value = previewMode ? items : items.map(mapArImportLog)
      if (page.value > 1 && params.SkipCount >= totalCount) {
        page.value = Math.max(1, Math.ceil(totalCount / pageSize))
      }
    } catch (error) {
      if (controller.signal.aborted) return
      historyError.value = true
      toast.error(error.response?.data?.msg || L('upload.historyFailed'), error)
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  }, { immediate: true })
</script>
