<script setup lang="ts">
import { Select, Tag } from 'ant-design-vue';

import { ROLE_OPTIONS, useEmployeeRecords } from '../store';

const { viewRole } = useEmployeeRecords();
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 text-xs">
    <Tag class="m-0" color="orange">Mockup</Tag>
    <span class="text-muted-foreground">Xem thử với vai trò</span>
    <Select
      v-model:value="viewRole"
      aria-label="Xem thử với vai trò"
      class="w-[270px]"
      :options="ROLE_OPTIONS"
      size="small"
    />
  </div>
</template>
