<script setup lang="ts">
import type { Candidate } from '../../types';

import { computed, ref, watch } from 'vue';

import { Alert, Form, message, Modal, Select } from 'ant-design-vue';

import { useRecruitment } from '../../store';
import { departmentOptions, positionOptions } from '../../utils';

const props = defineProps<{
  candidate: Candidate;
  open: boolean;
  sessionId: string;
}>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const { transferCandidate } = useRecruitment();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const departmentId = ref<string>();
const positionId = ref<string>();

watch(
  () => props.open,
  () => {
    departmentId.value = undefined;
    positionId.value = undefined;
  },
);

function save() {
  if (!departmentId.value || !positionId.value) {
    message.error('Chọn phòng ban và vị trí mới.');
    return;
  }
  transferCandidate(
    props.sessionId,
    props.candidate.id,
    departmentId.value,
    positionId.value,
  );
  message.success('Đã chuyển phòng ban. Hồ sơ trở lại Chờ lịch PV.');
  visible.value = false;
}
</script>

<template>
  <Modal
    v-model:open="visible"
    :title="`Chuyển phòng ban phỏng vấn - ${candidate.name}`"
    width="520px"
    ok-text="Chuyển"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Alert
      class="mb-4"
      show-icon
      type="info"
      message="Dùng khi ứng viên đồng ý phỏng vấn tại phòng ban khác. Đánh giá của phòng ban hiện tại vẫn được gửi và lưu."
    />
    <Form layout="vertical">
      <Form.Item label="Phòng ban mới" required>
        <Select
          v-model:value="departmentId"
          :options="
            departmentOptions.filter(
              (item) => item.value !== candidate.departmentId,
            )
          "
        />
      </Form.Item>
      <Form.Item label="Vị trí" required>
        <Select v-model:value="positionId" :options="positionOptions" />
      </Form.Item>
    </Form>
  </Modal>
</template>
