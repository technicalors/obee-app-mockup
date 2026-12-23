<script setup lang="ts">
import type { ScoreSheet } from '../types';

import { computed } from 'vue';

import { Empty, Table, Tag } from 'ant-design-vue';

import { averageScore, SHEET_STATUS, sheetScore } from '../utils';

const props = defineProps<{ sheets: ScoreSheet[] }>();

const columns = computed(() => [
  { dataIndex: 'member', title: 'Người đánh giá', width: 150 },
  { key: 'status', title: 'Phiếu', width: 120 },
  ...(props.sheets[0]?.criteria ?? []).map((item) => ({
    align: 'right' as const,
    key: item.id,
    title: `${item.name} (${item.weight}%)`,
    width: 130,
  })),
  { align: 'right' as const, key: 'total', title: 'Điểm', width: 80 },
  { dataIndex: 'comment', key: 'comment', title: 'Nhận xét', width: 220 },
]);
const average = computed(() => averageScore(props.sheets));
</script>

<template>
  <Empty
    v-if="sheets.length === 0"
    :image="Empty.PRESENTED_IMAGE_SIMPLE"
    description="Chưa có phiếu đánh giá."
  />
  <template v-else>
    <Table
      bordered
      :columns="columns"
      :data-source="sheets"
      :pagination="false"
      row-key="member"
      :scroll="{ x: 900 }"
      size="small"
    >
      <template #bodyCell="{ column, record }">
        <Tag
          v-if="column.key === 'status'"
          class="m-0"
          :color="SHEET_STATUS[(record as ScoreSheet).status].color"
        >
          {{ SHEET_STATUS[(record as ScoreSheet).status].text }}
        </Tag>
        <template v-else-if="column.key === 'total'">
          <b v-if="record.status === 'submitted'">{{
            sheetScore(record as ScoreSheet)
          }}</b>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'comment'">
          {{ record.status === 'submitted' ? record.comment || '-' : '-' }}
        </template>
        <template v-else-if="String(column.key).startsWith('c')">
          {{
            record.status === 'submitted'
              ? (record.scores[String(column.key)] ?? '-')
              : '-'
          }}
        </template>
      </template>
    </Table>
    <p v-if="average !== null" class="mb-0 mt-2 text-right text-sm">
      Điểm trung bình: <b class="text-primary">{{ average }}</b> / 10
    </p>
  </template>
</template>
