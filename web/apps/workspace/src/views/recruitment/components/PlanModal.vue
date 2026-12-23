<script setup lang="ts">
import type {
  Candidate,
  EmployeeDraft,
  PositionGroup,
  ProbationPlan,
} from '../types';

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

import {
  useEmployeeRecords,
  validateIdentity,
} from '#/views/employee-records/store';

import { useRecruitment } from '../store';
import {
  departmentOptions,
  POSITION_GROUPS,
  positionName,
  positionOptions,
  PROBATION_MODES,
  todayText,
} from '../utils';

const props = defineProps<{ candidate: Candidate; open: boolean }>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const { candidates, savePlan } = useRecruitment();
const { nextEmployeeCode } = useEmployeeRecords();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const plan = ref<Partial<ProbationPlan>>({});
const employee = ref<Partial<EmployeeDraft>>({});
const errors = ref<Record<string, string | undefined>>({});

const pastPositions = computed(() =>
  props.candidate.probation.pastPlans.map((item) => item.positionId),
);
/** Hồ sơ nhân sự chưa tạo thì HR bổ sung các trường bắt buộc tại đây. */
const needsEmployee = computed(() => !props.candidate.employeeId);

/** Mã đang giữ chỗ ở các hồ sơ chờ thử việc khác. */
const reserved = computed(() =>
  candidates.value
    .filter((item) => item.id !== props.candidate.id && !item.employeeId)
    .flatMap((item) => item.probation.employee ?? []),
);

function suggestCode() {
  const number = Math.max(
    Number(nextEmployeeCode().slice(2)),
    ...reserved.value.map(
      (item) => Number(item.code.replaceAll(/\D/g, '')) + 1,
    ),
  );
  return `NV${String(number).padStart(3, '0')}`;
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    errors.value = {};
    const current = props.candidate.probation.plan;
    const start = dayjs().add(7, 'day');
    plan.value = current
      ? { ...current }
      : {
          departmentId: props.candidate.departmentId,
          endDate: start.add(59, 'day').format('YYYY-MM-DD'),
          mode: PROBATION_MODES[0],
          positionGroup: 'college',
          positionId: pastPositions.value.includes(props.candidate.positionId)
            ? undefined
            : props.candidate.positionId,
          startDate: start.format('YYYY-MM-DD'),
        };
    employee.value = props.candidate.probation.employee
      ? { ...props.candidate.probation.employee }
      : { code: suggestCode() };
  },
  { immediate: true },
);

const availablePositions = computed(() =>
  positionOptions.map((item) => ({
    ...item,
    disabled: pastPositions.value.includes(item.value),
  })),
);
const groupOptions = (Object.keys(POSITION_GROUPS) as PositionGroup[]).map(
  (value) => ({
    label: `${POSITION_GROUPS[value].label} - tối đa ${POSITION_GROUPS[value].maxDays} ngày`,
    value,
  }),
);
const beforeToday = (date: dayjs.Dayjs) => date.isBefore(dayjs(), 'day');

/** Nhóm 06 ngày tính theo ngày làm việc, các nhóm khác tính theo ngày lịch. */
function countDays(value: ProbationPlan) {
  const start = dayjs(value.startDate);
  const total = dayjs(value.endDate).diff(start, 'day') + 1;
  if (value.positionGroup !== 'other') return total;
  let count = 0;
  for (let index = 0; index < total; index += 1) {
    if (start.add(index, 'day').day() !== 0) count += 1;
  }
  return count;
}

function validate(): Record<string, string | undefined> {
  const value = plan.value;
  const found: Record<string, string | undefined> = {
    positionId: value.positionId ? undefined : 'Chọn vị trí thử việc.',
    startDate: value.startDate ? undefined : 'Chọn ngày bắt đầu.',
  };
  if (value.startDate && value.startDate < todayText())
    found.startDate = 'Ngày bắt đầu không được ở quá khứ.';
  if (!value.endDate) found.endDate = 'Chọn ngày kết thúc.';
  else if (value.startDate && value.endDate < value.startDate)
    found.endDate = 'Ngày kết thúc phải sau ngày bắt đầu.';
  else if (value.startDate && value.positionGroup) {
    const { maxDays } = POSITION_GROUPS[value.positionGroup];
    const days = countDays(value as ProbationPlan);
    if (days > maxDays)
      found.endDate = `Đang là ${days} ngày, vượt mức tối đa ${maxDays} ngày.`;
  }
  if (needsEmployee.value) {
    const draft = employee.value;
    const identity = validateIdentity({
      birthday: draft.birthday ?? '',
      citizenId: draft.citizenId ?? '',
      code: draft.code ?? '',
    });
    Object.assign(found, identity);
    if (!draft.sex) found.sex = 'Chọn giới tính.';
    if (reserved.value.some((item) => item.code === draft.code))
      found.code = 'Mã nhân viên đã dành cho hồ sơ khác.';
    if (reserved.value.some((item) => item.citizenId === draft.citizenId))
      found.citizenId = 'CCCD đã có ở hồ sơ khác.';
  }
  return found;
}

function save() {
  errors.value = validate();
  if (Object.values(errors.value).some(Boolean)) {
    message.error('Kiểm tra lại các trường được đánh dấu.');
    return;
  }
  savePlan(
    props.candidate.id,
    plan.value as ProbationPlan,
    needsEmployee.value ? (employee.value as EmployeeDraft) : undefined,
  );
  message.success('Đã cập nhật lịch thử việc.');
  visible.value = false;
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
    :title="`Lịch thử việc - ${candidate.name}`"
    width="760px"
    ok-text="Lưu lịch"
    cancel-text="Hủy"
    destroy-on-close
    @ok="save"
  >
    <Alert
      v-if="pastPositions.length > 0"
      class="mb-4"
      show-icon
      type="warning"
      :message="`Đã thử việc: ${pastPositions.map((id) => positionName(id)).join(', ')}. Mỗi vị trí chỉ thử việc một lần.`"
    />
    <Form layout="vertical" class="grid grid-cols-1 gap-x-4 md:grid-cols-2">
      <Form.Item label="Bộ phận" required>
        <Select
          v-model:value="plan.departmentId"
          :options="departmentOptions"
        />
      </Form.Item>
      <Form.Item label="Vị trí thử việc" required v-bind="item('positionId')">
        <Select v-model:value="plan.positionId" :options="availablePositions" />
      </Form.Item>
      <Form.Item class="md:col-span-2" label="Nhóm vị trí" required>
        <Select v-model:value="plan.positionGroup" :options="groupOptions" />
      </Form.Item>
      <Form.Item label="Ngày bắt đầu" required v-bind="item('startDate')">
        <DatePicker
          v-model:value="plan.startDate"
          class="w-full"
          format="DD/MM/YYYY"
          :disabled-date="beforeToday"
          value-format="YYYY-MM-DD"
        />
      </Form.Item>
      <Form.Item label="Ngày kết thúc" required v-bind="item('endDate')">
        <DatePicker
          v-model:value="plan.endDate"
          class="w-full"
          format="DD/MM/YYYY"
          :disabled-date="beforeToday"
          value-format="YYYY-MM-DD"
        />
      </Form.Item>
      <Form.Item class="md:col-span-2" label="Chế độ thử việc" required>
        <Select
          v-model:value="plan.mode"
          :options="PROBATION_MODES.map((value) => ({ label: value, value }))"
        />
      </Form.Item>
      <template v-if="needsEmployee">
        <h3
          class="m-0 mb-1 border-t border-border pt-3 text-sm font-semibold md:col-span-2"
        >
          Thông tin để tạo hồ sơ nhân sự
        </h3>
        <p class="mb-3 mt-0 text-xs text-muted-foreground md:col-span-2">
          Hồ sơ nhân sự và tài khoản được tạo vào ngày bắt đầu thử việc.
        </p>
        <Form.Item label="Mã nhân viên" required v-bind="item('code')">
          <Input v-model:value="employee.code" />
        </Form.Item>
        <Form.Item label="Số CCCD" required v-bind="item('citizenId')">
          <Input v-model:value="employee.citizenId" />
        </Form.Item>
        <Form.Item label="Ngày sinh" required v-bind="item('birthday')">
          <DatePicker
            v-model:value="employee.birthday"
            class="w-full"
            format="DD/MM/YYYY"
            value-format="YYYY-MM-DD"
          />
        </Form.Item>
        <Form.Item label="Giới tính" required v-bind="item('sex')">
          <Select
            v-model:value="employee.sex"
            :options="[
              { label: 'Nam', value: 'male' },
              { label: 'Nữ', value: 'female' },
            ]"
          />
        </Form.Item>
      </template>
    </Form>
  </Modal>
</template>
