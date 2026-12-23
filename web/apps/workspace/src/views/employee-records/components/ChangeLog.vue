<script setup lang="ts">
import type { EmployeeRecord } from '../types';

import { Empty, Table, Tag } from 'ant-design-vue';

defineProps<{ record: EmployeeRecord; showSensitive: boolean }>();

const changeColumns = [
  { dataIndex: 'at', title: 'Thời gian', width: 140 },
  { dataIndex: 'actor', title: 'Người thực hiện', width: 150 },
  { dataIndex: 'section', title: 'Nhóm thông tin', width: 160 },
  { dataIndex: 'action', key: 'action', title: 'Thao tác', width: 90 },
  { dataIndex: 'before', key: 'before', title: 'Trước' },
  { dataIndex: 'after', key: 'after', title: 'Sau' },
];
const sensitiveColumns = [
  { dataIndex: 'at', title: 'Thời gian', width: 160 },
  { dataIndex: 'actor', title: 'Người sửa', width: 200 },
  { dataIndex: 'field', title: 'Trường thay đổi' },
];
const COLOR = { Sửa: 'blue', Thêm: 'green', Xóa: 'red' };
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="m-0 text-xs text-muted-foreground">
      Lịch sử áp dụng cho quá trình công tác, học tập, thành tích và ghi chép.
      Thông tin cá nhân chỉ giữ giá trị hiện tại.
    </p>
    <Empty
      v-if="record.changeLog.length === 0"
      :image="Empty.PRESENTED_IMAGE_SIMPLE"
      description="Chưa có thay đổi nào."
    />
    <Table
      v-else
      bordered
      :columns="changeColumns"
      :data-source="record.changeLog"
      :pagination="false"
      :row-key="(_: unknown, index?: number) => String(index)"
      :scroll="{ x: 900 }"
      size="small"
    >
      <template #bodyCell="{ column, text }">
        <Tag
          v-if="column.key === 'action'"
          class="m-0"
          :color="COLOR[text as 'Sửa']"
        >
          {{ text }}
        </Tag>
        <template v-else-if="column.key === 'before' || column.key === 'after'">
          {{ text ?? '-' }}
        </template>
      </template>
    </Table>
    <section v-if="showSensitive">
      <h3 class="mb-2 mt-0 text-sm font-semibold">
        Nhật ký sửa CCCD, số tài khoản ngân hàng
      </h3>
      <Table
        bordered
        :columns="sensitiveColumns"
        :data-source="record.sensitiveLog"
        :locale="{ emptyText: 'Chưa có lần sửa nào' }"
        :pagination="false"
        :row-key="(_: unknown, index?: number) => String(index)"
        size="small"
      />
    </section>
  </div>
</template>
