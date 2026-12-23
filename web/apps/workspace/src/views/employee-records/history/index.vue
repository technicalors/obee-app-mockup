<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { IconifyIcon } from '@vben/icons';

import { Button } from 'ant-design-vue';

import { $t } from '#/locales';
import { ResourceListPage } from '#/shared/resource-table';

import CreateEmployeeModal from '../components/CreateEmployeeModal.vue';
import ViewRoleSelect from '../components/ViewRoleSelect.vue';
import { useEmployeeRecords } from '../store';
import { useEmployeeHistoryList } from './use-employee-history-list';

// Nhân sự đang thử việc do màn Tuyển dụng tạo ra, cần nạp trước khi hiển thị.
import '#/views/recruitment/store';

const router = useRouter();
const { Grid, table, UserDetailModal } = useEmployeeHistoryList();
const { canEditAll, viewRole } = useEmployeeRecords();
const createOpen = ref(false);

watch(viewRole, () => table.reload());
</script>

<template>
  <ResourceListPage>
    <Grid>
      <template #table-title>
        <div class="flex min-w-0 flex-col gap-1">
          <h2 class="m-0 text-base font-semibold leading-6 text-foreground">
            {{ $t('employeeHistory.listTitle') }}
          </h2>
          <p class="m-0 text-xs text-muted-foreground">
            {{ $t('employeeHistory.listDescription') }}
          </p>
        </div>
      </template>
      <template #toolbar-tools>
        <div class="flex flex-wrap items-center gap-2">
          <ViewRoleSelect />
          <Button v-if="canEditAll" type="primary" @click="createOpen = true">
            <template #icon>
              <IconifyIcon icon="lucide:plus" class="size-4" />
            </template>
            Tạo hồ sơ nhân sự
          </Button>
        </div>
      </template>
    </Grid>
    <CreateEmployeeModal
      v-model:open="createOpen"
      @created="router.push(`/employee-records/history/${$event}`)"
    />

    <UserDetailModal />
  </ResourceListPage>
</template>
