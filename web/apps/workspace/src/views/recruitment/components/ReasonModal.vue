<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { DatePicker, Form, Input, message, Modal } from 'ant-design-vue';

const props = defineProps<{
  danger?: boolean;
  /** Có giá trị thì bắt buộc nhập thêm một ngày. */
  dateLabel?: string;
  hideReason?: boolean;
  okText: string;
  open: boolean;
  title: string;
}>();
const emit = defineEmits<{
  submit: [reason: string, date: string];
  'update:open': [value: boolean];
}>();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const reason = ref('');
const date = ref('');

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    reason.value = '';
    date.value = '';
  },
);

function submit() {
  if (props.dateLabel && !date.value) {
    message.error(`Chọn ${props.dateLabel.toLowerCase()}.`);
    return;
  }
  if (!props.hideReason && !reason.value.trim()) {
    message.error('Nhập lý do.');
    return;
  }
  visible.value = false;
  emit('submit', reason.value.trim(), date.value);
}
</script>

<template>
  <Modal
    v-model:open="visible"
    :title="title"
    width="480px"
    :ok-text="okText"
    cancel-text="Hủy"
    :ok-button-props="{ danger }"
    destroy-on-close
    @ok="submit"
  >
    <Form layout="vertical">
      <Form.Item v-if="dateLabel" :label="dateLabel" required>
        <DatePicker
          v-model:value="date"
          class="w-full"
          format="DD/MM/YYYY"
          value-format="YYYY-MM-DD"
        />
      </Form.Item>
      <Form.Item v-if="!hideReason" label="Lý do" required>
        <Input.TextArea v-model:value="reason" :rows="3" />
      </Form.Item>
    </Form>
  </Modal>
</template>
