<script setup lang="ts">
import type { RecordEntry, SectionKey } from '../types';

import { computed, ref, watch } from 'vue';

import {
  Alert,
  DatePicker,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import { mockOrganizations, mockPositions } from '#/mocks/data';

import { SECTION_LABELS, useEmployeeRecords } from '../store';

const props = defineProps<{
  entry: null | RecordEntry;
  open: boolean;
  section: SectionKey;
  userId: string;
}>();
const emit = defineEmits<{ saved: []; 'update:open': [value: boolean] }>();

const { saveEntry } = useEmployeeRecords();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});

const form = ref<RecordEntry>({ date: '', id: '' });

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = props.entry
      ? { ...props.entry }
      : {
          date: dayjs().format('YYYY-MM-DD'),
          id: '',
          year: props.section === 'hr-notes' ? dayjs().year() : undefined,
        };
  },
  { immediate: true },
);

const title = computed(
  () =>
    `${props.entry ? 'Sửa' : 'Thêm'} ${SECTION_LABELS[props.section].toLowerCase()}`,
);
const organizationOptions = mockOrganizations.map((item) => ({
  label: item.name,
  value: item.id,
}));
const positionOptions = mockPositions.map((item) => ({
  label: item.name,
  value: item.id,
}));
const isFuture = computed(() => form.value.date > dayjs().format('YYYY-MM-DD'));

function missing(): boolean {
  const value = form.value;
  if (!value.date) return true;
  switch (props.section) {
    case 'achievements': {
      return !value.award?.trim();
    }
    case 'hr-notes': {
      return !value.content?.trim() || !value.year;
    }
    case 'work-history': {
      return !value.organizationId || !value.positionId;
    }
    default: {
      return !value.content?.trim();
    }
  }
}

function save() {
  if (missing()) {
    message.error('Nhập đủ các trường bắt buộc.');
    return;
  }
  saveEntry(props.userId, props.section, form.value);
  message.success('Đã lưu. Thay đổi được ghi vào lịch sử hồ sơ.');
  visible.value = false;
  emit('saved');
}
</script>

<template>
  <Modal
    v-model:open="visible"
    :title="title"
    width="560px"
    ok-text="Lưu"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Form layout="vertical">
      <Form.Item
        :label="section === 'work-history' ? 'Ngày hiệu lực' : 'Ngày tháng'"
        required
      >
        <DatePicker
          v-model:value="form.date"
          class="w-full"
          format="DD/MM/YYYY"
          value-format="YYYY-MM-DD"
        />
      </Form.Item>
      <template v-if="section === 'work-history'">
        <Form.Item label="Bộ phận" required>
          <Select
            v-model:value="form.organizationId"
            :options="organizationOptions"
            option-filter-prop="label"
            show-search
          />
        </Form.Item>
        <Form.Item label="Chức vụ" required>
          <Select
            v-model:value="form.positionId"
            :options="positionOptions"
            option-filter-prop="label"
            show-search
          />
        </Form.Item>
        <Alert
          class="mb-4"
          show-icon
          type="info"
          :message="
            isFuture
              ? 'Bộ phận, chức vụ hiện tại sẽ đổi khi đến ngày hiệu lực.'
              : 'Bộ phận, chức vụ hiện tại lấy theo dòng có ngày hiệu lực mới nhất.'
          "
        />
      </template>
      <Form.Item v-if="section === 'hr-notes'" label="Năm quản trị" required>
        <InputNumber
          v-model:value="form.year"
          class="w-full"
          :max="2100"
          :min="2000"
        />
      </Form.Item>
      <Form.Item
        v-if="section === 'education-history' || section === 'hr-notes'"
        label="Nội dung"
        required
      >
        <Input.TextArea v-model:value="form.content" :rows="3" />
      </Form.Item>
      <Form.Item v-if="section === 'education-history'" label="Trình độ">
        <Input v-model:value="form.level" />
      </Form.Item>
      <Form.Item v-if="section === 'achievements'" label="Khen thưởng" required>
        <Input v-model:value="form.award" />
      </Form.Item>
      <Form.Item label="Ghi chú">
        <Input v-model:value="form.note" />
      </Form.Item>
    </Form>
  </Modal>
</template>
