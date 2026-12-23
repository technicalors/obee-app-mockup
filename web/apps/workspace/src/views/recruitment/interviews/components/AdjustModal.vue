<script setup lang="ts">
import type { InterviewSession } from '../../types';

import { computed, ref, watch } from 'vue';

import {
  Checkbox,
  DatePicker,
  Form,
  Input,
  message,
  Modal,
  TimePicker,
} from 'ant-design-vue';

import { useRecruitment } from '../../store';

const props = defineProps<{ open: boolean; session: InterviewSession }>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const { adjustSession, candidateById } = useRecruitment();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const date = ref('');
const location = ref('');
const reason = ref('');
const agreed = ref(false);
const slots = ref<Array<{ candidateId: string; end: string; start: string }>>(
  [],
);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    date.value = props.session.date;
    location.value = props.session.location;
    reason.value = '';
    agreed.value = false;
    slots.value = props.session.slots
      .filter((item) => !item.closed)
      .map(({ candidateId, end, start }) => ({ candidateId, end, start }));
  },
  { immediate: true },
);

function save() {
  if (!date.value || !location.value.trim() || !reason.value.trim()) {
    message.error('Nhập đủ ngày, địa điểm và lý do điều chỉnh.');
    return;
  }
  const sorted = slots.value.toSorted((a, b) => a.start.localeCompare(b.start));
  if (
    sorted.some(
      (item, index) =>
        !item.start ||
        !item.end ||
        item.end <= item.start ||
        (index > 0 && item.start < (sorted[index - 1]?.end ?? '')),
    )
  ) {
    message.error('Khung giờ chưa hợp lệ hoặc bị chồng nhau.');
    return;
  }
  if (!agreed.value) {
    message.error('Cần thống nhất với ứng viên và nhân sự chủ chốt trước.');
    return;
  }
  adjustSession(
    props.session.id,
    { date: date.value, location: location.value.trim(), slots: slots.value },
    reason.value.trim(),
  );
  message.success('Đã điều chỉnh lịch và thông báo các bên liên quan.');
  visible.value = false;
}
</script>

<template>
  <Modal
    v-model:open="visible"
    title="Điều chỉnh lịch phỏng vấn"
    width="600px"
    ok-text="Lưu điều chỉnh"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Form layout="vertical">
      <div class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
        <Form.Item label="Ngày phỏng vấn" required>
          <DatePicker
            v-model:value="date"
            class="w-full"
            format="DD/MM/YYYY"
            value-format="YYYY-MM-DD"
          />
        </Form.Item>
        <Form.Item label="Địa điểm" required>
          <Input v-model:value="location" />
        </Form.Item>
      </div>
      <Form.Item label="Khung giờ" required>
        <div
          v-for="slot in slots"
          :key="slot.candidateId"
          class="mb-2 grid grid-cols-[1fr_110px_110px] items-center gap-2"
        >
          <span class="text-sm">{{
            candidateById(slot.candidateId)?.name
          }}</span>
          <TimePicker
            v-model:value="slot.start"
            aria-label="Giờ bắt đầu"
            format="HH:mm"
            :minute-step="15"
            value-format="HH:mm"
          />
          <TimePicker
            v-model:value="slot.end"
            aria-label="Giờ kết thúc"
            format="HH:mm"
            :minute-step="15"
            value-format="HH:mm"
          />
        </div>
      </Form.Item>
      <Form.Item label="Lý do điều chỉnh" required>
        <Input.TextArea v-model:value="reason" :rows="2" />
      </Form.Item>
      <Checkbox v-model:checked="agreed">
        Đã thống nhất với ứng viên và nhân sự chủ chốt
      </Checkbox>
    </Form>
  </Modal>
</template>
