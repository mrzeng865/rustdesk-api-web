<template>
  <div>
    <el-card class="list-query" shadow="hover">
      <template #header>{{ T('GlobalPolicy') }}</template>
      <div class="policy-row">
        <el-checkbox v-model="globalForm.allow_auto_disconnect">{{ T('AutoDisconnectLabel') }}</el-checkbox>
        <el-input-number
            v-model="globalForm.hours"
            :min="0" :max="24" size="small"
            :disabled="!globalForm.allow_auto_disconnect"/>
        <span class="unit">{{ T('HourUnit') }}</span>
        <el-input-number
            v-model="globalForm.minutes"
            :min="0" :max="59" size="small"
            :disabled="!globalForm.allow_auto_disconnect"/>
        <span class="unit">{{ T('MinuteUnit') }}</span>
        <el-button type="primary" :loading="saving" @click="saveGlobal">{{ T('Save') }}</el-button>
      </div>
      <div class="policy-tip">{{ T('PolicyEffectTip') }}</div>
    </el-card>

    <el-card class="list-body" shadow="hover" style="margin-top: 16px">
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>{{ T('GroupPolicy') }}</span>
          <el-button type="primary" @click="toAdd">{{ T('Add') }}</el-button>
        </div>
      </template>
      <el-table :data="groupPolicies" v-loading="loading" border>
        <el-table-column :label="T('Group')" prop="group_name" align="center" min-width="160"/>
        <el-table-column :label="T('AutoDisconnectLabel')" align="center" min-width="260">
          <template #default="{row}">
            <el-tag :type="row.allow_auto_disconnect ? 'success' : 'info'">
              {{ row.allow_auto_disconnect ? T('Enabled') : T('Disabled') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="T('Timeout')" align="center" width="160">
          <template #default="{row}">{{ formatTimeout(row.auto_disconnect_timeout) }}</template>
        </el-table-column>
        <el-table-column :label="T('Actions')" align="center" width="180">
          <template #default="{row}">
            <el-button @click="toEdit(row)">{{ T('Edit') }}</el-button>
            <el-button type="danger" @click="del(row)">{{ T('Delete') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="formVisible" :title="T('GroupPolicy')" width="640">
      <el-form :model="formData" label-width="120px">
        <el-form-item :label="T('Group')" required>
          <el-select v-model="formData.group_id" :disabled="editing" filterable>
            <el-option
                v-for="g in groupOptions"
                :key="g.id"
                :label="g.name"
                :value="g.id"/>
          </el-select>
        </el-form-item>
        <el-form-item :label="T('AutoDisconnectLabel')">
          <el-checkbox v-model="formData.allow_auto_disconnect"/>
        </el-form-item>
        <el-form-item :label="T('Timeout')">
          <el-input-number v-model="formData.hours" :min="0" :max="24" size="small"
                           :disabled="!formData.allow_auto_disconnect"/>
          <span class="unit">{{ T('HourUnit') }}</span>
          <el-input-number v-model="formData.minutes" :min="0" :max="59" size="small"
                           :disabled="!formData.allow_auto_disconnect"/>
          <span class="unit">{{ T('MinuteUnit') }}</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">{{ T('Cancel') }}</el-button>
        <el-button type="primary" :loading="saving" @click="submit">{{ T('Submit') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
  import { onMounted, reactive, ref } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { list as groupList } from '@/api/device_group'
  import { list as policyList, save as policySave, remove as policyRemove } from '@/api/device_policy'
  import { T } from '@/utils/i18n'

  const loading = ref(false)
  const saving = ref(false)
  const groupOptions = ref([])
  const groupPolicies = ref([])

  const globalForm = reactive({
    allow_auto_disconnect: false,
    hours: 0,
    minutes: 10,
  })

  const splitMinutes = (total) => {
    const t = total > 0 ? total : 10
    return { hours: Math.floor(t / 60), minutes: t % 60 }
  }
  const joinMinutes = (h, m) => (h || 0) * 60 + (m || 0)

  const formatTimeout = (total) => {
    const { hours, minutes } = splitMinutes(total)
    return `${hours} ${T('HourUnit')} ${minutes} ${T('MinuteUnit')}`
  }

  const getList = async () => {
    loading.value = true
    const res = await policyList().catch(_ => false)
    loading.value = false
    if (!res) {
      return
    }
    const list = res.data.list || []
    const g = globalForm
    const global = list.find(i => i.group_id === 0)
    if (global) {
      g.allow_auto_disconnect = global.allow_auto_disconnect
      Object.assign(g, splitMinutes(global.auto_disconnect_timeout))
    }
    groupPolicies.value = list
      .filter(i => i.group_id > 0)
      .map(i => ({
        ...i,
        group_name: groupOptions.value.find(o => o.id === i.group_id)?.name || `#${i.group_id}`,
      }))
  }

  const getGroups = async () => {
    const res = await groupList({ page_size: 9999 }).catch(_ => false)
    if (res) {
      groupOptions.value = res.data.list || []
    }
  }

  const checkTimeout = (h, m) => {
    const total = joinMinutes(h, m)
    if (total < 1) {
      ElMessage.warning(T('TimeoutMinTip'))
      return false
    }
    return true
  }

  const saveGlobal = async () => {
    if (globalForm.allow_auto_disconnect && !checkTimeout(globalForm.hours, globalForm.minutes)) {
      return
    }
    saving.value = true
    const res = await policySave({
      group_id: 0,
      allow_auto_disconnect: globalForm.allow_auto_disconnect,
      auto_disconnect_timeout: joinMinutes(globalForm.hours, globalForm.minutes) || 10,
    }).catch(_ => false)
    saving.value = false
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      getList()
    }
  }

  const formVisible = ref(false)
  const editing = ref(false)
  const formData = reactive({
    group_id: null,
    allow_auto_disconnect: true,
    hours: 0,
    minutes: 10,
  })

  const toAdd = () => {
    editing.value = false
    formData.group_id = null
    formData.allow_auto_disconnect = true
    formData.hours = 0
    formData.minutes = 10
    formVisible.value = true
  }
  const toEdit = (row) => {
    editing.value = true
    formData.group_id = row.group_id
    formData.allow_auto_disconnect = row.allow_auto_disconnect
    Object.assign(formData, splitMinutes(row.auto_disconnect_timeout))
    formVisible.value = true
  }

  const submit = async () => {
    if (!formData.group_id) {
      ElMessage.warning(T('SelectGroup'))
      return
    }
    if (formData.allow_auto_disconnect && !checkTimeout(formData.hours, formData.minutes)) {
      return
    }
    saving.value = true
    const res = await policySave({
      group_id: formData.group_id,
      allow_auto_disconnect: formData.allow_auto_disconnect,
      auto_disconnect_timeout: joinMinutes(formData.hours, formData.minutes) || 10,
    }).catch(_ => false)
    saving.value = false
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      formVisible.value = false
      getList()
    }
  }

  const del = async (row) => {
    const cf = await ElMessageBox.confirm(T('Confirm') + '?', {
      type: 'warning',
    }).catch(_ => false)
    if (!cf) {
      return
    }
    const res = await policyRemove({ id: row.id }).catch(_ => false)
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      getList()
    }
  }

  onMounted(async () => {
    await getGroups()
    await getList()
  })
</script>

<style scoped lang="scss">
  .policy-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .unit {
    margin-right: 8px;
    color: var(--el-text-color-regular);
  }

  .policy-tip {
    margin-top: 12px;
    font-size: 12px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
  }
</style>
