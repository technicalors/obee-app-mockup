<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Button, Result, Spin } from 'ant-design-vue';

import { $t } from '#/locales';

import ViewRoleSelect from '../components/ViewRoleSelect.vue';
import { isInScope, useEmployeeRecords } from '../store';
import EmployeeRecordCard from './employee-record-card.vue';
import EmployeeSummaryCard from './employee-summary-card.vue';
import { useEmployeeHistoryPage } from './use-employee-history-page';

// Nhân sự đang thử việc do màn Tuyển dụng tạo ra, cần nạp trước khi hiển thị.
import '#/views/recruitment/store';

const route = useRoute();
const router = useRouter();

const { clearUser, isLoading, selectUser, selectedUser } =
  useEmployeeHistoryPage();
const { viewRole } = useEmployeeRecords();
const inScope = computed(
  () =>
    selectedUser.value !== null &&
    isInScope(selectedUser.value, viewRole.value),
);

async function syncUserFromRoute(): Promise<void> {
  const userId = route.params.user;
  if (typeof userId === 'string' && userId.length > 0) {
    await selectUser(userId);
  } else {
    clearUser();
  }
}

onMounted(async () => {
  await syncUserFromRoute();
});

watch(
  () => route.params.user,
  async () => {
    await syncUserFromRoute();
  },
);

function goBack(): void {
  router.push('/employee-records/history');
}
</script>

<template>
  <Page auto-content-height content-class="overflow-auto">
    <div class="employee-history-page">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <Button size="small" @click="goBack">
          <template #icon>
            <IconifyIcon icon="lucide:arrow-left" class="size-3.5" />
          </template>
          {{ $t('employeeHistory.actions.backToList') }}
        </Button>
        <ViewRoleSelect />
      </div>
      <Spin :spinning="isLoading" class="block">
        <Result
          v-if="selectedUser && !inScope"
          status="403"
          title="Không có quyền xem hồ sơ này"
          sub-title="Hồ sơ nằm ngoài phạm vi của vai trò đang chọn."
        />
        <div
          v-else-if="selectedUser"
          class="employee-history-layout"
          data-testid="employee-history-layout"
        >
          <EmployeeSummaryCard
            :user="selectedUser"
            @avatar-updated="selectedUser = $event"
          />
          <EmployeeRecordCard
            :user="selectedUser"
            @updated="selectUser(selectedUser.id)"
          />
        </div>

        <div
          v-else
          class="employee-history-empty-card rounded-lg border border-border bg-card p-8 text-center"
          data-testid="employee-history-empty"
        >
          <div
            class="mx-auto flex max-w-sm flex-col items-center justify-center"
          >
            <div
              class="mb-4 flex size-16 items-center justify-center rounded-full bg-muted/70 text-muted-foreground"
            >
              <IconifyIcon icon="lucide:user-x" class="size-8" />
            </div>
            <h3 class="mb-1.5 text-base font-semibold text-foreground">
              {{ $t('employeeHistory.emptyHistory.noEmployeeFound') }}
            </h3>
            <p class="mb-5 text-sm text-muted-foreground">
              {{ $t('employeeHistory.emptyHistory.noEmployeeFoundDesc') }}
            </p>
            <Button type="primary" @click="goBack">
              {{ $t('employeeHistory.actions.backToList') }}
            </Button>
          </div>
        </div>
      </Spin>
    </div>
  </Page>
</template>

<style scoped>
.employee-history-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  padding: 16px;
}

.employee-history-layout {
  display: grid;
  grid-template-columns: minmax(260px, 300px) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.employee-history-empty-card {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: min(420px, 60vh);
  padding: 32px 16px;
}

@media (max-width: 1023px) {
  .employee-history-layout {
    grid-template-columns: minmax(220px, 260px) minmax(0, 1fr);
  }
}

@media (max-width: 767px) {
  .employee-history-layout {
    grid-template-columns: 1fr;
  }
}
</style>
