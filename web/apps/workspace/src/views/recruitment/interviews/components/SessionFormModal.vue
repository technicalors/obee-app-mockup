<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import {
  Alert,
  DatePicker,
  Form,
  Input,
  message,
  Modal,
  Select,
  TimePicker,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { required } from '#/views/employee-records/utils';

import { useRecruitment } from '../../store';
import {
  departmentOf,
  departmentOptions,
  INTERVIEWERS,
  nowText,
  positionName,
} from '../../utils';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const { candidates, createSession } = useRecruitment();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});

interface SlotRow {
  candidateId: string;
  end: string;
  start: string;
}

const departmentId = ref('');
const date = ref('');
const deadline = ref('');
const location = ref('');
const slots = ref<SlotRow[]>([]);
const memberNames = ref<string[]>([]);
const keyNames = ref<string[]>([]);

const waiting = computed(() =>
  candidates.value.filter(
    (item) =>
      item.status === 'wait_schedule' &&
      item.departmentId === departmentId.value,
  ),
);

function chooseDepartment() {
  slots.value = [];
  memberNames.value = [departmentOf(departmentId.value).head];
  keyNames.value = [...memberNames.value];
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    departmentId.value =
      candidates.value.find((item) => item.status === 'wait_schedule')
        ?.departmentId ?? required(departmentOptions[0]).value;
    date.value = dayjs().add(4, 'day').format('YYYY-MM-DD');
    deadline.value = dayjs().add(2, 'day').format('YYYY-MM-DD 17:00');
    location.value = '';
    chooseDepartment();
  },
  { immediate: true },
);

watch(memberNames, (names) => {
  keyNames.value = keyNames.value.filter((item) => names.includes(item));
});

/** Mỗi ứng viên có khung giờ riêng, mặc định nối tiếp nhau 45 phút. */
const selectedIds = computed({
  get: () => slots.value.map((item) => item.candidateId),
  set: (ids) => {
    slots.value = ids.map((candidateId, index) => {
      const existing = slots.value.find(
        (item) => item.candidateId === candidateId,
      );
      const start = dayjs('2000-01-01 09:00').add(index, 'hour');
      return (
        existing ?? {
          candidateId,
          end: start.add(45, 'minute').format('HH:mm'),
          start: start.format('HH:mm'),
        }
      );
    });
  },
});

function errorText(): null | string {
  if (slots.value.length === 0) return 'Chọn ít nhất một ứng viên.';
  if (!date.value || !deadline.value || !location.value.trim())
    return 'Nhập đủ ngày, hạn xác nhận và địa điểm.';
  if (keyNames.value.length === 0) return 'Chọn ít nhất một nhân sự chủ chốt.';
  if (slots.value.some((item) => !item.start || !item.end))
    return 'Nhập khung giờ cho từng ứng viên.';
  if (slots.value.some((item) => item.end <= item.start))
    return 'Giờ kết thúc phải sau giờ bắt đầu.';
  const sorted = slots.value.toSorted((a, b) => a.start.localeCompare(b.start));
  if (
    sorted.some(
      (item, index) => index > 0 && item.start < (sorted[index - 1]?.end ?? ''),
    )
  )
    return 'Khung giờ của các ứng viên bị chồng nhau.';
  if (deadline.value <= nowText()) return 'Hạn xác nhận phải sau hiện tại.';
  if (deadline.value >= `${date.value} ${sorted[0]?.start}`)
    return 'Hạn xác nhận phải trước giờ phỏng vấn đầu tiên.';
  return null;
}

function save() {
  const error = errorText();
  if (error) {
    message.error(error);
    return;
  }
  const code = createSession({
    date: date.value,
    deadline: deadline.value,
    departmentId: departmentId.value,
    location: location.value.trim(),
    members: memberNames.value.map((name) => ({
      key: keyNames.value.includes(name),
      name,
    })),
    slots: slots.value,
  });
  message.success(`Đã tạo ${code} và gửi yêu cầu xác nhận tham gia.`);
  visible.value = false;
}

function labelOf(id: string) {
  const item = required(
    candidates.value.find((candidate) => candidate.id === id),
  );
  return `${item.name} - ${positionName(item.positionId)}`;
}
</script>

<template>
  <Modal
    v-model:open="visible"
    title="Tạo lịch phỏng vấn"
    width="760px"
    ok-text="Tạo và gửi yêu cầu xác nhận"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Form layout="vertical" class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
      <Form.Item class="md:col-span-2" label="Bộ phận" required>
        <Select
          v-model:value="departmentId"
          :options="departmentOptions"
          @change="chooseDepartment"
        />
      </Form.Item>
      <Form.Item label="Ngày phỏng vấn" required>
        <DatePicker
          v-model:value="date"
          class="w-full"
          format="DD/MM/YYYY"
          value-format="YYYY-MM-DD"
        />
      </Form.Item>
      <Form.Item label="Hạn xác nhận tham gia" required>
        <DatePicker
          v-model:value="deadline"
          class="w-full"
          format="DD/MM/YYYY HH:mm"
          :show-time="{ format: 'HH:mm' }"
          value-format="YYYY-MM-DD HH:mm"
        />
      </Form.Item>
      <Form.Item class="md:col-span-2" label="Địa điểm" required>
        <Input v-model:value="location" placeholder="Phòng họp A1" />
      </Form.Item>
      <Form.Item class="md:col-span-2" label="Ứng viên" required>
        <Alert
          v-if="waiting.length === 0"
          show-icon
          type="info"
          message="Bộ phận này chưa có ứng viên chờ lập lịch."
        />
        <Select
          v-else
          v-model:value="selectedIds"
          mode="multiple"
          :options="
            waiting.map((item) => ({ label: labelOf(item.id), value: item.id }))
          "
          placeholder="Chọn ứng viên đang chờ lịch"
        />
        <div
          v-for="slot in slots"
          :key="slot.candidateId"
          class="mt-2 grid grid-cols-[1fr_110px_110px] items-center gap-2"
        >
          <span class="truncate text-sm">{{ labelOf(slot.candidateId) }}</span>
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
      <Form.Item class="md:col-span-2" label="Thành viên phỏng vấn" required>
        <Select
          v-model:value="memberNames"
          mode="multiple"
          :options="INTERVIEWERS.map((value) => ({ label: value, value }))"
        />
      </Form.Item>
      <Form.Item
        class="md:col-span-2"
        extra="Kế hoạch phỏng vấn được tạo khi tất cả nhân sự chủ chốt xác nhận tham gia."
        label="Nhân sự chủ chốt"
        required
      >
        <Select
          v-model:value="keyNames"
          mode="multiple"
          :options="memberNames.map((value) => ({ label: value, value }))"
        />
      </Form.Item>
    </Form>
  </Modal>
</template>
