<template>
  <v-app class="login-app">
    <div class="login-page">
      <!-- 全宽顶部导航栏 -->
      <header class="login-navbar">
        <div class="login-navbar__brand">
          <img alt="Eastrong" class="login-navbar__logo" :src="logoSrc">
        </div>

        <div class="login-navbar__actions">
          <div class="login-navbar__lang">
            <v-icon color="#cbd5e1" icon="mdi-earth" size="17" />

            <v-select
              class="login-navbar__lang-select"
              density="compact"
              hide-details
              item-title="title"
              item-value="value"
              :items="langItems"
              menu-icon="mdi-chevron-down"
              :model-value="current"
              variant="plain"
              @update:model-value="changeAppLanguage"
            />
          </div>

          <span class="login-navbar__divider" />

          <span class="login-navbar__portal">{{ l('internalPortal') }}</span>
        </div>
      </header>

      <!-- 主体：左侧介绍 + 右侧登录 -->
      <main class="login-body">
        <section class="login-hero">
          <div class="login-hero__content">
            <h1 class="login-hero__title">{{ l('heroTitle') }}</h1>
            <span class="login-hero__underline" />
            <p class="login-hero__desc">{{ l('heroDesc') }}</p>

            <div class="login-hero__features">
              <div v-for="item in features" :key="item.title" class="login-feature">
                <div class="login-feature__icon">
                  <v-icon :icon="item.icon" size="28" />
                </div>

                <div class="login-feature__text">
                  <div class="login-feature__title">{{ item.title }}</div>
                  <p class="login-feature__desc">{{ item.desc }}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="login-panel">
          <div class="login-auth">
            <div class="login-auth__avatar">
              <v-icon icon="mdi-account" size="38" />
            </div>

            <div class="login-auth__welcome">
              <h2>{{ l('signInTitle') }}</h2>
              <p>{{ l('signInSubtitle') }}</p>
            </div>

            <v-form ref="refLoginForm" class="login-form" @submit.prevent="loginHandle">
              <label class="login-form__label">{{ l('label.email') }}</label>

              <v-text-field
                v-model="email"
                class="login-form__field"
                clearable
                density="comfortable"
                hide-details="auto"
                :placeholder="l('placeholder.email')"
                prepend-inner-icon="mdi-account-outline"
                :rules="emailRules"
                variant="outlined"
              />

              <label class="login-form__label login-form__label--password">
                {{ l('label.password') }}
              </label>

              <v-text-field
                v-model="pwd"
                :append-inner-icon="pwdVis ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                class="login-form__field"
                density="comfortable"
                hide-details="auto"
                :placeholder="l('placeholder.password')"
                prepend-inner-icon="mdi-lock-outline"
                :rules="pwdRules"
                :type="pwdVis ? 'text' : 'password'"
                variant="outlined"
                @click:append-inner="pwdVis = !pwdVis"
              />

              <v-btn
                block
                class="login-form__submit"
                :loading="loading"
                size="large"
                type="submit"
                variant="flat"
              >
                {{ l('submitBtn') }}
                <v-icon end icon="mdi-arrow-right" size="18" />
              </v-btn>
            </v-form>

            <div class="login-auth__secure">
              <v-icon color="#0f2c59" icon="mdi-shield-check-outline" size="17" />
              <span>{{ l('secureLogin') }}</span>
            </div>
          </div>
        </section>
      </main>

      <!-- 全宽底部栏 -->
      <footer class="login-footer">
        <span class="login-footer__copyright">{{ l('copyright') }}</span>

        <div class="login-footer__links">
          <a href="/privacy" rel="noopener noreferrer" target="_blank">{{ l('p2') }}</a>
          <span class="login-footer__sep" />
          <a href="#" @click.prevent>{{ l('terms') }}</a>
          <span class="login-footer__sep" />
          <button type="button" @click="supportOpen = true">{{ l('help') }}</button>
          <v-icon class="login-footer__help" icon="mdi-help-circle-outline" size="16" @click="supportOpen = true" />
        </div>
      </footer>
    </div>

    <v-dialog v-model="supportOpen" max-width="440">
      <v-card class="login-support" rounded="xl">
        <div class="login-support__header">
          <div class="login-support__title">
            <v-icon color="#0f2c59" icon="mdi-headset" size="18" />
            <span>{{ l('supportTitle') }}</span>
          </div>

          <v-btn icon="mdi-close" size="small" variant="text" @click="supportOpen = false" />
        </div>

        <v-card-text>
          <p class="login-support__intro">{{ l('supportIntro') }}</p>

          <div class="login-support__box">
            <div class="login-support__row">
              <span>{{ l('supportHotline') }}</span>
              <strong>{{ l('supportHotlineValue') }}</strong>
            </div>

            <div class="login-support__row">
              <span>{{ l('supportDesk') }}</span>
              <strong class="login-support__accent">{{ l('supportDeskValue') }}</strong>
            </div>

            <div class="login-support__row">
              <span>{{ l('supportHours') }}</span>
              <strong>{{ l('supportHoursValue') }}</strong>
            </div>
          </div>
        </v-card-text>

        <v-card-actions class="px-6 pb-5">
          <v-btn block class="login-form__submit" variant="flat" @click="supportOpen = false">
            {{ l('close') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <MessageSnack />
    <PrivacyPolicyDialog v-model:open-value="privacyPolicyValue" />
  </v-app>
</template>

<script setup>
  import { computed, inject, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useLocale } from 'vuetify'
  import { login } from '@/api/login'
  import logoSrc from '@/assets/images/login/logo.png'
  import { useAppStore } from '@/stores/app'
  import { clearAuthSession, setAuthSession } from '@/utils/authSession'
  import { resolveLoginRedirect } from '@/utils/loginRedirect'

  definePage({
    name: 'login',
    icon: 'mdi-login',
    menu: false,
    order: 1,
    meta: {
      requiresAuth: false,
      isLayout: false,
    },
  })

  const router = useRouter()
  const route = useRoute()
  const appStore = useAppStore()
  const { t, current } = useLocale()
  const appInit = inject('appInit')
  const changeAppLanguage = inject('changeAppLanguage')

  const l = key => t(`$vuetify.custom.loginPage.${key}`)

  /** 英文项显示完整名 English (US)；其余语言去掉括号里的英文说明，避免混用 */
  const shortLangName = key => String(l(key)).split(' (', 1)[0]
  const langItems = computed(() => [
    { title: l('langEn'), value: 'en' },
    { title: shortLangName('langZhHant'), value: 'zhHant' },
    { title: shortLangName('langZhHans'), value: 'zhHans' },
    { title: shortLangName('langVi'), value: 'vi' },
  ])

  const features = computed(() => [
    {
      icon: 'mdi-chart-line',
      title: l('feature1Title'),
      desc: l('feature1Desc'),
    },
    {
      icon: 'mdi-shield-check-outline',
      title: l('feature2Title'),
      desc: l('feature2Desc'),
    },
    {
      icon: 'mdi-chart-pie',
      title: l('feature3Title'),
      desc: l('feature3Desc'),
    },
  ])

  const loading = ref(false)
  const email = ref('')
  if (localStorage.getItem('email')) {
    email.value = localStorage.getItem('email')
  }
  const emailRules = ref([
    value => {
      if (value) {
        return true
      }
      return t('$vuetify.custom.loginPage.err.email')
    },
  ])
  const pwd = ref('')
  const pwdRules = ref([
    value => {
      if (value) {
        return true
      }
      return t('$vuetify.custom.loginPage.err.password')
    },
  ])
  const pwdVis = ref(false)
  const refLoginForm = ref(null)
  const supportOpen = ref(false)

  const loginHandle = async () => {
    if (refLoginForm.value) {
      const { valid } = await refLoginForm.value.validate()
      if (valid) {
        await loginRealHandle()
      }
    }
  }

  const loginRealHandle = async () => {
    loading.value = true
    try {
      clearAuthSession()
      const { data } = await login({
        email: email.value,
        password: pwd.value,
      })
      if (data && data.access_token) {
        setAuthSession(data)
        localStorage.setItem('email', email.value)

        localStorage.removeItem('remind-last-timer')
        await appInit()
        if (appStore.hasUserSession) {
          appStore.skipNextAppConfigFetch()
        }
        const redirect = resolveLoginRedirect(route.query.redirect)
        if (redirect) {
          router.replace(redirect)
        } else if (appStore.firstMenuPath) {
          router.replace({ path: appStore.firstMenuPath })
        } else {
          router.replace({ name: '401' })
        }
      }
    } catch (error) {
      console.error('Login failed:', error)
    } finally {
      loading.value = false
    }
  }

  const privacyPolicyValue = ref(false)
  if (localStorage.getItem('privacy_policy_accepted') !== '1') {
    privacyPolicyValue.value = true
  }
</script>

<style scoped lang="scss">
  $navy: #0f2c59;
  $navy-dark: #0b2246;
  $ink: #0f172a;

  .login-app {
    background: #fff;
  }

  .login-page {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
    width: 100%;
  }

  /* ===== 顶部导航栏 ===== */
  .login-navbar {
    flex: 0 0 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 56px;
    padding: 0 40px;
    background: $navy;
    color: #fff;
  }

  .login-navbar__logo {
    height: 44px;
    width: auto;
    max-width: none;
    display: block;
    object-fit: contain;
  }

  .login-navbar__actions {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .login-navbar__lang {
    display: flex;
    align-items: center;
    gap: 6px;
    color: #e2e8f0;
  }

  .login-navbar__lang-select {
    width: 136px;
    flex: none;
    color: #fff;
  }

  .login-navbar__lang-select :deep(.v-field) {
    color: #fff;
  }

  .login-navbar__lang-select :deep(.v-field__input),
  .login-navbar__lang-select :deep(.v-select__selection-text) {
    color: #fff;
    font-size: 13px;
    font-weight: 600;
  }

  .login-navbar__lang-select :deep(.v-field__append-inner .v-icon) {
    color: #cbd5e1;
  }

  .login-navbar__divider {
    width: 1px;
    height: 20px;
    background: rgb(255 255 255 / 0.28);
  }

  .login-navbar__portal {
    padding: 7px 18px;
    border: 1px solid rgb(255 255 255 / 0.28);
    border-radius: 8px;
    background: rgb(255 255 255 / 0.06);
    color: #fff;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
  }

  /* ===== 主体 ===== */
  .login-body {
    flex: 1;
    display: flex;
    min-height: 0;
  }

  .login-hero {
    position: relative;
    flex: 0 0 53%;
    display: flex;
    align-items: center;
    padding: 48px 56px;
    background:
      radial-gradient(circle at 80% 25%, rgba(255, 255, 255, 0.85) 0%, rgba(226, 234, 242, 0.4) 45%, rgba(212, 224, 236, 0.65) 100%),
      linear-gradient(135deg, #f1f5f9 0%, #e4ebf2 55%, #d6e1ec 100%);
    overflow: hidden;
  }

  /* 设计稿的建筑网格纹理 */
  .login-hero::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(10, 37, 64, 0.03) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(10, 37, 64, 0.03) 1px, transparent 1px);
    background-repeat: repeat;
    background-size: 48px 48px;
    pointer-events: none;
  }

  .login-hero__content {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 560px;
  }

  .login-hero__title {
    margin: 0;
    color: $navy;
    font-size: 42px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.03em;
  }

  .login-hero__underline {
    display: block;
    width: 42px;
    height: 4px;
    margin: 18px 0 20px;
    border-radius: 4px;
    background: #2563eb;
  }

  .login-hero__desc {
    margin: 0 0 32px;
    color: #475569;
    font-size: 15px;
    line-height: 1.65;
  }

  .login-hero__features {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .login-feature {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    width: 100%;
    max-width: 420px;
    padding: 14px 16px;
    border-radius: 12px;
    background: #fff;
    border: 1px solid #e8edf4;
    box-shadow: 0 6px 18px rgb(15 44 89 / 0.06);
  }

  .login-feature__icon {
    flex: 0 0 56px;
    width: 56px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: #e8f0fe;
    color: $navy;
  }

  .login-feature__text {
    min-width: 0;
  }

  .login-feature__title {
    color: $navy;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.4;
  }

  .login-feature__desc {
    margin: 3px 0 0;
    color: #64748b;
    font-size: 12px;
    line-height: 1.5;
  }

  /* ===== 右侧登录面板 ===== */
  .login-panel {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px 48px;
    background: #fff;
  }

  .login-auth {
    width: 100%;
    max-width: 340px;
  }

  .login-auth__avatar {
    width: 68px;
    height: 68px;
    margin: 0 auto 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: $navy;
    color: #fff;
  }

  .login-auth__welcome {
    text-align: center;
    margin-bottom: 30px;
  }

  .login-auth__welcome h2 {
    margin: 0 0 8px;
    color: $navy;
    font-size: 27px;
    font-weight: 800;
    letter-spacing: -0.02em;
  }

  .login-auth__welcome p {
    margin: 0;
    color: #64748b;
    font-size: 13px;
    line-height: 1.5;
  }

  .login-form__label {
    display: block;
    margin-bottom: 8px;
    color: $ink;
    font-size: 13px;
    font-weight: 700;
  }

  .login-form__label--password {
    margin-top: 22px;
  }

  .login-form__field :deep(.v-field) {
    --v-field-border-opacity: 1;
    background: #fff;
    border-radius: 8px;
    font-size: 13px;
  }

  .login-form__field :deep(.v-field__outline) {
    color: #cbd5e1;
  }

  .login-form__field :deep(.v-field--focused .v-field__outline) {
    color: $navy;
  }

  .login-form__field :deep(.v-field__prepend-inner .v-icon) {
    color: #94a3b8;
  }

  .login-form__field :deep(input)::placeholder {
    color: #a3afbf;
  }

  .login-form__submit {
    margin-top: 28px;
    height: 46px !important;
    background: $navy !important;
    color: #fff !important;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0;
    text-transform: none;
    border-radius: 8px;
    box-shadow: 0 8px 18px rgb(15 44 89 / 0.18);
  }

  .login-form__submit:hover {
    background: $navy-dark !important;
  }

  .login-auth__secure {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    margin-top: 18px;
    color: #64748b;
    font-size: 11px;
  }

  /* ===== 底部栏 ===== */
  .login-footer {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 48px;
    padding: 12px 40px;
    border-top: 1px solid #e8edf4;
    background: #f8fafc;
    color: #94a3b8;
    font-size: 11px;
  }

  .login-footer__links {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .login-footer__links a,
  .login-footer__links button {
    padding: 0;
    border: 0;
    background: transparent;
    color: #64748b;
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    text-decoration: none;
  }

  .login-footer__links a:hover,
  .login-footer__links button:hover {
    color: $navy;
  }

  .login-footer__sep {
    width: 1px;
    height: 12px;
    background: #cbd5e1;
  }

  .login-footer__help {
    color: #94a3b8;
    cursor: pointer;
  }

  /* ===== 支持弹窗 ===== */
  .login-support__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px 12px;
    border-bottom: 1px solid #f1f5f9;
  }

  .login-support__title {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #0f2c59;
    font-size: 14px;
    font-weight: 700;
  }

  .login-support__intro {
    color: #475569;
    font-size: 12px;
    margin-bottom: 12px;
  }

  .login-support__box {
    padding: 14px;
    border-radius: 12px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
  }

  .login-support__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 0;
    color: #64748b;
    font-size: 12px;
  }

  .login-support__row strong {
    color: #0f172a;
  }

  .login-support__accent {
    color: #0f2c59 !important;
  }

  @media (max-width: 1100px) {
    .login-navbar {
      padding: 0 24px;
    }

    .login-body {
      flex-direction: column;
    }

    .login-hero {
      flex: none;
      padding: 40px 32px;
    }

    .login-hero__title {
      font-size: 32px;
    }

    .login-panel {
      padding: 40px 24px;
    }

    .login-footer {
      padding: 12px 24px;
    }
  }

  @media (max-width: 600px) {
    .login-hero__title {
      font-size: 27px;
    }

    .login-footer {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }
  }
</style>
