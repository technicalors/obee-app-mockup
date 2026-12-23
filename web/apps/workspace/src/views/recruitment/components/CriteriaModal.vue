<script setup lang="ts">
import type { Candidate, Criterion } from '../types';

import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  Alert,
  Button,
  Input,
  InputNumber,
  message,
  Modal,
} from 'ant-design-vue';

import { useRecruitment } from '../store';

const props = defineProps<{ candidate: Candidate; open: boolean }>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const { createSheetForm } = useRecruitment();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const rows = ref<Criterion[]>([]);
const total = computed(() =>
  rows.value.reduce((sum, item) => sum + (item.weight || 0), 0),
);
const isNew = computed(() => props.candidate.status === 'approved');

watch(
  () => props.open,
  (open) => {
    if (open)
      rows.value = props.candidate.criteria.map((item) => ({ ...item }));
  },
  { immediate: true },
);

function save() {
  if (rows.value.some((item) => !item.name.trim())) {
    message.error('Nhập tên cho từng tiêu chí.');
    return;
  }
  if (total.value !== 100) {
    message.error('Tổng trọng số phải bằng 100%.');
    return;
  }
  const created = isNew.value;
  createSheetForm(props.candidate.id, rows.value);
  message.success(
    created
      ? 'Đã tạo phiếu phỏng vấn. Hồ sơ chuyển sang Chờ lịch PV.'
      : 'Đã cập nhật phiếu phỏng vấn.',
  );
  visible.value = false;
}
</script>

<template>
  <Modal
    v-model:open="visible"
    :title="isNew ? 'Tạo phiếu phỏng vấn' : 'Phiếu phỏng vấn'"
    width="600px"
    ok-text="Lưu phiếu"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Alert
      class="mb-4"
      show-icon
      type="info"
      :message="
        isNew
          ? `Dùng khi ${candidate.name} đã xác nhận tham gia phỏng vấn. Mẫu tiêu chí lấy theo khối của bộ phận.`
          : 'Thay đổi áp dụng cho các phiếu chưa được thành viên phỏng vấn nhập.'
      "
    />
    <div
      v-for="(row, index) in rows"
      :key="row.id"
      class="mb-2 grid grid-cols-[1fr_120px_auto] items-center gap-2"
    >
      <Input v-model:value="row.name" aria-label="Tiêu chí" />
      <InputNumber
        v-model:value="row.weight"
        addon-after="%"
        aria-label="Trọng số"
        :max="100"
        :min="0"
      />
      <Button
        aria-label="Bỏ tiêu chí"
        danger
        type="text"
        @click="rows.splice(index, 1)"
      >
        <IconifyIcon icon="lucide:trash-2" class="size-4" />
      </Button>
    </div>
    <div class="flex items-center justify-between">
      <Button @click="rows.push({ id: `c${Date.now()}`, name: '', weight: 0 })">
        <template #icon>
          <IconifyIcon icon="lucide:plus" class="size-4" />
        </template>
        Thêm tiêu chí
      </Button>
      <span :class="total === 100 ? '' : 'font-semibold text-red-500'">
        Tổng trọng số: {{ total }}%
      </span>
    </div>
  </Modal>
</template>
