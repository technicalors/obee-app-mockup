<script setup lang="ts">
import type { EmploymentStage, EmploymentStageKind } from '../types';

import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  Alert,
  Button,
  DatePicker,
  message,
  Modal,
  Select,
} from 'ant-design-vue';

import { recordOf, STAGE_META, useEmployeeRecords } from '../store';

const props = defineProps<{ open: boolean; userId: string }>();
const emit = defineEmits<{ saved: []; 'update:open': [value: boolean] }>();

const { saveStages } = useEmployeeRecords();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const rows = ref<EmploymentStage[]>([]);

watch(
  () => props.open,
  (open) => {
    if (open)
      rows.value = recordOf(props.userId).stages.map((item) => ({ ...item }));
  },
  { immediate: true },
);

const options = (Object.keys(STAGE_META) as EmploymentStageKind[]).map(
  (value) => ({ label: STAGE_META[value].text, value }),
);

const NEXT: Record<EmploymentStageKind, EmploymentStageKind> = {
  internship: 'probation',
  official: 'resigned',
  probation: 'official',
  resigned: 'official',
};

function add() {
  const last = rows.value.at(-1);
  rows.value.push({
    id: `new-${Date.now()}`,
    stage: last ? NEXT[last.stage] : 'probation',
    startedOn: '',
  });
}

function save() {
  if (rows.value.length === 0) {
    message.error('Hồ sơ cần ít nhất một giai đoạn làm việc.');
    return;
  }
  if (rows.value.some((item) => !item.startedOn)) {
    message.error('Chọn ngày bắt đầu cho từng giai đoạn.');
    return;
  }
  if (
    new Set(rows.value.map((item) => item.startedOn)).size !== rows.value.length
  ) {
    message.error('Hai giai đoạn không được trùng ngày bắt đầu.');
    return;
  }
  saveStages(props.userId, rows.value);
  message.success('Đã cập nhật giai đoạn làm việc.');
  visible.value = false;
  emit('saved');
}
</script>

<template>
  <Modal
    v-model:open="visible"
    title="Giai đoạn làm việc"
    width="600px"
    ok-text="Lưu"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Alert
      class="mb-4"
      show-icon
      type="info"
      message="Từ ngày bắt đầu Nghỉ việc, tài khoản chỉ còn quyền xem. Nhân sự quay lại làm: thêm giai đoạn mới vào hồ sơ này, không tạo hồ sơ khác."
    />
    <div
      v-for="(row, index) in rows"
      :key="row.id"
      class="mb-2 grid grid-cols-[1fr_1fr_auto] items-center gap-2"
    >
      <Select
        v-model:value="row.stage"
        aria-label="Giai đoạn"
        :options="options"
      />
      <DatePicker
        v-model:value="row.startedOn"
        class="w-full"
        format="DD/MM/YYYY"
        placeholder="Ngày bắt đầu"
        value-format="YYYY-MM-DD"
      />
      <Button
        aria-label="Bỏ giai đoạn"
        danger
        type="text"
        @click="rows.splice(index, 1)"
      >
        <IconifyIcon icon="lucide:trash-2" class="size-4" />
      </Button>
    </div>
    <Button class="mt-1" @click="add">
      <template #icon>
        <IconifyIcon icon="lucide:plus" class="size-4" />
      </template>
      Thêm giai đoạn
    </Button>
  </Modal>
</template>
