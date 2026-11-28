(() => {
  const runtime = window.OneKVMPluginUI.v1
  const { computed, defineComponent, h, onBeforeUnmount, onMounted, ref } = runtime.vue
  const { NAlert, NButton, NCard, NInput, NSpace, NSpin, NSwitch, NTabPane, NTabs, NTag, useMessage } = runtime.naive
  const labels = runtime.i18n.createMessages({
    'zh-TW': { title: 'Pangolin', description: '用 Newt 接入 Pangolin。公開資源在儀表板建立。', status: '連線狀態', stopped: '服務未執行', ready: '已設定 Newt，等待連線', missing: '尚未填寫 Endpoint、ID 或密鑰', none: '未設定', endpoint: 'Pangolin URL', newtId: 'Newt ID', settings: '連線設定', enabled: '啟用 Newt', endpointHint: '例如 https://pangolin.example.com', secret: 'Newt 密鑰', save: '儲存設定', saved: 'Pangolin 設定已儲存。', refresh: '重新整理', formTab: '設定', fileTab: '設定檔', fileHint: '儲存後將使用這份設定檔連線；在設定頁儲存後會切回表單設定。', fileActive: '正在使用這份檔案。', useForm: '改用表單產生', fileSaved: '設定檔已儲存。', fileName: 'config.json' },
    zh: { title: 'Pangolin', description: '用 Newt 接入 Pangolin。公开资源在仪表板创建。', status: '连接状态', stopped: '服务未运行', ready: '已配置 Newt，等待连接', missing: '尚未填写 Endpoint、ID 或密钥', none: '未设置', endpoint: 'Pangolin URL', newtId: 'Newt ID', settings: '连接设置', enabled: '启用 Newt', endpointHint: '例如 https://pangolin.example.com', secret: 'Newt 密钥', save: '保存设置', saved: 'Pangolin 设置已保存。', refresh: '刷新', formTab: '设置', fileTab: '配置文件', fileHint: '保存后将使用这份配置文件连接；在设置页保存后会切回表单配置。', fileActive: '正在使用这份文件。', useForm: '改用表单生成', fileSaved: '配置文件已保存。', fileName: 'config.json' },
    en: { title: 'Pangolin', description: 'Join a Pangolin site with Newt. Publish resources from the dashboard.', status: 'Connection status', stopped: 'Service is stopped', ready: 'Newt configured, waiting to connect', missing: 'Endpoint, ID, or secret is missing', none: 'Not set', endpoint: 'Pangolin URL', newtId: 'Newt ID', settings: 'Connection settings', enabled: 'Enable Newt', endpointHint: 'For example https://pangolin.example.com', secret: 'Newt secret', save: 'Save settings', saved: 'Pangolin settings saved.', refresh: 'Refresh', formTab: 'Settings', fileTab: 'Config file', fileHint: 'After you save, the connection uses this file. Saving the settings tab switches back to the form configuration.', fileActive: 'Newt is using this file.', useForm: 'Use generated file', fileSaved: 'Config file saved.', fileName: 'config.json' },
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
      const useCustom = ref(initial.use_custom_config === true)
      const configText = ref(String(initial.custom_config || ''))
      const configSaved = ref(configText.value)
      const useCustomSaved = ref(useCustom.value)
      const tab = ref('form')
      const saveMode = ref('form')
      const status = ref({ ready: false, endpoint: '', newtId: '' })
      const loading = ref(false)
      const busy = ref('')
      const error = ref('')
      const saved = ref('')
      const message = useMessage()
      let timer = null

      const snapshot = () => JSON.stringify([serviceEnabled.value, endpoint.value, newtId.value, newtSecret.value, useCustom.value])
      saved.value = snapshot()
      const formDirty = computed(() => snapshot() !== saved.value)
      const fileDirty = computed(() => configText.value !== configSaved.value || useCustom.value !== useCustomSaved.value)
      const dirty = computed(() => saveMode.value === 'file' ? fileDirty.value : formDirty.value)
      const formValid = computed(() => endpoint.value.length <= 2048 && newtId.value.length <= 256 && newtSecret.value.length <= 4096)
      const fileValid = computed(() => configText.value.length <= 4096 && configText.value.trim().length > 0)
      const valid = computed(() => saveMode.value === 'file' ? fileValid.value : formValid.value)

      const unregister = props.host.registerSettings({
        dirty, valid, showHostActions: false,
        collect: () => ({ service_enabled: serviceEnabled.value, endpoint: endpoint.value, newt_id: newtId.value, newt_secret: newtSecret.value, use_custom_config: saveMode.value === 'file', custom_config: configText.value }),
        reset: (settings) => {
          serviceEnabled.value = settings.service_enabled !== false
          endpoint.value = String(settings.endpoint || '')
          newtId.value = String(settings.newt_id || '')
          newtSecret.value = String(settings.newt_secret || '')
          useCustom.value = settings.use_custom_config === true
          configText.value = String(settings.custom_config || configText.value || '')
          configSaved.value = configText.value
          useCustomSaved.value = useCustom.value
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

      async function loadConfig() {
        if (fileDirty.value) return
        try {
          const next = await props.host.invoke('config')
          const body = next && typeof next === 'object' && next.response ? next.response : next
          if (body && typeof body.content === 'string') {
            configText.value = body.content
            configSaved.value = body.content
            useCustom.value = body.custom === true
            useCustomSaved.value = useCustom.value
          }
        } catch (reason) {
          error.value = reason instanceof Error ? reason.message : String(reason)
        }
      }
      async function saveSettings() {
        if (busy.value) return
        saveMode.value = 'form'
        if (!formValid.value) return
        busy.value = 'save'
        try {
          if (await props.host.saveSettings()) {
            useCustom.value = false
            useCustomSaved.value = false
            saved.value = snapshot()
            message.success(labels.saved)
            await refresh()
            await loadConfig()
          }
        } finally { busy.value = '' }
      }
      async function saveFile() {
        if (busy.value) return
        saveMode.value = 'file'
        if (!fileValid.value) return
        busy.value = 'save-file'
        try {
          if (await props.host.saveSettings()) {
            useCustom.value = true
            useCustomSaved.value = true
            configSaved.value = configText.value
            saved.value = snapshot()
            message.success(labels.fileSaved)
            await refresh()
          }
        } finally { busy.value = '' }
      }

      onMounted(() => { void refresh(true); void loadConfig(); timer = window.setInterval(() => { void refresh(false) }, 4000) })
      onBeforeUnmount(() => { unregister(); if (timer !== null) window.clearInterval(timer) })

      const stack = (nodes) => h(NSpace, { vertical: true, size: 16, itemStyle: { width: '100%' } }, { default: () => nodes })
      return () => {
        const address = status.value.endpoint || ''
        return h('section', { class: 'tn-page' }, [
        h('div', { class: 'tn-heading' }, [
          h('p', labels.description),
          h(NButton, { secondary: true, size: 'small', loading: busy.value === 'refresh', disabled: Boolean(busy.value && busy.value !== 'refresh'), onClick: () => refresh(true) }, { default: () => labels.refresh }),
        ]),
        error.value ? h(NAlert, { type: 'error', showIcon: false }, { default: () => error.value }) : null,
        h(NTabs, { type: 'line', value: tab.value, 'onUpdate:value': (value) => { tab.value = value; if (value === 'file') void loadConfig() } }, { default: () => [
          h(NTabPane, { name: 'form', tab: labels.formTab }, { default: () => stack([
            h(NSpin, { show: loading.value && busy.value === 'refresh' }, { default: () => h(NCard, { size: 'small', class: 'tn-status' }, { default: () => [
              h(NTag, { size: 'small', type: status.value.ready ? (status.value.running === false ? 'error' : 'success') : 'warning', bordered: false }, { default: () => status.value.ready ? (status.value.running === false ? labels.stopped : labels.ready) : labels.missing }),
              address ? h('code', { class: 'tn-endpoint' }, address) : null,
              useCustom.value ? h(NTag, { size: 'small', bordered: false }, { default: () => labels.fileTab }) : null,
            ] }) }),
            h(NCard, { size: 'small', title: labels.settings }, { default: () => [
              h('label', { class: 'tn-switch' }, [h('span', labels.enabled), h(NSwitch, { value: serviceEnabled.value, disabled: Boolean(busy.value), 'onUpdate:value': (value) => { serviceEnabled.value = value } })]),
              h('div', { class: 'tn-grid' }, [
                h('label', { class: 'tn-span' }, [h('span', labels.endpoint), h(NInput, { value: endpoint.value, placeholder: 'https://pangolin.example.com', maxlength: 2048, disabled: Boolean(busy.value), 'onUpdate:value': (value) => { endpoint.value = value } })]),
                h('label', { class: 'tn-span' }, [h('span', labels.newtId), h(NInput, { value: newtId.value, placeholder: '', maxlength: 256, disabled: Boolean(busy.value), 'onUpdate:value': (value) => { newtId.value = value } })]),
                h('label', { class: 'tn-span' }, [h('span', labels.secret), h(NInput, { value: newtSecret.value, type: 'password', showPasswordOn: 'click', placeholder: '', maxlength: 4096, disabled: Boolean(busy.value), 'onUpdate:value': (value) => { newtSecret.value = value } })]),
              ]),
            ] }),
            h('div', { class: 'tn-save' }, [h(NButton, { type: 'primary', loading: busy.value === 'save', disabled: !formDirty.value || !formValid.value || Boolean(busy.value && busy.value !== 'save'), onClick: saveSettings }, { default: () => labels.save })]),
          ]) }),
          h(NTabPane, { name: 'file', tab: labels.fileTab }, { default: () => h(NCard, { size: 'small', title: labels.fileName }, { default: () => [
            h('p', { class: 'tn-muted' }, labels.fileHint),
            useCustom.value ? h(NAlert, { type: 'info', showIcon: false }, { default: () => labels.fileActive }) : null,
            h(NInput, { type: 'textarea', value: configText.value, rows: 18, disabled: Boolean(busy.value), inputProps: { spellcheck: false, class: 'tn-config' }, 'onUpdate:value': (value) => { configText.value = value } }),
            h('div', { class: 'tn-save' }, [
              h(NButton, { secondary: true, disabled: !useCustom.value || !formValid.value || Boolean(busy.value), onClick: saveSettings }, { default: () => labels.useForm }),
              h(NButton, { type: 'primary', loading: busy.value === 'save-file', disabled: !fileDirty.value || !fileValid.value || Boolean(busy.value && busy.value !== 'save-file'), onClick: saveFile }, { default: () => labels.save }),
            ]),
          ] }) }),
        ] }),
      ])
      }
    },
  })

  runtime.register('pangolin', {
    apiVersion: 1,
    component: Page,
    styles: [`
      .tn-page { display: grid; gap: 16px; container-type: inline-size; }
      .tn-page .n-tab-pane { padding-top: 12px; }
      .tn-page .n-space { width: 100%; }
      .tn-page .n-card { box-shadow: none; }
      .tn-page .n-card > .n-card-content { display: grid; gap: 12px; }
      .tn-page .tn-status > .n-card-content { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
      .tn-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .tn-heading p { margin: 0; max-width: 68ch; color: var(--n-text-color-3, #888); font-size: 13px; line-height: 1.45; }
      .tn-endpoint { min-width: 0; overflow: hidden; color: var(--n-text-color-1, #e5e7eb); font-family: var(--onekvm-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace); font-size: 13px; font-variant-numeric: tabular-nums; line-height: 1.4; text-overflow: ellipsis; white-space: nowrap; }
      .tn-page .n-card-header__main { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .tn-muted, .tn-page .n-card small { margin: 0; color: var(--n-text-color-3, #888); font-size: 12px; line-height: 1.45; }
      .tn-page .n-card > .n-card-content > p.tn-muted { font-size: 13px; }
      .tn-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px 14px; }
      .tn-grid > label, .tn-field { display: grid; gap: 6px; min-width: 0; font-size: 13px; }
      .tn-switch { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 36px; font-size: 13px; }
      .tn-span { grid-column: 1 / -1; }
      .tn-save { display: flex; justify-content: flex-end; gap: 8px; }
      .tn-page .n-input__textarea-el { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      @container (min-width: 560px) { .tn-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @container (max-width: 420px) {
        .tn-heading { flex-direction: column; align-items: stretch; }
      }
    `],
  })
})()
