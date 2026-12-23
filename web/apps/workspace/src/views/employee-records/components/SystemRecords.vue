<script setup lang="ts">
import type { EmployeeRecord } from '../types';

import { Table, Tag } from 'ant-design-vue';

defineProps<{ record: EmployeeRecord }>();

const reviewColumns = [
  { dataIndex: 'period', title: 'Kỳ đánh giá' },
  { align: 'right' as const, dataIndex: 'score', title: 'Điểm', width: 100 },
  {
    align: 'center' as const,
    dataIndex: 'grade',
    title: 'Xếp loại',
    width: 100,
  },
];
const attendanceColumns = [
  { dataIndex: 'period', title: 'Kỳ đánh giá' },
  {
    align: 'right' as const,
    dataIndex: 'workDays',
    title: 'Ngày công',
    width: 100,
  },
  {
    align: 'right' as const,
    dataIndex: 'leaveDays',
    title: 'Nghỉ phép',
    width: 100,
  },
  {
    align: 'right' as const,
    dataIndex: 'absentDays',
    title: 'Vắng',
    width: 80,
  },
  {
    align: 'right' as const,
    dataIndex: 'lateTimes',
    title: 'Đi muộn',
    width: 90,
  },
];
const overtimeColumns = [
  { dataIndex: 'fiscalYear', title: 'Năm tài khóa' },
  { align: 'right' as const, dataIndex: 'hours', title: 'Số giờ', width: 100 },
];
</script>

<template>
  <div class="mt-5 flex flex-col gap-4 border-t border-border pt-4">
    <p class="m-0 text-xs text-muted-foreground">
      Dữ liệu dưới đây do quy trình khác cập nhật, chỉ xem.
    </p>
    <section
      v-for="block in [
        {
          columns: reviewColumns,
          key: 'period',
          rows: record.reviews,
          source: 'E-Evaluation',
          title: 'Đánh giá nhân sự theo kỳ',
        },
        {
          columns: attendanceColumns,
          key: 'period',
          rows: record.attendance,
          source: 'Chấm công',
          title: 'Lịch sử chấm công theo kỳ đánh giá',
        },
        {
          columns: overtimeColumns,
          key: 'fiscalYear',
          rows: record.overtime,
          source: 'Tăng ca',
          title: 'Thời gian thêm giờ theo năm tài khóa',
        },
      ]"
      :key="block.title"
    >
      <div class="mb-2 flex items-center gap-2">
        <h3 class="m-0 text-sm font-semibold">{{ block.title }}</h3>
        <Tag class="m-0" color="blue">Nguồn: {{ block.source }}</Tag>
      </div>
      <Table
        bordered
        :columns="block.columns"
        :data-source="block.rows"
        :locale="{ emptyText: 'Chưa có dữ liệu' }"
        :pagination="false"
        :row-key="block.key"
        :scroll="{ x: 'max-content' }"
        size="small"
      />
    </section>
  </div>
</template>
