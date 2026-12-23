<script setup lang="ts">
import type { Candidate, CandidateStatus } from '../types';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Button, Input, Select, Table, Tag } from 'ant-design-vue';

import FilterField from '#/views/purchasing/components/FilterField.vue';
import ListShell from '#/views/purchasing/components/ListShell.vue';

import CandidateDetailModal from '../components/CandidateDetailModal.vue';
import CandidateFormModal from '../components/CandidateFormModal.vue';
import { syncClock, useRecruitment } from '../store';
import {
  CANDIDATE_STATUS,
  dateTimeText,
  departmentOf,
  departmentOptions,
  positionName,
  SOURCES,
} from '../utils';

const { candidates, scoreOf } = useRecruitment();
syncClock();

const defaults = {
  department: 'all',
  keyword: '',
  source: 'all',
  status: 'all',
};
const filters = ref({ ...defaults });
const applied = ref({ ...defaults });

const activeFilterCount = computed(
  () =>
    Number(Boolean(applied.value.keyword.trim())) +
    Number(applied.value.department !== 'all') +
    Number(applied.value.source !== 'all') +
    Number(applied.value.status !== 'all'),
);

const rows = computed(() => {
  const { department, keyword, source, status } = applied.value;
  const q = keyword.trim().toLowerCase();
  return candidates.value.filter(
    (item) =>
      (department === 'all' || item.departmentId === department) &&
      (source === 'all' || item.source === source) &&
      (status === 'all' || item.status === status) &&
      (!q ||
        [item.code, item.name, item.phone, item.email]
          .join(' ')
          .toLowerCase()
          .includes(q)),
  );
});

const createOpen = ref(false);
const detailOpen = ref(false);
const selectedId = ref('');

function open(id: string) {
  selectedId.value = id;
  detailOpen.value = true;
}

const withAll = (options: Array<{ label: string; value: string }>) => [
  { label: 'Tất cả', value: 'all' },
  ...options,
];
const statusOptions = withAll(
  (Object.keys(CANDIDATE_STATUS) as CandidateStatus[]).map((value) => ({
    label: CANDIDATE_STATUS[value].text,
    value,
  })),
);

const columns = [
  {
    align: 'center' as const,
    customRender: ({ index }: { index: number }) => index + 1,
    key: 'index',
    title: 'STT',
    width: 55,
  },
  { key: 'code', title: 'Mã hồ sơ', width: 145 },
  { key: 'name', title: 'Ứng viên', width: 210 },
  { key: 'position', title: 'Vị trí ứng tuyển', width: 230 },
  { dataIndex: 'source', key: 'source', title: 'Nguồn', width: 150 },
  { key: 'status', title: 'Trạng thái', width: 200 },
  { align: 'right' as const, key: 'score', title: 'Điểm PV', width: 90 },
  {
    customRender: ({ text }: { text: string }) => dateTimeText(text),
    dataIndex: 'createdAt',
    key: 'createdAt',
    title: 'Ngày tạo',
    width: 150,
  },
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
    title="Hồ sơ ứng viên"
    description="Tiếp nhận, sàng lọc và theo dõi ứng viên qua các bước tuyển dụng"
    filter-title="Bộ lọc ứng viên"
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
          placeholder="Mã, họ tên, điện thoại, email..."
        />
      </FilterField>
      <FilterField label="Trạng thái">
        <Select
          v-model:value="filters.status"
          class="w-full"
          option-filter-prop="label"
          :options="statusOptions"
          show-search
        />
      </FilterField>
      <FilterField label="Bộ phận ứng tuyển">
        <Select
          v-model:value="filters.department"
          class="w-full"
          :options="withAll(departmentOptions)"
        />
      </FilterField>
      <FilterField label="Nguồn ứng viên">
        <Select
          v-model:value="filters.source"
          class="w-full"
          :options="withAll(SOURCES.map((value) => ({ label: value, value })))"
        />
      </FilterField>
    </template>
    <template #actions>
      <Button type="primary" @click="createOpen = true">
        <template #icon>
          <IconifyIcon icon="lucide:plus" class="size-4" />
        </template>
        Thêm ứng viên
      </Button>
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
      :scroll="{ x: 1310, y: 'calc(100vh - 275px)' }"
      size="small"
    >
      <template #bodyCell="{ column, record }">
        <a
          v-if="column.key === 'code'"
          class="font-mono font-semibold text-primary hover:underline"
          @click="open(record.id)"
        >
          {{ record.code }}
        </a>
        <div v-else-if="column.key === 'name'" class="flex flex-col">
          <span class="font-medium">{{ record.name }}</span>
          <span class="text-xs text-muted-foreground">{{ record.phone }}</span>
        </div>
        <div v-else-if="column.key === 'position'" class="flex flex-col">
          <span>{{ positionName(record.positionId) }}</span>
          <span class="text-xs text-muted-foreground">
            {{ departmentOf(record.departmentId).name }}
          </span>
        </div>
        <Tag
          v-else-if="column.key === 'status'"
          class="m-0"
          :color="CANDIDATE_STATUS[(record as Candidate).status].color"
        >
          {{ CANDIDATE_STATUS[(record as Candidate).status].text }}
        </Tag>
        <template v-else-if="column.key === 'score'">
          {{ scoreOf(record as Candidate) ?? '-' }}
        </template>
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

    <CandidateFormModal v-model:open="createOpen" :candidate="null" />
    <CandidateDetailModal
      :id="selectedId"
      v-model:open="detailOpen"
      mode="hr"
    />
  </ListShell>
</template>
