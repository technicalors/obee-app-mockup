<script setup lang="ts">
import type { Candidate } from '../types';

import { computed, ref } from 'vue';

import { Button, Input, Select, Table, Tag } from 'ant-design-vue';

import FilterField from '#/views/purchasing/components/FilterField.vue';
import ListShell from '#/views/purchasing/components/ListShell.vue';

import CandidateDetailModal from '../components/CandidateDetailModal.vue';
import { syncClock, useRecruitment } from '../store';
import {
  CEO,
  dateText,
  daysLeft,
  departmentOf,
  functionalApprover,
  positionName,
} from '../utils';

type Kind = 'interview' | 'probation' | 'review';

interface Row {
  approver: string;
  candidate: Candidate;
  id: string;
  kind: Kind;
  level: string;
  note: string;
}

const { candidates, scoreOf } = useRecruitment();
syncClock();

const KIND: Record<Kind, { color: string; text: string }> = {
  interview: { color: 'purple', text: 'Kết quả phỏng vấn' },
  probation: { color: 'cyan', text: 'Đánh giá thử việc' },
  review: { color: 'blue', text: 'Sàng lọc hồ sơ' },
};

const defaults = { keyword: '', kind: 'all', level: 'all' };
const filters = ref({ ...defaults });
const applied = ref({ ...defaults });
const activeFilterCount = computed(
  () =>
    Number(Boolean(applied.value.keyword.trim())) +
    Number(applied.value.kind !== 'all') +
    Number(applied.value.level !== 'all'),
);

function toRow(candidate: Candidate): null | Row {
  const { plan } = candidate.probation;
  const department = plan?.departmentId ?? candidate.departmentId;
  const functional = functionalApprover(department);
  const head = departmentOf(department).head;
  const score = `Điểm phỏng vấn ${scoreOf(candidate) ?? '-'}`;
  const left = daysLeft(candidate);
  const base = { candidate, id: candidate.id };
  switch (candidate.status) {
    case 'pending_review': {
      return {
        ...base,
        approver: head,
        kind: 'review',
        level: 'Trưởng bộ phận',
        note: `CV: ${candidate.cvFile}`,
      };
    }
    case 'probation': {
      if (!plan || left === null || left > 7) return null;
      return {
        ...base,
        approver: head,
        kind: 'probation',
        level: 'Trưởng bộ phận',
        note: `Kết thúc thử việc ${dateText(plan.endDate)}`,
      };
    }
    case 'wait_ceo': {
      return {
        ...base,
        approver: CEO,
        kind: 'interview',
        level: 'CEO',
        note: score,
      };
    }
    case 'wait_ceo_probation': {
      return {
        ...base,
        approver: CEO,
        kind: 'probation',
        level: 'CEO',
        note: `${functional.title} đánh giá Đạt`,
      };
    }
    case 'wait_functional': {
      return {
        ...base,
        approver: functional.name,
        kind: 'interview',
        level: functional.title,
        note: score,
      };
    }
    case 'wait_functional_probation': {
      return {
        ...base,
        approver: functional.name,
        kind: 'probation',
        level: functional.title,
        note: 'Trưởng bộ phận đánh giá Đạt, nhân sự đồng ý',
      };
    }
    default: {
      return null;
    }
  }
}

const rows = computed(() => {
  const { keyword, kind, level } = applied.value;
  const q = keyword.trim().toLowerCase();
  return candidates.value
    .map((item) => toRow(item))
    .filter(
      (row): row is Row =>
        row !== null &&
        (kind === 'all' || row.kind === kind) &&
        (level === 'all' || row.level === level) &&
        (!q ||
          `${row.candidate.code} ${row.candidate.name}`
            .toLowerCase()
            .includes(q)),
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
  { key: 'name', title: 'Ứng viên', width: 210 },
  { key: 'kind', title: 'Loại', width: 150 },
  { key: 'position', title: 'Vị trí', width: 230 },
  { dataIndex: 'note', key: 'note', title: 'Căn cứ' },
  { key: 'level', title: 'Cấp đang chờ', width: 170 },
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
    title="Phê duyệt tuyển dụng"
    description="Hồ sơ sàng lọc, kết quả phỏng vấn và đánh giá thử việc đang chờ xử lý"
    filter-title="Bộ lọc phê duyệt"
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
      <FilterField label="Loại">
        <Select
          v-model:value="filters.kind"
          class="w-full"
          :options="[
            { label: 'Tất cả', value: 'all' },
            ...(Object.keys(KIND) as Kind[]).map((value) => ({
              label: KIND[value].text,
              value,
            })),
          ]"
        />
      </FilterField>
      <FilterField label="Cấp đang chờ">
        <Select
          v-model:value="filters.level"
          class="w-full"
          :options="[
            { label: 'Tất cả', value: 'all' },
            ...['Trưởng bộ phận', 'CTO', 'CFO', 'CEO'].map((value) => ({
              label: value,
              value,
            })),
          ]"
        />
      </FilterField>
      <p class="m-0 text-[11px] leading-5 text-muted-foreground">
        Mockup hiển thị mọi hồ sơ để xem thử từng cấp. Bản thật chỉ hiển thị hồ
        sơ mà người dùng là người duyệt. Khối kỹ thuật do CTO duyệt, các khối
        còn lại do CFO duyệt.
      </p>
    </template>

    <Table
      bordered
      :columns="columns"
      :data-source="rows"
      :pagination="{
        pageSize: 15,
        showTotal: (total: number) => `Tổng ${total} hồ sơ chờ xử lý`,
        class: '!px-4 !py-2.5 !m-0 border-t border-border',
      }"
      row-key="id"
      :scroll="{ x: 1150, y: 'calc(100vh - 275px)' }"
      size="small"
    >
      <template #bodyCell="{ column, record }">
        <div v-if="column.key === 'name'" class="flex flex-col">
          <a class="font-medium text-primary" @click="open(record.id)">
            {{ record.candidate.name }}
          </a>
          <span class="font-mono text-xs text-muted-foreground">
            {{ record.candidate.code }}
          </span>
        </div>
        <Tag
          v-else-if="column.key === 'kind'"
          class="m-0"
          :color="KIND[(record as Row).kind].color"
        >
          {{ KIND[(record as Row).kind].text }}
        </Tag>
        <div v-else-if="column.key === 'position'" class="flex flex-col">
          <span>{{ positionName(record.candidate.positionId) }}</span>
          <span class="text-xs text-muted-foreground">
            {{ departmentOf(record.candidate.departmentId).name }}
          </span>
        </div>
        <div v-else-if="column.key === 'level'" class="flex flex-col">
          <span class="font-medium">{{ record.level }}</span>
          <span class="text-xs text-muted-foreground">
            {{ record.approver }}
          </span>
        </div>
        <Button
          v-else-if="column.key === 'actions'"
          ghost
          size="small"
          type="primary"
          @click="open(record.id)"
        >
          Xử lý
        </Button>
      </template>
    </Table>

    <CandidateDetailModal
      :id="selectedId"
      v-model:open="detailOpen"
      mode="approve"
    />
  </ListShell>
</template>
