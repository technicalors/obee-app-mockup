<script setup lang="ts">
import type { InterviewSession, SessionStatus } from '../types';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Alert, Button, Input, Select, Table, Tag } from 'ant-design-vue';

import FilterField from '#/views/purchasing/components/FilterField.vue';
import ListShell from '#/views/purchasing/components/ListShell.vue';

import { syncClock, useRecruitment } from '../store';
import {
  dateText,
  departmentOf,
  departmentOptions,
  SESSION_STATUS,
} from '../utils';
import SessionDetailModal from './components/SessionDetailModal.vue';
import SessionFormModal from './components/SessionFormModal.vue';

const { candidateById, candidates, sessions } = useRecruitment();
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

const waitingCount = computed(
  () =>
    candidates.value.filter((item) => item.status === 'wait_schedule').length,
);

function namesOf(session: InterviewSession) {
  return session.slots
    .map((item) => candidateById(item.candidateId)?.name)
    .filter(Boolean)
    .join(', ');
}

const rows = computed(() => {
  const { department, keyword, status } = applied.value;
  const q = keyword.trim().toLowerCase();
  return sessions.value
    .filter(
      (item) =>
        (department === 'all' || item.departmentId === department) &&
        (status === 'all' || item.status === status) &&
        (!q || `${item.code} ${namesOf(item)}`.toLowerCase().includes(q)),
    )
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
});

const createOpen = ref(false);
const detailOpen = ref(false);
const selectedId = ref('');
function open(id: string) {
  selectedId.value = id;
  detailOpen.value = true;
}

function joinedText(session: InterviewSession) {
  const keys = session.members.filter((item) => item.key);
  const joined = keys.filter((item) => item.response === 'joined').length;
  return `${joined}/${keys.length} chủ chốt tham gia`;
}

const columns = [
  { key: 'code', title: 'Mã lịch', width: 150 },
  { key: 'date', title: 'Ngày phỏng vấn', width: 140 },
  { key: 'department', title: 'Bộ phận', width: 210 },
  { key: 'candidates', title: 'Ứng viên', width: 240 },
  { key: 'members', title: 'Xác nhận', width: 170 },
  { dataIndex: 'location', key: 'location', title: 'Địa điểm', width: 130 },
  { key: 'status', title: 'Trạng thái', width: 180 },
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
    title="Lịch phỏng vấn"
    description="Lập lịch, xác nhận tham gia, đánh giá và chọn ứng viên"
    filter-title="Bộ lọc lịch phỏng vấn"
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
          placeholder="Mã lịch, ứng viên..."
        />
      </FilterField>
      <FilterField label="Trạng thái">
        <Select
          v-model:value="filters.status"
          class="w-full"
          :options="[
            { label: 'Tất cả', value: 'all' },
            ...(Object.keys(SESSION_STATUS) as SessionStatus[]).map(
              (value) => ({ label: SESSION_STATUS[value].text, value }),
            ),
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
    <template #actions>
      <Button type="primary" @click="createOpen = true">
        <template #icon>
          <IconifyIcon icon="lucide:calendar-plus" class="size-4" />
        </template>
        Tạo lịch phỏng vấn
      </Button>
    </template>
    <template v-if="waitingCount > 0" #summary>
      <Alert
        banner
        type="info"
        :message="`${waitingCount} ứng viên đang chờ lập lịch phỏng vấn.`"
      />
    </template>

    <Table
      bordered
      :columns="columns"
      :data-source="rows"
      :pagination="{
        pageSize: 15,
        showTotal: (total: number) => `Tổng ${total} lịch`,
        class: '!px-4 !py-2.5 !m-0 border-t border-border',
      }"
      row-key="id"
      :scroll="{ x: 1310, y: 'calc(100vh - 320px)' }"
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
        <div v-else-if="column.key === 'date'" class="flex flex-col">
          <span>{{ dateText(record.date) }}</span>
          <span class="text-xs text-muted-foreground">
            từ {{ record.slots[0]?.start }}
          </span>
        </div>
        <template v-else-if="column.key === 'department'">
          {{ departmentOf(record.departmentId).name }}
        </template>
        <template v-else-if="column.key === 'candidates'">
          {{ namesOf(record as InterviewSession) }}
        </template>
        <template v-else-if="column.key === 'members'">
          {{ joinedText(record as InterviewSession) }}
        </template>
        <Tag
          v-else-if="column.key === 'status'"
          class="m-0"
          :color="SESSION_STATUS[(record as InterviewSession).status].color"
        >
          {{ SESSION_STATUS[(record as InterviewSession).status].text }}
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

    <SessionFormModal v-model:open="createOpen" />
    <SessionDetailModal :id="selectedId" v-model:open="detailOpen" />
  </ListShell>
</template>
