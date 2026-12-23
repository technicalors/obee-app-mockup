<script setup lang="ts">
import type { PersonalInfoForm } from '../types';

import type { User } from '#/api';

import { computed, reactive, ref, watch } from 'vue';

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

import { $t } from '#/locales';

import {
  HR_NAME,
  recordOf,
  useEmployeeRecords,
  validateIdentity,
} from '../store';

const props = defineProps<{ open: boolean; user: User }>();
const emit = defineEmits<{ saved: []; 'update:open': [value: boolean] }>();

const { canEditAll, savePersonal } = useEmployeeRecords();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});

const form = reactive<PersonalInfoForm>({
  address: '',
  bank_account_number: '',
  birthday: '',
  citizen_identification_card: '',
  code: '',
  dependent_tax_identification_number: '',
  email: '',
  health_insurance_card_number: '',
  joined_at: '',
  name: '',
  personal_tax_identification_number: '',
  phone_number: '',
  rank: '',
  social_insurance_number: '',
});
const errors = ref<Record<string, string | undefined>>({});

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    const { profile } = props.user;
    errors.value = {};
    Object.assign(form, {
      address: profile?.address ?? '',
      bank_account_number: profile?.bank_account_number ?? '',
      birthday: profile?.birthday ?? '',
      citizen_identification_card: profile?.citizen_identification_card ?? '',
      code: profile?.code ?? '',
      dependent_tax_identification_number:
        profile?.dependent_tax_identification_number ?? '',
      education_level: profile?.education_level ?? undefined,
      email: props.user.email ?? '',
      health_insurance_card_number: profile?.health_insurance_card_number ?? '',
      joined_at: profile?.joined_at ?? '',
      name: props.user.name,
      personal_tax_identification_number:
        profile?.personal_tax_identification_number ?? '',
      phone_number: profile?.phone_number ?? '',
      rank: recordOf(props.user.id).rank,
      sex: profile?.sex ?? undefined,
      social_insurance_number: profile?.social_insurance_number ?? '',
    });
  },
  { immediate: true },
);

const educationOptions = [
  'unskilled_labor',
  'intermediate',
  'college',
  'university',
  'master',
  'doctorate',
  'professor',
].map((value) => ({ label: $t(`users.educationLevels.${value}`), value }));

const sexOptions = [
  { label: $t('users.gender.male'), value: 'male' },
  { label: $t('users.gender.female'), value: 'female' },
];

function save() {
  const identity = validateIdentity(
    {
      birthday: form.birthday,
      citizenId: form.citizen_identification_card,
      code: form.code,
    },
    props.user.id,
  );
  const found: Record<string, string | undefined> = {
    birthday: identity.birthday,
    phone_number:
      form.phone_number && !/^\+?\d{8,15}$/.test(form.phone_number)
        ? 'Số điện thoại gồm 8 đến 15 chữ số.'
        : undefined,
    sex: form.sex ? undefined : 'Chọn giới tính.',
  };
  if (canEditAll.value) {
    Object.assign(found, {
      citizen_identification_card: identity.citizenId,
      code: identity.code,
      email:
        form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
          ? 'Email không đúng định dạng.'
          : undefined,
      joined_at: form.joined_at ? undefined : 'Chọn ngày vào công ty.',
      name: form.name.trim() ? undefined : 'Nhập họ tên.',
    });
  }
  errors.value = found;
  if (Object.values(found).some(Boolean)) {
    message.error('Dữ liệu chưa hợp lệ, thay đổi chưa được lưu.');
    return;
  }
  savePersonal(
    props.user.id,
    { ...form },
    canEditAll.value ? HR_NAME : props.user.name,
  );
  message.success('Đã cập nhật thông tin cá nhân.');
  visible.value = false;
  emit('saved');
}

function item(name: string) {
  return {
    help: errors.value[name],
    validateStatus: errors.value[name] ? ('error' as const) : undefined,
  };
}

const afterToday = (date: dayjs.Dayjs) => date.isAfter(dayjs(), 'day');
</script>

<template>
  <Modal
    v-model:open="visible"
    title="Chỉnh sửa thông tin cá nhân"
    width="820px"
    ok-text="Lưu"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Alert
      class="mb-4"
      show-icon
      type="info"
      :message="
        canEditAll
          ? 'Tuổi và thâm niên do hệ thống tính. Bộ phận, chức vụ thay đổi tại tab Quá trình công tác.'
          : 'Bạn được tự cập nhật số điện thoại, địa chỉ, giới tính, ngày sinh. Thông tin khác do HR cập nhật.'
      "
    />
    <Form layout="vertical" class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
      <Form.Item
        v-if="canEditAll"
        label="Họ và tên"
        required
        v-bind="item('name')"
      >
        <Input v-model:value="form.name" />
      </Form.Item>
      <Form.Item
        v-if="canEditAll"
        label="Mã nhân viên"
        required
        v-bind="item('code')"
      >
        <Input v-model:value="form.code" />
      </Form.Item>
      <Form.Item label="Ngày sinh" required v-bind="item('birthday')">
        <DatePicker
          v-model:value="form.birthday"
          class="w-full"
          format="DD/MM/YYYY"
          :disabled-date="afterToday"
          value-format="YYYY-MM-DD"
        />
      </Form.Item>
      <Form.Item label="Giới tính" required v-bind="item('sex')">
        <Select v-model:value="form.sex" :options="sexOptions" />
      </Form.Item>
      <Form.Item label="Số điện thoại" v-bind="item('phone_number')">
        <Input v-model:value="form.phone_number" />
      </Form.Item>
      <Form.Item label="Địa chỉ">
        <Input v-model:value="form.address" />
      </Form.Item>
      <template v-if="canEditAll">
        <Form.Item label="Email" v-bind="item('email')">
          <Input v-model:value="form.email" />
        </Form.Item>
        <Form.Item label="Ngày vào công ty" required v-bind="item('joined_at')">
          <DatePicker
            v-model:value="form.joined_at"
            class="w-full"
            format="DD/MM/YYYY"
            value-format="YYYY-MM-DD"
          />
        </Form.Item>
        <Form.Item label="Cấp bậc">
          <Input v-model:value="form.rank" />
        </Form.Item>
        <Form.Item label="Trình độ học vấn">
          <Select
            v-model:value="form.education_level"
            allow-clear
            :options="educationOptions"
          />
        </Form.Item>
        <Form.Item
          label="Số CCCD"
          required
          v-bind="item('citizen_identification_card')"
        >
          <Input v-model:value="form.citizen_identification_card" />
        </Form.Item>
        <Form.Item label="Số tài khoản ngân hàng">
          <Input v-model:value="form.bank_account_number" />
        </Form.Item>
        <Form.Item label="Số BHXH">
          <Input v-model:value="form.social_insurance_number" />
        </Form.Item>
        <Form.Item label="Số thẻ BHYT">
          <Input v-model:value="form.health_insurance_card_number" />
        </Form.Item>
        <Form.Item label="MST cá nhân">
          <Input v-model:value="form.personal_tax_identification_number" />
        </Form.Item>
        <Form.Item label="MST người phụ thuộc">
          <Input v-model:value="form.dependent_tax_identification_number" />
        </Form.Item>
      </template>
    </Form>
  </Modal>
</template>
