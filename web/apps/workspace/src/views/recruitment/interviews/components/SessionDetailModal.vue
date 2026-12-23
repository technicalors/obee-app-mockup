<script setup lang="ts">
import type {
  InterviewSession,
  ScoreSheet,
  SessionMember,
  SessionSlot,
} from '../../types';

import { computed, ref, watch } from 'vue';

import {
  Alert,
  Button,
  Card,
  Checkbox,
  Descriptions,
  DescriptionsItem,
  Input,
  message,
  Modal,
  Table,
  Tag,
} from 'ant-design-vue';

import HistoryTimeline from '../../components/HistoryTimeline.vue';
import ReasonModal from '../../components/ReasonModal.vue';
import ScoreTable from '../../components/ScoreTable.vue';
import { useRecruitment } from '../../store';
import {
  averageScore,
  CANDIDATE_STATUS,
  dateText,
  dateTimeText,
  departmentOf,
  positionName,
  RESPONSE,
  SESSION_STATUS,
  SHEET_STATUS,
} from '../../utils';
import AdjustModal from './AdjustModal.vue';
import ScoreSheetModal from './ScoreSheetModal.vue';
import TransferModal from './TransferModal.vue';

const props = defineProps<{ id: string; open: boolean }>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const {
  cancelSession,
  candidateById,
  confirmEvaluations,
  missingKeySheets,
  respond,
  sessionById,
  simulateDeadline,
  simulateInterview,
  submitSelection,
} = useRecruitment();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const session = computed(() => sessionById(props.id));

const cancelOpen = ref(false);
const declineOpen = ref(false);
const decliningName = ref('');
const adjustOpen = ref(false);
const sheetOpen = ref(false);
const activeSheet = ref<null | ScoreSheet>(null);
const transferOpen = ref(false);
const transferId = ref('');

const selected = ref<string[]>([]);
const reasons = ref<Record<string, string>>({});

watch(
  () => [props.open, props.id],
  () => {
    selected.value = [];
    reasons.value = {};
  },
);

const active = computed(
  () => session.value?.slots.filter((item) => !item.closed) ?? [],
);
const hasSubmitted = computed(() =>
  Boolean(session.value?.sheets.some((item) => item.status === 'submitted')),
);
/** Điều chỉnh, chuyển phòng ban, hủy diễn ra trước khi có đánh giá chính thức. */
const editable = computed(
  () =>
    !hasSubmitted.value &&
    ['confirming', 'planned'].includes(session.value?.status ?? ''),
);
const interviewStarted = computed(() =>
  active.value.some(
    (item) => candidateById(item.candidateId)?.status === 'wait_evaluation',
  ),
);
const missing = computed(() =>
  session.value ? missingKeySheets(session.value) : [],
);

function canScore(slot: SessionSlot, sheet: ScoreSheet) {
  if (session.value?.status !== 'planned') return false;
  if (sheet.status === 'submitted' || sheet.status === 'absent') return false;
  if (slot.closed === 'transferred') return true;
  return (
    !slot.closed &&
    candidateById(slot.candidateId)?.status === 'wait_evaluation'
  );
}

function canTransfer(slot: SessionSlot) {
  return (
    session.value?.status === 'planned' &&
    !slot.closed &&
    candidateById(slot.candidateId)?.status === 'wait_evaluation' &&
    !sheetsFor(slot.candidateId).some((item) => item.status === 'submitted')
  );
}

function sheetsFor(candidateId: string) {
  return (
    session.value?.sheets.filter((item) => item.candidateId === candidateId) ??
    []
  );
}

function openSheet(sheet: ScoreSheet) {
  activeSheet.value = sheet;
  sheetOpen.value = true;
}
function decline(name: string) {
  decliningName.value = name;
  declineOpen.value = true;
}
function transfer(candidateId: string) {
  transferId.value = candidateId;
  transferOpen.value = true;
}

function confirmAll() {
  confirmEvaluations(props.id);
  message.success('Đã xác nhận đủ đánh giá.');
}

function submit() {
  if (
    active.value.some(
      (item) =>
        !selected.value.includes(item.candidateId) &&
        !reasons.value[item.candidateId]?.trim(),
    )
  ) {
    message.error('Nhập lý do cho từng ứng viên không được chọn.');
    return;
  }
  submitSelection(props.id, selected.value, reasons.value);
  message.success(
    selected.value.length > 0
      ? 'Đã trình danh sách ứng viên sang CTO/CFO.'
      : 'Đã ghi nhận, không có ứng viên nào được trình duyệt.',
  );
}

const CLOSED: Record<NonNullable<SessionSlot['closed']>, string> = {
  absent: 'Vắng mặt',
  transferred: 'Đã chuyển phòng ban',
  withdrawn: 'Rút hồ sơ',
};

const memberColumns = [
  { key: 'name', title: 'Thành viên' },
  { key: 'response', title: 'Phản hồi', width: 160 },
  {
    customRender: ({ text }: { text?: string }) =>
      text ? dateTimeText(text) : '-',
    dataIndex: 'respondedAt',
    title: 'Thời gian',
    width: 150,
  },
  { dataIndex: 'reason', title: 'Lý do từ chối' },
  { key: 'actions', title: 'Phản hồi thay (mockup)', width: 180 },
];

const canRespond = (value: InterviewSession) =>
  ['confirming', 'planned'].includes(value.status);
</script>

<template>
  <Modal
    v-model:open="visible"
    title="Lịch phỏng vấn"
    width="1040px"
    :footer="null"
    destroy-on-close
  >
    <div v-if="session" class="flex flex-col gap-4 py-2">
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-mono text-base font-bold">{{ session.code }}</span>
        <Tag class="m-0" :color="SESSION_STATUS[session.status].color">
          {{ SESSION_STATUS[session.status].text }}
        </Tag>
      </div>
      <Alert
        v-if="session.reason"
        show-icon
        type="warning"
        :message="session.reason"
      />
      <Descriptions
        bordered
        size="small"
        :column="{ lg: 2, md: 2, sm: 1, xl: 2, xs: 1 }"
      >
        <DescriptionsItem label="Bộ phận">
          {{ departmentOf(session.departmentId).name }}
        </DescriptionsItem>
        <DescriptionsItem label="Ngày phỏng vấn">
          {{ dateText(session.date) }}
        </DescriptionsItem>
        <DescriptionsItem label="Địa điểm">
          {{ session.location }}
        </DescriptionsItem>
        <DescriptionsItem label="Hạn xác nhận">
          {{ dateTimeText(session.deadline) }}
        </DescriptionsItem>
      </Descriptions>

      <Card size="small" title="Thành viên phỏng vấn">
        <Table
          :columns="memberColumns"
          :data-source="session.members"
          :pagination="false"
          row-key="name"
          :scroll="{ x: 780 }"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'name'">
              {{ record.name }}
              <Tag v-if="record.key" class="ml-1" color="blue">Chủ chốt</Tag>
            </template>
            <Tag
              v-else-if="column.key === 'response'"
              class="m-0"
              :color="RESPONSE[(record as SessionMember).response].color"
            >
              {{ RESPONSE[(record as SessionMember).response].text }}
            </Tag>
            <div v-else-if="column.key === 'actions'" class="flex gap-1">
              <template
                v-if="record.response === 'pending' && canRespond(session)"
              >
                <Button
                  size="small"
                  type="primary"
                  @click="respond(id, record.name, 'joined')"
                >
                  Tham gia
                </Button>
                <Button danger size="small" @click="decline(record.name)">
                  Từ chối
                </Button>
              </template>
              <span v-else>-</span>
            </div>
          </template>
        </Table>
      </Card>

      <Card size="small" title="Ứng viên và đánh giá">
        <div
          v-for="slot in session.slots"
          :key="slot.candidateId"
          class="border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0"
        >
          <template v-if="candidateById(slot.candidateId)">
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <Checkbox
                v-if="session.status === 'selecting' && !slot.closed"
                :checked="selected.includes(slot.candidateId)"
                @change="
                  selected = selected.includes(slot.candidateId)
                    ? selected.filter((item) => item !== slot.candidateId)
                    : [...selected, slot.candidateId]
                "
              >
                Chọn
              </Checkbox>
              <span class="font-mono text-xs">
                {{ slot.start }} - {{ slot.end }}
              </span>
              <span class="font-semibold">
                {{ candidateById(slot.candidateId)!.name }}
              </span>
              <span class="text-xs text-muted-foreground">
                {{ positionName(candidateById(slot.candidateId)!.positionId) }}
                · {{ candidateById(slot.candidateId)!.cvFile }}
              </span>
              <Tag v-if="slot.closed" class="m-0">
                {{ CLOSED[slot.closed] }}
              </Tag>
              <Tag
                v-else
                class="m-0"
                :color="
                  CANDIDATE_STATUS[candidateById(slot.candidateId)!.status]
                    .color
                "
              >
                {{
                  CANDIDATE_STATUS[candidateById(slot.candidateId)!.status].text
                }}
              </Tag>
              <Button
                v-if="canTransfer(slot)"
                class="ml-auto"
                size="small"
                @click="transfer(slot.candidateId)"
              >
                Chuyển phòng ban
              </Button>
            </div>
            <div
              v-if="session.status === 'planned'"
              class="flex flex-wrap gap-2"
            >
              <span
                v-for="sheet in sheetsFor(slot.candidateId)"
                :key="sheet.member"
                class="inline-flex items-center gap-2 rounded border border-border px-2 py-1 text-xs"
              >
                {{ sheet.member }}
                <Tag class="m-0" :color="SHEET_STATUS[sheet.status].color">
                  {{ SHEET_STATUS[sheet.status].text }}
                </Tag>
                <Button
                  v-if="canScore(slot, sheet)"
                  class="h-auto p-0 text-xs"
                  size="small"
                  type="link"
                  @click="openSheet(sheet)"
                >
                  Đánh giá
                </Button>
              </span>
            </div>
            <ScoreTable
              v-else-if="['done', 'selecting'].includes(session.status)"
              :sheets="sheetsFor(slot.candidateId)"
            />
            <Input
              v-if="
                session.status === 'selecting' &&
                !slot.closed &&
                !selected.includes(slot.candidateId)
              "
              v-model:value="reasons[slot.candidateId]"
              class="mt-2"
              placeholder="Lý do không chọn (bắt buộc)"
            />
          </template>
        </div>
        <Alert
          v-if="session.status === 'selecting'"
          class="mt-3"
          show-icon
          type="info"
          :message="`Nhân sự chủ chốt chọn ứng viên đạt. Điểm chỉ để tham khảo: ${active
            .map(
              (item) =>
                `${candidateById(item.candidateId)?.name} ${averageScore(sheetsFor(item.candidateId)) ?? '-'}`,
            )
            .join(', ')}.`"
        />
      </Card>

      <Card
        v-if="session.changes.length > 0"
        size="small"
        title="Lịch sử điều chỉnh"
      >
        <HistoryTimeline :items="session.changes" />
      </Card>

      <div
        class="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4"
      >
        <span
          v-if="session.status === 'planned' && missing.length > 0"
          class="mr-auto text-xs text-muted-foreground"
        >
          Còn {{ missing.length }} phiếu của nhân sự chủ chốt chưa gửi.
        </span>
        <Button
          v-if="session.status === 'confirming'"
          type="dashed"
          @click="simulateDeadline(id)"
        >
          Giả lập: hết hạn xác nhận
        </Button>
        <Button
          v-if="session.status === 'planned' && !interviewStarted"
          type="dashed"
          @click="simulateInterview(id)"
        >
          Giả lập: đến giờ phỏng vấn
        </Button>
        <Button v-if="editable" danger @click="cancelOpen = true">
          Hủy lịch
        </Button>
        <Button
          v-if="editable && session.status === 'planned' && active.length > 0"
          @click="adjustOpen = true"
        >
          Điều chỉnh lịch
        </Button>
        <Button
          v-if="session.status === 'planned'"
          :disabled="missing.length > 0 || session.sheets.length === 0"
          type="primary"
          @click="confirmAll"
        >
          Xác nhận đủ đánh giá
        </Button>
        <Button
          v-if="session.status === 'selecting'"
          type="primary"
          @click="submit"
        >
          {{ selected.length > 0 ? 'Trình duyệt' : 'Không chọn ứng viên nào' }}
        </Button>
      </div>
    </div>

    <template v-if="session">
      <ReasonModal
        v-model:open="cancelOpen"
        danger
        ok-text="Hủy lịch"
        title="Hủy lịch phỏng vấn"
        @submit="
          (reason) => {
            cancelSession(id, reason);
            message.success('Đã hủy lịch và thông báo thành viên phỏng vấn.');
          }
        "
      />
      <ReasonModal
        v-model:open="declineOpen"
        ok-text="Từ chối tham gia"
        :title="`${decliningName} từ chối tham gia`"
        @submit="(reason) => respond(id, decliningName, 'declined', reason)"
      />
      <AdjustModal v-model:open="adjustOpen" :session="session" />
      <ScoreSheetModal
        v-if="activeSheet"
        v-model:open="sheetOpen"
        :session="session"
        :sheet="activeSheet"
      />
      <TransferModal
        v-if="candidateById(transferId)"
        v-model:open="transferOpen"
        :candidate="candidateById(transferId)!"
        :session-id="id"
      />
    </template>
  </Modal>
</template>
