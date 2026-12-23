<script setup lang="ts">
import type { Candidate } from '../types';

import { computed, ref } from 'vue';

import { Button, Input, Select, Table, Tag } from 'ant-design-vue';

import FilterField from '#/views/purchasing/components/FilterField.vue';
import ListShell from '#/views/purchasing/components/ListShell.vue';

import CandidateDetailModal from '../components/CandidateDetailModal.vue';
import { syncClock, useRecruitment } from '../store';
import {
  CANDIDATE_STATUS,
  dateText,
  daysLeft,
  departmentOf,
  departmentOptions,
  positionName,
  PROBATION_STATUSES,
} from '../utils';

const { candidates } = useRecruitment();
syncClock();

const defaults = { department: 'all', keyword: '', status: 'all' };
const filters = ref({ ...defaults });
const applied = ref({ ...defaults });
const activeFilterCount = computed(
  () =>
    Number(Boolean(applied.value.keyword.trim())) +
    Number(applied.value.department !== 'all') +
    Number(applied.value.status !== 'all'),
);

const all = computed(() =>
  candidates.value.filter((item) => PROBATION_STATUSES.includes(item.status)),
);
/** BR-HR-PRO-15: còn 07 ngày thì nhắc Trưởng bộ phận đánh giá. */
function isDue(item: Candidate) {
  return item.status === 'probation' && (daysLeft(item) ?? 99) <= 7;
}
const summary = computed(() => [
  {
    label: 'Đang thử việc',
    value: all.value.filter((item) => item.status === 'probation').length,
  },
  { label: 'Đến hạn đánh giá', value: all.value.filter(isDue).length },
  {
    label: 'Cần HR cập nhật lịch',
    value: all.value.filter(
      (item) =>
        ['wait_probation', 'wait_replan'].includes(item.status) &&
        !item.probation.plan,
    ).length,
  },
  {
    label: 'Chờ xác nhận chính thức',
    value: all.value.filter((item) => item.status === 'wait_official_confirm')
      .length,
  },
]);

const departmentIdOf = (item: Candidate) =>
  item.probation.plan?.departmentId ?? item.departmentId;

const rows = computed(() => {
  const { department, keyword, status } = applied.value;
  const q = keyword.trim().toLowerCase();
  return all.value.filter(
    (item) =>
      (department === 'all' || departmentIdOf(item) === department) &&
      (status === 'all' || item.status === status) &&
      (!q || `${item.code} ${item.name}`.toLowerCase().includes(q)),
  );
});

const detailOpen = ref(false);
const selectedId = ref('');
function open(id: string) {
  selectedId.value = id;
  detailOpen.value = true;
}

const columns = [
  {
    align: 'center' as const,
    customRender: ({ index }: { index: number }) => index + 1,
    key: 'index',
    title: 'STT',
    width: 55,
  },
  { key: 'name', title: 'Nhân sự', width: 200 },
  { key: 'position', title: 'Vị trí thử việc', width: 230 },
  { key: 'time', title: 'Thời gian thử việc', width: 200 },
  { key: 'left', title: 'Còn lại', width: 130 },
  { key: 'status', title: 'Trạng thái', width: 210 },
  {
    align: 'center' as const,
    fixed: 'right' as const,
    key: 'actions',
    title: 'Thao tác',
    width: 90,
  },
];
</script>

<template>
  <ListShell
    title="Thử việc"
    description="Lịch thử việc, đánh giá và chuyển nhân viên chính thức"
    filter-title="Bộ lọc thử việc"
    :active-filter-count="activeFilterCount"
    @apply="applied = { ...filters }"
    @reset="
      filters = { ...defaults };
      applied = { ...defaults };
    "
  >
    <template #filters>
      <FilterField label="Từ khóa">
        <Input
          v-model:value="filters.keyword"
          allow-clear
          placeholder="Mã hồ sơ, họ tên..."
        />
      </FilterField>
      <FilterField label="Trạng thái">
        <Select
          v-model:value="filters.status"
          class="w-full"
          :options="[
            { label: 'Tất cả', value: 'all' },
            ...PROBATION_STATUSES.map((value) => ({
              label: CANDIDATE_STATUS[value].text,
              value,
            })),
          ]"
        />
      </FilterField>
      <FilterField label="Bộ phận">
        <Select
          v-model:value="filters.department"
          class="w-full"
          :options="[{ label: 'Tất cả', value: 'all' }, ...departmentOptions]"
        />
      </FilterField>
    </template>
    <template #summary>
      <dl
        class="m-0 grid shrink-0 grid-cols-2 border-b border-border md:grid-cols-4"
      >
        <div
          v-for="item in summary"
          :key="item.label"
          class="border-border px-4 py-2.5 md:border-r md:last:border-r-0"
        >
          <dt class="text-xs text-muted-foreground">{{ item.label }}</dt>
          <dd class="m-0 text-lg font-semibold">{{ item.value }}</dd>
        </div>
      </dl>
    </template>

    <Table
      bordered
      :columns="columns"
      :data-source="rows"
      :pagination="{
        pageSize: 15,
        showTotal: (total: number) => `Tổng ${total} hồ sơ`,
        class: '!px-4 !py-2.5 !m-0 border-t border-border',
      }"
      row-key="id"
      :scroll="{ x: 1115, y: 'calc(100vh - 340px)' }"
      size="small"
    >
      <template #bodyCell="{ column, record }">
        <div v-if="column.key === 'name'" class="flex flex-col">
          <a class="font-medium text-primary" @click="open(record.id)">
            {{ record.name }}
          </a>
          <span class="font-mono text-xs text-muted-foreground">
            {{ record.code }}
          </span>
        </div>
        <div v-else-if="column.key === 'position'" class="flex flex-col">
          <span>{{
            positionName(record.probation.plan?.positionId ?? record.positionId)
          }}</span>
          <span class="text-xs text-muted-foreground">
            {{ departmentOf(departmentIdOf(record as Candidate)).name }}
          </span>
        </div>
        <template v-else-if="column.key === 'time'">
          <span v-if="record.probation.plan">
            {{ dateText(record.probation.plan.startDate) }} -
            {{ dateText(record.probation.plan.endDate) }}
          </span>
          <span v-else class="text-orange-600">Chưa có lịch</span>
        </template>
        <template v-else-if="column.key === 'left'">
          <span
            v-if="record.status === 'probation'"
            :class="
              isDue(record as Candidate) ? 'font-semibold text-orange-600' : ''
            "
          >
            {{
              daysLeft(record as Candidate)! >= 0
                ? `${daysLeft(record as Candidate)} ngày`
                : `Quá ${-daysLeft(record as Candidate)!} ngày`
            }}
          </span>
          <span v-else>-</span>
        </template>
        <Tag
          v-else-if="column.key === 'status'"
          class="m-0"
          :color="CANDIDATE_STATUS[(record as Candidate).status].color"
        >
          {{ CANDIDATE_STATUS[(record as Candidate).status].text }}
        </Tag>
        <Button
          v-else-if="column.key === 'actions'"
          ghost
          size="small"
          type="primary"
          @click="open(record.id)"
        >
          Xem
        </Button>
      </template>
    </Table>

    <CandidateDetailModal
      :id="selectedId"
      v-model:open="detailOpen"
      mode="hr"
    />
  </ListShell>
</template>
