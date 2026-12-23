<script setup lang="ts">
import type { RecordEntry, SectionKey } from '../types';

import type { User } from '#/api';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Descriptions,
  DescriptionsItem,
  message,
  Popconfirm,
  Table,
  Tabs,
  Tag,
} from 'ant-design-vue';

import { $t } from '#/locales';

import ChangeLog from '../components/ChangeLog.vue';
import PersonalInfoModal from '../components/PersonalInfoModal.vue';
import RecordEntryModal from '../components/RecordEntryModal.vue';
import StagesModal from '../components/StagesModal.vue';
import SystemRecords from '../components/SystemRecords.vue';
import {
  ageOf,
  recordOf,
  seniorityText,
  STAGE_META,
  useEmployeeRecords,
} from '../store';

const props = defineProps<{ user: User }>();
const emit = defineEmits<{ updated: [] }>();

const { canEditAll, canEditOwn, canViewPrivate, removeEntry } =
  useEmployeeRecords();

const record = computed(() => recordOf(props.user.id));
const personalOpen = ref(false);
const stagesOpen = ref(false);
const entryOpen = ref(false);
const entrySection = ref<SectionKey>('work-history');
const editingEntry = ref<null | RecordEntry>(null);

function openEntry(section: SectionKey, entry: null | RecordEntry) {
  entrySection.value = section;
  editingEntry.value = entry;
  entryOpen.value = true;
}

function remove(section: SectionKey, entry: RecordEntry) {
  removeEntry(props.user.id, section, entry.id);
  message.success('Đã xóa. Thao tác được ghi vào lịch sử hồ sơ.');
  emit('updated');
}

const activeTab = ref('work-history');

const workHistoryColumns = [
  {
    dataIndex: 'date',
    key: 'date',
    title: $t('employeeHistory.columns.date'),
    width: 130,
  },
  {
    dataIndex: 'positionDepartment',
    key: 'positionDepartment',
    title: $t('employeeHistory.columns.positionDepartment'),
  },
  {
    dataIndex: 'position',
    key: 'position',
    title: $t('employeeHistory.columns.position'),
    width: 160,
  },
  {
    dataIndex: 'note',
    key: 'note',
    title: $t('employeeHistory.columns.note'),
    width: 160,
  },
];

const educationHistoryColumns = [
  {
    dataIndex: 'date',
    key: 'date',
    title: $t('employeeHistory.columns.date'),
    width: 130,
  },
  {
    dataIndex: 'content',
    key: 'content',
    title: $t('employeeHistory.columns.content'),
  },
  {
    dataIndex: 'level',
    key: 'level',
    title: $t('employeeHistory.columns.level'),
    width: 160,
  },
  {
    dataIndex: 'note',
    key: 'note',
    title: $t('employeeHistory.columns.note'),
    width: 160,
  },
];

const achievementsColumns = [
  {
    dataIndex: 'date',
    key: 'date',
    title: $t('employeeHistory.columns.date'),
    width: 130,
  },
  {
    dataIndex: 'award',
    key: 'award',
    title: $t('employeeHistory.columns.award'),
  },
  {
    dataIndex: 'note',
    key: 'note',
    title: $t('employeeHistory.columns.note'),
    width: 160,
  },
];

const hrNotesColumns = [
  { dataIndex: 'year', key: 'year', title: 'Năm quản trị', width: 110 },
  {
    dataIndex: 'date',
    key: 'date',
    title: $t('employeeHistory.columns.date'),
    width: 130,
  },
  {
    dataIndex: 'content',
    key: 'content',
    title: $t('employeeHistory.columns.content'),
  },
  {
    dataIndex: 'note',
    key: 'note',
    title: $t('employeeHistory.columns.note'),
    width: 160,
  },
];

const ACTION_COLUMN = {
  align: 'center' as const,
  key: 'actions',
  title: $t('employeeHistory.columns.actions'),
  width: 90,
};

const SECTIONS: Array<{
  columns: Array<Record<string, unknown>>;
  emptyDescription: string;
  emptyTitle: string;
  icon: string;
  key: SectionKey;
  title: string;
}> = [
  {
    columns: workHistoryColumns,
    emptyDescription: $t('employeeHistory.emptyHistory.workHistoryDesc'),
    emptyTitle: $t('employeeHistory.emptyHistory.workHistory'),
    icon: 'lucide:briefcase',
    key: 'work-history',
    title: $t('employeeHistory.sections.workHistory'),
  },
  {
    columns: educationHistoryColumns,
    emptyDescription: $t('employeeHistory.emptyHistory.educationHistoryDesc'),
    emptyTitle: $t('employeeHistory.emptyHistory.educationHistory'),
    icon: 'lucide:graduation-cap',
    key: 'education-history',
    title: $t('employeeHistory.sections.educationHistory'),
  },
  {
    columns: achievementsColumns,
    emptyDescription: $t('employeeHistory.emptyHistory.achievementsDesc'),
    emptyTitle: $t('employeeHistory.emptyHistory.achievements'),
    icon: 'lucide:award',
    key: 'achievements',
    title: $t('employeeHistory.sections.achievements'),
  },
  {
    columns: hrNotesColumns,
    emptyDescription: $t('employeeHistory.emptyHistory.hrNotesDesc'),
    emptyTitle: $t('employeeHistory.emptyHistory.hrNotes'),
    icon: 'lucide:file-text',
    key: 'hr-notes',
    title: $t('employeeHistory.sections.hrNotes'),
  },
];

const historySections = computed(() =>
  SECTIONS.map((section) => ({
    ...section,
    columns: canEditAll.value
      ? [...section.columns, ACTION_COLUMN]
      : section.columns,
    rows: record.value.sections[section.key].toSorted((a, b) =>
      b.date.localeCompare(a.date),
    ),
  })),
);

function genderLabel(sex: null | string): string {
  if (sex === 'male') return $t('users.gender.male');
  if (sex === 'female') return $t('users.gender.female');
  return $t('common.notProvided');
}

function educationLabel(level: null | string): string {
  if (!level) return $t('common.notProvided');
  return $t(`users.educationLevels.${level}`);
}
</script>

<template>
  <div class="employee-record-card" data-testid="employee-record-card">
    <Card class="employee-record-section" :bordered="true">
      <template #title>
        <div class="flex items-center gap-2.5">
          <div class="h-4 w-1 rounded-full bg-primary"></div>
          <h2 class="employee-record-section-title">
            {{ $t('employeeHistory.sections.personalInfo') }}
          </h2>
        </div>
      </template>
      <template v-if="canEditAll || canEditOwn" #extra>
        <Button size="small" @click="personalOpen = true">
          <template #icon>
            <IconifyIcon icon="lucide:pencil" class="size-3.5" />
          </template>
          Chỉnh sửa
        </Button>
      </template>

      <Descriptions
        bordered
        size="small"
        :column="{ lg: 2, md: 2, sm: 1, xl: 2, xs: 1 }"
      >
        <DescriptionsItem
          :label="$t('employeeHistory.fields.fullName')"
          :span="2"
        >
          {{ user.name }}
        </DescriptionsItem>
        <DescriptionsItem
          v-if="canViewPrivate"
          :label="$t('employeeHistory.fields.gender')"
        >
          {{ genderLabel(user.profile?.sex ?? null) }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('employeeHistory.fields.employeeCode')">
          {{ user.profile?.code ?? $t('common.notProvided') }}
        </DescriptionsItem>
        <DescriptionsItem label="Cấp bậc">
          {{ record.rank || $t('common.notProvided') }}
        </DescriptionsItem>
        <DescriptionsItem
          v-if="canViewPrivate"
          :label="$t('employeeHistory.fields.dateOfBirth')"
        >
          {{ user.profile?.birthday ?? $t('common.notProvided') }}
        </DescriptionsItem>
        <DescriptionsItem
          v-if="canViewPrivate"
          :label="$t('employeeHistory.fields.age')"
        >
          {{
            ageOf(user.profile?.birthday ?? null) ?? $t('common.notProvided')
          }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('employeeHistory.fields.joinedAt')">
          {{ user.profile?.joined_at ?? $t('common.notProvided') }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('employeeHistory.fields.seniority')">
          {{
            seniorityText(user.profile?.joined_at ?? null) ??
            $t('common.notProvided')
          }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('employeeHistory.fields.workUnit')">
          {{ user.organization?.name ?? $t('common.notProvided') }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('employeeHistory.fields.currentPosition')">
          {{ user.profile?.position?.name ?? $t('common.notProvided') }}
        </DescriptionsItem>
        <DescriptionsItem
          v-if="canViewPrivate"
          :label="$t('employeeHistory.fields.address')"
          :span="2"
        >
          {{ user.profile?.address ?? $t('common.notProvided') }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('employeeHistory.fields.email')">
          {{ user.email ?? $t('common.notProvided') }}
        </DescriptionsItem>
        <DescriptionsItem :label="$t('employeeHistory.fields.phone')">
          {{ user.profile?.phone_number ?? $t('common.notProvided') }}
        </DescriptionsItem>
        <template v-if="canViewPrivate">
          <DescriptionsItem :label="$t('employeeHistory.fields.citizenId')">
            {{
              user.profile?.citizen_identification_card ??
              $t('common.notProvided')
            }}
          </DescriptionsItem>
          <DescriptionsItem
            :label="$t('employeeHistory.fields.socialInsurance')"
          >
            {{
              user.profile?.social_insurance_number ?? $t('common.notProvided')
            }}
          </DescriptionsItem>
          <DescriptionsItem
            :label="$t('employeeHistory.fields.healthInsurance')"
          >
            {{
              user.profile?.health_insurance_card_number ??
              $t('common.notProvided')
            }}
          </DescriptionsItem>
          <DescriptionsItem
            :label="$t('employeeHistory.fields.educationLevel')"
          >
            {{ educationLabel(user.profile?.education_level ?? null) }}
          </DescriptionsItem>
          <DescriptionsItem :label="$t('employeeHistory.fields.personalTaxId')">
            {{
              user.profile?.personal_tax_identification_number ??
              $t('common.notProvided')
            }}
          </DescriptionsItem>
          <DescriptionsItem
            :label="$t('employeeHistory.fields.dependentTaxId')"
          >
            {{
              user.profile?.dependent_tax_identification_number ??
              $t('common.notProvided')
            }}
          </DescriptionsItem>
          <DescriptionsItem label="Số tài khoản ngân hàng">
            {{ user.profile?.bank_account_number ?? $t('common.notProvided') }}
          </DescriptionsItem>
        </template>
      </Descriptions>
      <p v-if="!canViewPrivate" class="mb-0 mt-3 text-xs text-muted-foreground">
        Thông tin riêng tư không hiển thị với vai trò này.
      </p>
    </Card>

    <Card class="employee-record-section" :bordered="true">
      <Tabs v-model:active-key="activeTab" class="employee-history-tabs">
        <Tabs.TabPane
          v-for="section in historySections"
          :key="section.key"
          :tab="section.title"
        >
          <div
            v-if="section.key === 'work-history'"
            class="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2.5"
          >
            <span class="text-xs font-semibold text-muted-foreground">
              Giai đoạn làm việc
            </span>
            <template v-for="(stage, index) in record.stages" :key="stage.id">
              <IconifyIcon
                v-if="index > 0"
                icon="lucide:arrow-right"
                class="size-3.5 text-muted-foreground"
              />
              <Tag class="m-0" :color="STAGE_META[stage.stage].color">
                {{ STAGE_META[stage.stage].text }} từ {{ stage.startedOn }}
              </Tag>
            </template>
            <Button
              v-if="canEditAll"
              class="ml-auto"
              size="small"
              @click="stagesOpen = true"
            >
              Cập nhật giai đoạn
            </Button>
          </div>
          <div v-if="canEditAll" class="mb-3 flex justify-end">
            <Button
              size="small"
              type="primary"
              @click="openEntry(section.key, null)"
            >
              <template #icon>
                <IconifyIcon icon="lucide:plus" class="size-3.5" />
              </template>
              {{
                section.key === 'work-history'
                  ? 'Ghi nhận điều chuyển, bổ nhiệm'
                  : 'Thêm'
              }}
            </Button>
          </div>
          <div v-if="section.rows.length > 0" class="employee-history-table">
            <Table
              :columns="section.columns"
              :data-source="section.rows"
              :pagination="false"
              :scroll="{ x: 'max-content' }"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record: entry }">
                <div
                  v-if="column.key === 'actions'"
                  class="flex justify-center gap-1"
                >
                  <Button
                    aria-label="Sửa"
                    size="small"
                    type="text"
                    @click="openEntry(section.key, entry as RecordEntry)"
                  >
                    <IconifyIcon icon="lucide:pencil" class="size-3.5" />
                  </Button>
                  <Popconfirm
                    title="Xóa dòng này?"
                    ok-text="Xóa"
                    cancel-text="Hủy"
                    @confirm="remove(section.key, entry as RecordEntry)"
                  >
                    <Button aria-label="Xóa" danger size="small" type="text">
                      <IconifyIcon icon="lucide:trash-2" class="size-3.5" />
                    </Button>
                  </Popconfirm>
                </div>
              </template>
            </Table>
          </div>
          <div
            v-else
            class="employee-history-section-empty flex flex-col items-center justify-center px-4 py-12 text-center"
          >
            <div
              class="mb-3.5 flex size-14 items-center justify-center rounded-full bg-muted/60 text-muted-foreground"
            >
              <IconifyIcon :icon="section.icon" class="size-6" />
            </div>
            <p class="mb-1 text-sm font-medium text-foreground">
              {{ section.emptyTitle }}
            </p>
            <p class="m-0 max-w-md text-xs text-muted-foreground">
              {{ section.emptyDescription }}
            </p>
          </div>
          <SystemRecords v-if="section.key === 'hr-notes'" :record="record" />
        </Tabs.TabPane>
        <Tabs.TabPane key="change-log" tab="Lịch sử thay đổi">
          <ChangeLog :record="record" :show-sensitive="canEditAll" />
        </Tabs.TabPane>
      </Tabs>
    </Card>

    <PersonalInfoModal
      v-model:open="personalOpen"
      :user="user"
      @saved="emit('updated')"
    />
    <RecordEntryModal
      v-model:open="entryOpen"
      :entry="editingEntry"
      :section="entrySection"
      :user-id="user.id"
      @saved="emit('updated')"
    />
    <StagesModal
      v-model:open="stagesOpen"
      :user-id="user.id"
      @saved="emit('updated')"
    />
  </div>
</template>

<style scoped>
.employee-record-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.employee-record-section {
  min-width: 0;
  overflow: hidden;
  background: hsl(var(--card));
  border-radius: 8px;
}

.employee-record-section-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 24px;
  color: hsl(var(--foreground));
}

.employee-history-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 12px;
}

.employee-history-table {
  min-width: 0;
  overflow-x: auto;
}

.employee-history-section-empty {
  min-height: 180px;
}

@media (max-width: 767px) {
  .employee-record-section :deep(.ant-card-body) {
    padding: 16px;
  }
}
</style>
