<script setup lang="ts">
import type { Candidate, CandidateInput } from '../types';

import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  Alert,
  Button,
  Form,
  Input,
  message,
  Modal,
  Select,
  Upload,
} from 'ant-design-vue';

import { useRecruitment } from '../store';
import {
  CANDIDATE_STATUS,
  departmentOptions,
  positionOptions,
  SOURCES,
} from '../utils';

const props = defineProps<{ candidate: Candidate | null; open: boolean }>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const { createCandidate, findDuplicate, updateCandidate } = useRecruitment();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const form = ref<Partial<CandidateInput>>({});
const errors = ref<Record<string, string | undefined>>({});

/** BR-HR-REC-05: sau bước duyệt chỉ sửa được thông tin liên hệ. */
const contactOnly = computed(
  () => props.candidate !== null && props.candidate.status !== 'pending_review',
);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    errors.value = {};
    const source = props.candidate;
    form.value = source
      ? {
          cvFile: source.cvFile,
          departmentId: source.departmentId,
          email: source.email,
          name: source.name,
          note: source.note,
          phone: source.phone,
          positionId: source.positionId,
          source: source.source,
        }
      : { note: '' };
  },
  { immediate: true },
);

const duplicate = computed(() =>
  form.value.phone?.trim() || form.value.email?.trim()
    ? findDuplicate(
        form.value.phone ?? '',
        form.value.email ?? '',
        props.candidate?.id,
      )
    : null,
);

function save() {
  const value = form.value;
  errors.value = {
    cvFile: value.cvFile ? undefined : 'Đính kèm CV.',
    departmentId: value.departmentId ? undefined : 'Chọn bộ phận ứng tuyển.',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email?.trim() ?? '')
      ? undefined
      : 'Nhập email đúng định dạng.',
    name: value.name?.trim() ? undefined : 'Nhập họ tên.',
    phone: /^\+?\d{8,15}$/.test(value.phone?.trim() ?? '')
      ? undefined
      : 'Số điện thoại gồm 8 đến 15 chữ số.',
    positionId: value.positionId ? undefined : 'Chọn vị trí ứng tuyển.',
    source: value.source ? undefined : 'Chọn nguồn ứng viên.',
  };
  if (Object.values(errors.value).some(Boolean)) {
    message.error('Hồ sơ chưa đủ thông tin bắt buộc.');
    return;
  }
  if (duplicate.value && !duplicate.value.ended) {
    message.error('Trùng với hồ sơ đang xử lý, chưa thể lưu.');
    return;
  }
  const input = value as CandidateInput;
  const saved = {
    ...input,
    email: input.email.trim(),
    name: input.name.trim(),
    phone: input.phone.trim(),
  };
  if (props.candidate) {
    updateCandidate(props.candidate.id, saved);
    message.success('Đã cập nhật hồ sơ ứng viên.');
  } else {
    const code = createCandidate(saved);
    message.success(`Đã tạo ${code}, chờ Trưởng bộ phận duyệt.`);
  }
  visible.value = false;
}

function attach(file: File) {
  form.value.cvFile = file.name;
  return false;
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
    :title="candidate ? `Sửa hồ sơ ${candidate.code}` : 'Thêm hồ sơ ứng viên'"
    width="760px"
    ok-text="Lưu"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Alert
      v-if="contactOnly"
      class="mb-4"
      show-icon
      type="info"
      message="Hồ sơ đã qua bước duyệt, chỉ sửa được thông tin liên hệ."
    />
    <Alert
      v-if="duplicate"
      class="mb-4"
      show-icon
      :type="duplicate.ended ? 'warning' : 'error'"
      :message="
        duplicate.ended
          ? `Ứng viên từng ứng tuyển (${duplicate.candidate.code}). Vẫn có thể lưu cho lần ứng tuyển này.`
          : `Trùng số điện thoại hoặc email với hồ sơ ${duplicate.candidate.code} đang xử lý.`
      "
      :description="`${duplicate.candidate.name} - ${CANDIDATE_STATUS[duplicate.candidate.status].text}${duplicate.candidate.reason ? `: ${duplicate.candidate.reason}` : ''}`"
    />
    <Form layout="vertical" class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
      <Form.Item label="Họ và tên" required v-bind="item('name')">
        <Input v-model:value="form.name" :disabled="contactOnly" />
      </Form.Item>
      <Form.Item label="Nguồn ứng viên" required v-bind="item('source')">
        <Select
          v-model:value="form.source"
          :disabled="contactOnly"
          :options="SOURCES.map((value) => ({ label: value, value }))"
        />
      </Form.Item>
      <Form.Item label="Số điện thoại" required v-bind="item('phone')">
        <Input v-model:value="form.phone" />
      </Form.Item>
      <Form.Item label="Email" required v-bind="item('email')">
        <Input v-model:value="form.email" />
      </Form.Item>
      <Form.Item
        label="Bộ phận ứng tuyển"
        required
        v-bind="item('departmentId')"
      >
        <Select
          v-model:value="form.departmentId"
          :disabled="contactOnly"
          :options="departmentOptions"
        />
      </Form.Item>
      <Form.Item label="Vị trí ứng tuyển" required v-bind="item('positionId')">
        <Select
          v-model:value="form.positionId"
          :disabled="contactOnly"
          :options="positionOptions"
        />
      </Form.Item>
      <Form.Item
        class="md:col-span-2"
        label="CV đính kèm"
        required
        v-bind="item('cvFile')"
      >
        <div class="flex flex-wrap items-center gap-2">
          <Upload
            accept=".pdf,.doc,.docx"
            :before-upload="attach"
            :disabled="contactOnly"
            :show-upload-list="false"
          >
            <Button :disabled="contactOnly">
              <template #icon>
                <IconifyIcon icon="lucide:paperclip" class="size-4" />
              </template>
              Chọn tệp
            </Button>
          </Upload>
          <span class="text-sm">{{ form.cvFile ?? 'Chưa có tệp' }}</span>
        </div>
      </Form.Item>
      <Form.Item class="md:col-span-2" label="Ghi chú">
        <Input.TextArea
          v-model:value="form.note"
          :disabled="contactOnly"
          :rows="2"
        />
      </Form.Item>
    </Form>
  </Modal>
</template>
