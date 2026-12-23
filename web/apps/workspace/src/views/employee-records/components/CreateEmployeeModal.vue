<script setup lang="ts">
import type { NewEmployeeInput } from '../types';

import { computed, ref, watch } from 'vue';

import {
  Alert,
  DatePicker,
  Form,
  Input,
  message,
  Modal,
  Select,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { mockOrganizations, mockPositions } from '#/mocks/data';

import { STAGE_META, useEmployeeRecords, validateIdentity } from '../store';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  created: [id: string];
  'update:open': [value: boolean];
}>();

const { createEmployee, nextEmployeeCode } = useEmployeeRecords();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});

const form = ref<Partial<NewEmployeeInput>>({});
const errors = ref<Record<string, string | undefined>>({});

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    errors.value = {};
    form.value = {
      code: nextEmployeeCode(),
      joinedAt: dayjs().format('YYYY-MM-DD'),
      stage: 'official',
    };
  },
  { immediate: true },
);

const organizationOptions = mockOrganizations.map((item) => ({
  label: item.name,
  value: item.id,
}));
const positionOptions = mockPositions.map((item) => ({
  label: item.name,
  value: item.id,
}));
const stageOptions = (['internship', 'probation', 'official'] as const).map(
  (value) => ({ label: STAGE_META[value].text, value }),
);

function save() {
  const value = form.value;
  const phone = value.phone?.trim() ?? '';
  const email = value.email?.trim() ?? '';
  errors.value = {
    ...validateIdentity({
      birthday: value.birthday ?? '',
      citizenId: value.citizenId ?? '',
      code: value.code ?? '',
    }),
    email:
      email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? 'Email không đúng định dạng.'
        : undefined,
    joinedAt: value.joinedAt ? undefined : 'Chọn ngày vào công ty.',
    name: value.name?.trim() ? undefined : 'Nhập họ tên.',
    organizationId: value.organizationId ? undefined : 'Chọn bộ phận.',
    phone:
      phone && !/^\+?\d{8,15}$/.test(phone)
        ? 'Số điện thoại gồm 8 đến 15 chữ số.'
        : undefined,
    positionId: value.positionId ? undefined : 'Chọn chức vụ.',
    sex: value.sex ? undefined : 'Chọn giới tính.',
  };
  if (Object.values(errors.value).some(Boolean)) {
    message.error('Dữ liệu chưa hợp lệ, hồ sơ chưa được tạo.');
    return;
  }
  const id = createEmployee(
    { ...(value as NewEmployeeInput), email, phone },
    'HR tạo trực tiếp, không qua phỏng vấn',
  );
  message.success('Đã tạo hồ sơ nhân sự và tài khoản.');
  visible.value = false;
  emit('created', id);
}

function item(name: string) {
  return {
    help: errors.value[name],
    validateStatus: errors.value[name] ? ('error' as const) : undefined,
  };
}
</script>

<template>
  <Modal
    v-model:open="visible"
    title="Tạo hồ sơ nhân sự"
    width="760px"
    ok-text="Tạo hồ sơ"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Alert
      class="mb-4"
      show-icon
      type="info"
      message="Dùng cho nhân sự không qua phỏng vấn. Nhân sự qua tuyển dụng được hệ thống tạo hồ sơ vào ngày bắt đầu thử việc."
    />
    <Form layout="vertical" class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
      <Form.Item label="Họ và tên" required v-bind="item('name')">
        <Input v-model:value="form.name" />
      </Form.Item>
      <Form.Item label="Mã nhân viên" required v-bind="item('code')">
        <Input v-model:value="form.code" />
      </Form.Item>
      <Form.Item label="Ngày sinh" required v-bind="item('birthday')">
        <DatePicker
          v-model:value="form.birthday"
          class="w-full"
          format="DD/MM/YYYY"
          value-format="YYYY-MM-DD"
        />
      </Form.Item>
      <Form.Item label="Giới tính" required v-bind="item('sex')">
        <Select
          v-model:value="form.sex"
          :options="[
            { label: 'Nam', value: 'male' },
            { label: 'Nữ', value: 'female' },
          ]"
        />
      </Form.Item>
      <Form.Item label="Số CCCD" required v-bind="item('citizenId')">
        <Input v-model:value="form.citizenId" />
      </Form.Item>
      <Form.Item label="Ngày vào công ty" required v-bind="item('joinedAt')">
        <DatePicker
          v-model:value="form.joinedAt"
          class="w-full"
          format="DD/MM/YYYY"
          value-format="YYYY-MM-DD"
        />
      </Form.Item>
      <Form.Item label="Bộ phận" required v-bind="item('organizationId')">
        <Select
          v-model:value="form.organizationId"
          :options="organizationOptions"
          option-filter-prop="label"
          show-search
        />
      </Form.Item>
      <Form.Item label="Chức vụ" required v-bind="item('positionId')">
        <Select
          v-model:value="form.positionId"
          :options="positionOptions"
          option-filter-prop="label"
          show-search
        />
      </Form.Item>
      <Form.Item label="Giai đoạn làm việc" required>
        <Select v-model:value="form.stage" :options="stageOptions" />
      </Form.Item>
      <Form.Item label="Số điện thoại" v-bind="item('phone')">
        <Input v-model:value="form.phone" />
      </Form.Item>
      <Form.Item label="Email" v-bind="item('email')">
        <Input v-model:value="form.email" />
      </Form.Item>
    </Form>
  </Modal>
</template>
