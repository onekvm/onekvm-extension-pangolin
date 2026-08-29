(() => {
  const runtime = window.OneKVMPluginUI.v1
  const { computed, defineComponent, h, onBeforeUnmount, onMounted, ref } = runtime.vue
  const { NAlert, NButton, NInput, NSpin, NSwitch, NTag, useMessage } = runtime.naive
  const labels = runtime.i18n.createMessages({
    'zh-TW': { title: 'Pangolin', description: '用 Newt 接入 Pangolin。公開資源在儀表板建立。', status: '連線狀態', ready: '已設定 Newt，等待連線', missing: '尚未填寫 Endpoint、ID 或密鑰', none: '未設定', endpoint: 'Pangolin URL', newtId: 'Newt ID', settings: '連線設定', enabled: '啟用 Newt', endpointHint: '例如 https://pangolin.example.com', secret: 'Newt 密鑰', save: '儲存設定', saved: 'Pangolin 設定已儲存。', refresh: '重新整理' },
    zh: { title: 'Pangolin', description: '用 Newt 接入 Pangolin。公开资源在仪表板创建。', status: '连接状态', ready: '已配置 Newt，等待连接', missing: '尚未填写 Endpoint、ID 或密钥', none: '未设置', endpoint: 'Pangolin URL', newtId: 'Newt ID', settings: '连接设置', enabled: '启用 Newt', endpointHint: '例如 https://pangolin.example.com', secret: 'Newt 密钥', save: '保存设置', saved: 'Pangolin 设置已保存。', refresh: '刷新' },
    en: { title: 'Pangolin', description: 'Join a Pangolin site with Newt. Publish resources from the dashboard.', status: 'Connection status', ready: 'Newt configured, waiting to connect', missing: 'Endpoint, ID, or secret is missing', none: 'Not set', endpoint: 'Pangolin URL', newtId: 'Newt ID', settings: 'Connection settings', enabled: 'Enable Newt', endpointHint: 'For example https://pangolin.example.com', secret: 'Newt secret', save: 'Save settings', saved: 'Pangolin settings saved.', refresh: 'Refresh' },
  })

  const Page = defineComponent({
    name: 'PangolinPage',
    props: { host: { type: Object, required: true } },
    setup(props) {
      const initial = props.host.extension.value.settings
      const serviceEnabled = ref(initial.service_enabled !== false)
      const endpoint = ref(String(initial.endpoint || ''))
      const newtId = ref(String(initial.newt_id || ''))
      const newtSecret = ref(String(initial.newt_secret || ''))
      const status = ref({ ready: false, endpoint: '', newtId: '' })
      const loading = ref(false)
      const busy = ref('')
      const error = ref('')
      const saved = ref('')
      const message = useMessage()
      let timer = null

      const snapshot = () => JSON.stringify([serviceEnabled.value, endpoint.value, newtId.value, newtSecret.value])
      saved.value = snapshot()
      const dirty = computed(() => snapshot() !== saved.value)
      const valid = computed(() => endpoint.value.length <= 2048 && newtId.value.length <= 256 && newtSecret.value.length <= 4096)

      const unregister = props.host.registerSettings({
        dirty, valid, showHostActions: false,
        collect: () => ({ service_enabled: serviceEnabled.value, endpoint: endpoint.value, newt_id: newtId.value, newt_secret: newtSecret.value }),
        reset: (settings) => {
          serviceEnabled.value = settings.service_enabled !== false
          endpoint.value = String(settings.endpoint || '')
          newtId.value = String(settings.newt_id || '')
          newtSecret.value = String(settings.newt_secret || '')
          saved.value = snapshot()
        },
      })

      async function refresh(showSpinner = false) {
        if (loading.value) return
        loading.value = true
        if (showSpinner) busy.value = 'refresh'
        try {
          const next = await props.host.invoke('status')
          status.value = next && typeof next === 'object' && next.response ? next.response : (next || status.value)
          error.value = ''
        } catch (reason) {
          error.value = reason instanceof Error ? reason.message : String(reason)
        } finally {
          loading.value = false
          if (busy.value === 'refresh') busy.value = ''
        }
      }

      async function saveSettings() {
        if (!valid.value || busy.value) return
        busy.value = 'save'
        try {
          if (await props.host.saveSettings()) { saved.value = snapshot(); message.success(labels.saved); await refresh() }
        } finally { busy.value = '' }
      }

      onMounted(() => { void refresh(true); timer = window.setInterval(() => { void refresh(false) }, 4000) })
      onBeforeUnmount(() => { unregister(); if (timer !== null) window.clearInterval(timer) })

      const valueRow = (label, value) => h('div', { class: 'pg-value' }, [h('small', label), value ? h('code', value) : h('span', { class: 'pg-muted' }, labels.none)])

      return () => h('section', { class: 'pg-page' }, [
        h('div', { class: 'pg-heading' }, [
          h('p', labels.description),
          h(NButton, { secondary: true, size: 'small', loading: busy.value === 'refresh', disabled: Boolean(busy.value && busy.value !== 'refresh'), onClick: () => refresh(true) }, { default: () => labels.refresh }),
        ]),
        error.value ? h(NAlert, { type: 'error', showIcon: false }, { default: () => error.value }) : null,
        h(NSpin, { show: loading.value && busy.value === 'refresh' }, { default: () => h('article', { class: 'pg-status' }, [
          h(NTag, { size: 'small', type: status.value.ready ? 'success' : 'warning', bordered: false }, { default: () => status.value.ready ? labels.ready : labels.missing }),
          h('div', { class: 'pg-values' }, [valueRow(labels.endpoint, status.value.endpoint), valueRow(labels.newtId, status.value.newtId)]),
        ]) }),
        h('article', { class: 'pg-settings' }, [
          h('strong', labels.settings),
          h('label', { class: 'pg-switch' }, [h('span', labels.enabled), h(NSwitch, { value: serviceEnabled.value, disabled: Boolean(busy.value), 'onUpdate:value': (value) => { serviceEnabled.value = value } })]),
          h('div', { class: 'pg-grid' }, [
            h('label', { class: 'pg-span' }, [h('span', labels.endpoint), h(NInput, { value: endpoint.value, maxlength: 2048, disabled: Boolean(busy.value), 'onUpdate:value': (value) => { endpoint.value = value } }), h('small', labels.endpointHint)]),
            h('label', [h('span', labels.newtId), h(NInput, { value: newtId.value, maxlength: 256, disabled: Boolean(busy.value), 'onUpdate:value': (value) => { newtId.value = value } })]),
            h('label', [h('span', labels.secret), h(NInput, { value: newtSecret.value, type: 'password', showPasswordOn: 'click', maxlength: 4096, disabled: Boolean(busy.value), 'onUpdate:value': (value) => { newtSecret.value = value } })]),
          ]),
          h('div', { class: 'pg-save' }, [h(NButton, { type: 'primary', loading: busy.value === 'save', disabled: !dirty.value || !valid.value || Boolean(busy.value && busy.value !== 'save'), onClick: saveSettings }, { default: () => labels.save })]),
        ]),
      ])
    },
  })

  runtime.register('pangolin', {
    apiVersion: 1,
    component: Page,
    styles: [`
      .pg-page { display: grid; gap: 10px; }
      .pg-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .pg-heading p { margin: 0; color: var(--n-text-color-3, #888); font-size: 13px; line-height: 1.4; }
      .pg-status { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; min-height: 36px; padding: 6px 12px; border: 1px solid var(--n-border-color, #444); border-radius: 6px; }
      .pg-settings { display: grid; gap: 12px; padding: 14px; border: 1px solid var(--n-border-color, #444); border-radius: 8px; }
      .pg-values { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 18px; }
      .pg-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 13px; }
      .pg-value { display: inline-flex; align-items: baseline; gap: 6px; min-width: 0; }
      .pg-settings > label, .pg-grid > label { display: grid; gap: 7px; min-width: 0; }
      .pg-settings > label.pg-switch, .pg-grid > label.pg-switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .pg-value code { overflow-wrap: anywhere; color: var(--n-text-color-1, #e5e7eb); font-family: var(--onekvm-font-mono, ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace); font-size: 13px; font-feature-settings: "tnum" 1, "zero" 1; font-variant-numeric: tabular-nums slashed-zero; font-weight: 500; line-height: 1.5; }
      .pg-value small, .pg-settings small, .pg-muted { color: var(--n-text-color-3, #888); }
      .pg-switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .pg-save { display: flex; justify-content: flex-end; }
      @media (min-width: 720px) { .pg-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .pg-span { grid-column: 1 / -1; } }
      @media (max-width: 719px) { .pg-values { grid-template-columns: 1fr; } .pg-heading { flex-direction: column; } }
    `],
  })
})()
