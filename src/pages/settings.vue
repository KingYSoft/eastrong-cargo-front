<template>
  <div class="edash">
    <!-- TODO：原页面内容暂不显示，代码保留在下方 v-if=false 块中，接入接口后恢复 -->
    <div class="todo-placeholder">
      <v-icon class="todo-placeholder__icon" icon="mdi-construction" size="44" />
      <h1 class="todo-placeholder__title">{{ L("common.todoTitle") }}</h1>
      <p class="todo-placeholder__desc">{{ L("common.todoDesc") }}</p>
    </div>

    <template v-if="false">
      <div class="edash">
        <!-- 页面标题 -->
        <div class="edash-page-head">
          <div>
            <h1 class="edash-title">{{ L(text.title) }}</h1>
            <p class="edash-subtitle">{{ L(text.subtitle) }}</p>
          </div>

          <span class="edash-chip edash-chip--neutral">{{ L("settings.readOnly") }}</span>
        </div>

        <!-- 信用参数 -->
        <article class="edash-card">
          <div class="edash-panel__header">
            <div class="edash-panel__title">{{ L("settings.creditTitle") }}</div>
            <span class="edash-panel__select">{{ L("settings.creditSource") }}</span>
          </div>

          <table class="edash-table settings-table">
            <thead>
              <tr>
                <th>{{ L("settings.creditTh.field") }}</th>
                <th>{{ L("settings.creditTh.param") }}</th>
                <th>{{ L("settings.creditTh.value") }}</th>
                <th>{{ L("settings.creditTh.type") }}</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="item in credit" :key="item.field">
                <td class="settings-field">{{ item.field }}</td>
                <td>{{ L(item.label) }}</td>
                <td class="settings-value">{{ item.value }}</td>
                <td><span class="edash-chip edash-chip--neutral">{{ L(item.type) }}</span></td>
              </tr>
            </tbody>
          </table>
        </article>

        <!-- 报表参数 + 汇率设置 -->
        <section class="settings-row">
          <article class="edash-card edash-panel">
            <div class="edash-panel__title">{{ L("settings.reportTitle") }}</div>

            <div class="settings-form">
              <label v-for="item in report" :key="item.label" class="settings-form__row">
                <span>{{ L(item.label) }}</span>

                <select v-model="item.value" disabled>
                  <option v-for="opt in item.options" :key="opt" :value="opt">{{ L(opt) }}</option>
                </select>
              </label>
            </div>
          </article>

          <article class="edash-card edash-panel">
            <div class="edash-panel__title">{{ L("settings.exchangeTitle") }}</div>

            <table class="edash-table">
              <thead>
                <tr>
                  <th>{{ L("settings.exchangeTh.currency") }}</th>
                  <th>{{ L("settings.exchangeTh.name") }}</th>
                  <th class="text-right">{{ L("settings.exchangeTh.rate") }}</th>
                  <th>{{ L("settings.exchangeTh.date") }}</th>
                </tr>
              </thead>

              <tbody>
                <tr v-for="item in exchange" :key="item.currency">
                  <td>{{ item.currency }}</td>
                  <td>{{ L(item.label) }}</td>
                  <td class="text-right">{{ item.rate }}</td>
                  <td>{{ item.date }}</td>
                </tr>
              </tbody>
            </table>
          </article>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup>
  import { useEastrongLocale } from '@/composables/useEastrongLocale'
  import {
    PAGES_TEXT,
    SETTINGS_CREDIT,
    SETTINGS_EXCHANGE,
    SETTINGS_REPORT,
  } from '@/constants/eastrongPagesMock'

  defineOptions({ name: 'Settings' })

  definePage({
    name: 'settings',
    icon: 'mdi-cog-outline',
    menu: false,
    order: 4,
    meta: { keepAlive: false, requiresAuth: true, isLayout: true },
  })

  const { L } = useEastrongLocale()

  const text = PAGES_TEXT.settings
  const credit = SETTINGS_CREDIT
  const report = SETTINGS_REPORT
  const exchange = SETTINGS_EXCHANGE
</script>

<style scoped lang="scss">
  .todo-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 360px;
    gap: 10px;
    text-align: center;

    &__icon { color: #93a4bd; }
    &__title { color: #0f172a; font-size: 1.4rem; font-weight: 700; }
    &__desc { color: #94a3b8; font-size: 0.85rem; }
  }

  .settings-table {
    .settings-field { color: #94a3b8; font-family: monospace; font-size: 0.72rem; }
    .settings-value { color: #0f172a; font-weight: 600; }
  }

  .settings-row {
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    gap: 16px;
  }

  .settings-form {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-top: 20px;

    &__row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;

      span { color: #475569; font-size: 0.78rem; }

      select {
        min-width: 160px;
        padding: 7px 10px;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        background: #f8fafc;
        color: #64748b;
        font-size: 0.75rem;
      }
    }
  }

  @media (max-width: 1100px) {
    .settings-row { grid-template-columns: 1fr; }
  }
</style>
