<script setup lang="ts">
import type { ProbationLevel, ProbationResult } from '../types';

import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { IconifyIcon } from '@vben/icons';

import {
  Alert,
  Button,
  Checkbox,
  Descriptions,
  DescriptionsItem,
  Input,
  message,
  Modal,
  Popconfirm,
  Radio,
  Table,
  Tabs,
  Tag,
} from 'ant-design-vue';

import { useRecruitment } from '../store';
import {
  CANDIDATE_STATUS,
  CEO,
  dateText,
  dateTimeText,
  departmentOf,
  ENDED,
  functionalApprover,
  positionName,
  PROBATION_LEVEL,
  PROBATION_RESULT,
  WITHDRAWABLE,
} from '../utils';
import CandidateFormModal from './CandidateFormModal.vue';
import CriteriaModal from './CriteriaModal.vue';
import HistoryTimeline from './HistoryTimeline.vue';
import PlanModal from './PlanModal.vue';
import ReasonModal from './ReasonModal.vue';
import ScoreTable from './ScoreTable.vue';

const props = defineProps<{
  id: string;
  /** `approve`: người duyệt xử lý; `hr`: HR vận hành hồ sơ. */
  mode: 'approve' | 'hr';
  open: boolean;
}>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const {
  agreeOfficial,
  answerTrial,
  candidateById,
  decideInterview,
  endProbation,
  evaluateProbation,
  markAbsent,
  rejectByCandidate,
  removeCandidate,
  review,
  setLastWorkingDay,
  sheetsOf,
  simulateStart,
} = useRecruitment();
const router = useRouter();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const candidate = computed(() => candidateById(props.id));
const sheets = computed(() =>
  candidate.value ? sheetsOf(candidate.value) : [],
);

const tab = ref('info');
const comment = ref('');
const result = ref<ProbationResult>('pass');
const agreedToMove = ref(false);
const formOpen = ref(false);
const criteriaOpen = ref(false);
const planOpen = ref(false);

watch(
  () => [props.open, props.id],
  () => {
    if (!props.open) return;
    comment.value = '';
    result.value = 'pass';
    agreedToMove.value = false;
    const status = candidate.value?.status ?? '';
    if (status.includes('probation') || status.includes('official'))
      tab.value = 'probation';
    else if (props.mode === 'approve' && status !== 'pending_review')
      tab.value = 'scores';
    else tab.value = 'info';
  },
  { immediate: true },
);

/* ----- Xử lý của người duyệt ----- */

const decision = computed(() => {
  const value = candidate.value;
  if (props.mode !== 'approve' || !value) return null;
  const department = value.probation.plan?.departmentId ?? value.departmentId;
  const functional = functionalApprover(department);
  const { head } = departmentOf(department);
  switch (value.status) {
    case 'pending_review': {
      return { actor: head, title: 'Trưởng bộ phận', type: 'review' as const };
    }
    case 'probation': {
      return {
        actor: head,
        level: 'dept' as ProbationLevel,
        title: 'Trưởng bộ phận',
        type: 'probation' as const,
      };
    }
    case 'wait_ceo': {
      return { actor: CEO, title: 'CEO', type: 'interview' as const };
    }
    case 'wait_ceo_probation': {
      return {
        actor: CEO,
        level: 'ceo' as ProbationLevel,
        title: 'CEO',
        type: 'probation' as const,
      };
    }
    case 'wait_functional': {
      return {
        actor: functional.name,
        title: functional.title,
        type: 'interview' as const,
      };
    }
    case 'wait_functional_probation': {
      return {
        actor: functional.name,
        level: 'functional' as ProbationLevel,
        title: functional.title,
        type: 'probation' as const,
      };
    }
    default: {
      return null;
    }
  }
});

function decide(approved: boolean) {
  const current = decision.value;
  if (!current) return;
  const text = comment.value.trim();
  if (!approved && !text) {
    message.error('Nhập lý do khi từ chối.');
    return;
  }
  if (current.type === 'review') review(props.id, approved, text);
  else decideInterview(props.id, approved, text);
  message.success(approved ? 'Đã duyệt.' : 'Đã từ chối.');
  visible.value = false;
}

function evaluate() {
  const level = decision.value?.level;
  if (!level) return;
  const text = comment.value.trim();
  if (!text && result.value !== 'pass') {
    message.error('Nhập lý do khi đánh giá Không đạt hoặc Chưa phù hợp.');
    return;
  }
  if (level === 'dept' && !text) {
    message.error('Nhập nhận xét về quá trình thử việc.');
    return;
  }
  if (level === 'dept' && result.value === 'unfit' && !agreedToMove.value) {
    message.error('Cần nhân sự đồng ý thử việc ở vị trí khác.');
    return;
  }
  evaluateProbation(props.id, level, result.value, text);
  message.success('Đã gửi kết quả đánh giá thử việc.');
  visible.value = false;
}

/* ----- Thao tác của HR cần nhập lý do hoặc ngày ----- */

type Prompt =
  | 'absent'
  | 'absentEnd'
  | 'leave'
  | 'noMove'
  | 'noOfficial'
  | 'refuseInterview'
  | 'refuseTrial'
  | 'stopDate'
  | 'withdraw';

const PROMPTS: Record<
  Prompt,
  { dateLabel?: string; hideReason?: boolean; okText: string; title: string }
> = {
  absent: { okText: 'Lập lịch mới', title: 'Ứng viên vắng, lập lịch lại' },
  absentEnd: {
    okText: 'Kết thúc hồ sơ',
    title: 'Ứng viên vắng, kết thúc hồ sơ',
  },
  leave: {
    dateLabel: 'Ngày làm việc cuối',
    okText: 'Ghi nhận',
    title: 'Nhân sự nghỉ trong thời gian thử việc',
  },
  noMove: {
    dateLabel: 'Ngày làm việc cuối',
    okText: 'Ghi nhận',
    title: 'Nhân sự không đồng ý đổi vị trí',
  },
  noOfficial: {
    dateLabel: 'Ngày làm việc cuối',
    okText: 'Ghi nhận',
    title: 'Nhân sự không đồng ý làm chính thức',
  },
  refuseInterview: {
    okText: 'Ghi nhận',
    title: 'Ứng viên từ chối tham gia phỏng vấn',
  },
  refuseTrial: { okText: 'Ghi nhận', title: 'Ứng viên từ chối thử việc' },
  stopDate: {
    dateLabel: 'Ngày làm việc cuối',
    hideReason: true,
    okText: 'Lưu',
    title: 'Ngày làm việc cuối',
  },
  withdraw: { okText: 'Ghi nhận', title: 'Ứng viên rút hồ sơ' },
};
const prompt = ref<Prompt>('withdraw');
const promptOpen = ref(false);

function ask(value: Prompt) {
  prompt.value = value;
  promptOpen.value = true;
}

function submitPrompt(reason: string, date: string) {
  const { id } = props;
  switch (prompt.value) {
    case 'absent': {
      markAbsent(id, true, reason);
      break;
    }
    case 'absentEnd': {
      markAbsent(id, false, reason);
      break;
    }
    case 'leave': {
      endProbation(
        id,
        'refused_official',
        'Nhân sự nghỉ trong thời gian thử việc',
        reason,
        date,
      );
      break;
    }
    case 'noMove': {
      endProbation(
        id,
        'failed_probation',
        'Nhân sự không đồng ý đổi vị trí',
        reason,
        date,
      );
      break;
    }
    case 'noOfficial': {
      endProbation(
        id,
        'refused_official',
        'Nhân sự không đồng ý làm chính thức',
        reason,
        date,
      );
      break;
    }
    case 'refuseInterview': {
      rejectByCandidate(id, 'Ứng viên từ chối phỏng vấn', reason);
      break;
    }
    case 'refuseTrial': {
      answerTrial(id, false, reason);
      break;
    }
    case 'stopDate': {
      setLastWorkingDay(id, date);
      break;
    }
    default: {
      rejectByCandidate(id, 'Ứng viên rút hồ sơ', reason);
    }
  }
  message.success('Đã ghi nhận.');
}

const status = computed(() => candidate.value?.status);
const onProbation = computed(() =>
  [
    'probation',
    'wait_ceo_probation',
    'wait_functional_probation',
    'wait_replan',
  ].includes(status.value ?? ''),
);
const deletable = computed(
  () =>
    status.value === 'pending_review' ||
    (candidate.value !== undefined &&
      ENDED.includes(candidate.value.status) &&
      !candidate.value.employeeId),
);

function remove() {
  visible.value = false;
  removeCandidate(props.id);
  message.success('Đã xóa hồ sơ ứng viên.');
}

function start() {
  simulateStart(props.id);
  message.success('Đã bắt đầu thử việc.');
}

const evaluationColumns = [
  {
    customRender: ({ text }: { text: string }) => dateTimeText(text),
    dataIndex: 'at',
    title: 'Thời gian',
    width: 150,
  },
  { key: 'level', title: 'Cấp đánh giá', width: 170 },
  { dataIndex: 'positionName', title: 'Vị trí', width: 160 },
  { key: 'result', title: 'Kết quả', width: 120 },
  { dataIndex: 'comment', title: 'Nhận xét, lý do' },
];
</script>

<template>
  <Modal
    v-model:open="visible"
    :title="mode === 'approve' ? 'Xử lý phê duyệt' : 'Hồ sơ ứng viên'"
    width="1000px"
    :footer="null"
    destroy-on-close
  >
    <div v-if="candidate" class="flex flex-col gap-4 py-2">
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 p-4"
      >
        <div class="flex flex-col gap-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-base font-bold">{{ candidate.name }}</span>
            <span class="font-mono text-xs text-muted-foreground">
              {{ candidate.code }}
            </span>
            <Tag class="m-0" :color="CANDIDATE_STATUS[candidate.status].color">
              {{ CANDIDATE_STATUS[candidate.status].text }}
            </Tag>
          </div>
          <span class="text-sm text-muted-foreground">
            {{ positionName(candidate.positionId) }} ·
            {{ departmentOf(candidate.departmentId).name }}
          </span>
        </div>
        <Button
          v-if="candidate.employeeId"
          @click="
            router.push(`/employee-records/history/${candidate.employeeId}`)
          "
        >
          <template #icon>
            <IconifyIcon icon="lucide:id-card" class="size-4" />
          </template>
          Mở hồ sơ nhân sự
        </Button>
      </div>

      <Alert
        v-if="candidate.reason && ENDED.includes(candidate.status)"
        show-icon
        type="error"
        :message="`Lý do: ${candidate.reason}`"
      />

      <Tabs v-model:active-key="tab">
        <Tabs.TabPane key="info" tab="Thông tin">
          <Descriptions
            bordered
            size="small"
            :column="{ lg: 2, md: 2, sm: 1, xl: 2, xs: 1 }"
          >
            <DescriptionsItem label="Số điện thoại">
              {{ candidate.phone }}
            </DescriptionsItem>
            <DescriptionsItem label="Email">
              {{ candidate.email }}
            </DescriptionsItem>
            <DescriptionsItem label="Nguồn ứng viên">
              {{ candidate.source }}
            </DescriptionsItem>
            <DescriptionsItem label="Ngày tạo">
              {{ dateTimeText(candidate.createdAt) }}
            </DescriptionsItem>
            <DescriptionsItem label="CV">
              <span class="inline-flex items-center gap-1 text-primary">
                <IconifyIcon icon="lucide:paperclip" class="size-3.5" />
                {{ candidate.cvFile }}
              </span>
            </DescriptionsItem>
            <DescriptionsItem label="Ghi chú">
              {{ candidate.note || '-' }}
            </DescriptionsItem>
          </Descriptions>
        </Tabs.TabPane>
        <Tabs.TabPane key="scores" tab="Kết quả phỏng vấn">
          <ScoreTable :sheets="sheets" />
        </Tabs.TabPane>
        <Tabs.TabPane key="probation" tab="Thử việc">
          <Descriptions
            v-if="candidate.probation.plan"
            bordered
            size="small"
            :column="{ lg: 2, md: 2, sm: 1, xl: 2, xs: 1 }"
          >
            <DescriptionsItem label="Vị trí thử việc">
              {{ positionName(candidate.probation.plan.positionId) }}
            </DescriptionsItem>
            <DescriptionsItem label="Bộ phận">
              {{ departmentOf(candidate.probation.plan.departmentId).name }}
            </DescriptionsItem>
            <DescriptionsItem label="Thời gian">
              {{ dateText(candidate.probation.plan.startDate) }} đến
              {{ dateText(candidate.probation.plan.endDate) }}
            </DescriptionsItem>
            <DescriptionsItem label="Chế độ">
              {{ candidate.probation.plan.mode }}
            </DescriptionsItem>
            <DescriptionsItem
              v-if="candidate.probation.officialDate"
              label="Ngày chính thức"
            >
              {{ dateText(candidate.probation.officialDate) }}
            </DescriptionsItem>
            <DescriptionsItem
              v-if="candidate.probation.lastWorkingDay"
              label="Ngày làm việc cuối"
            >
              {{ dateText(candidate.probation.lastWorkingDay) }}
            </DescriptionsItem>
          </Descriptions>
          <p v-else class="m-0 text-sm text-muted-foreground">
            Chưa có lịch thử việc còn hiệu lực.
          </p>
          <p
            v-for="past in candidate.probation.pastPlans"
            :key="past.positionId"
            class="mb-0 mt-2 text-xs text-muted-foreground"
          >
            Đã thử việc: {{ positionName(past.positionId) }},
            {{ departmentOf(past.departmentId).name }}, từ
            {{ dateText(past.startDate) }}.
          </p>
          <Table
            v-if="candidate.probation.evaluations.length > 0"
            bordered
            class="mt-3"
            :columns="evaluationColumns"
            :data-source="candidate.probation.evaluations"
            :pagination="false"
            row-key="at"
            :scroll="{ x: 800 }"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'level'">
                <div class="flex flex-col text-xs">
                  <span class="font-medium">{{
                    PROBATION_LEVEL[record.level as ProbationLevel]
                  }}</span>
                  <span class="text-muted-foreground">{{ record.actor }}</span>
                </div>
              </template>
              <Tag
                v-else-if="column.key === 'result'"
                class="m-0"
                :color="
                  PROBATION_RESULT[record.result as ProbationResult].color
                "
              >
                {{ PROBATION_RESULT[record.result as ProbationResult].text }}
              </Tag>
            </template>
          </Table>
        </Tabs.TabPane>
        <Tabs.TabPane key="history" tab="Lịch sử xử lý">
          <HistoryTimeline :items="candidate.history" />
        </Tabs.TabPane>
      </Tabs>

      <!-- Người duyệt -->
      <div v-if="decision" class="border-t border-border pt-4">
        <template v-if="decision.type === 'probation'">
          <Radio.Group v-model:value="result" class="mb-3">
            <Radio value="pass">Đạt</Radio>
            <Radio value="fail">Không đạt</Radio>
            <Radio value="unfit">Chưa phù hợp</Radio>
          </Radio.Group>
          <Alert
            v-if="result === 'unfit'"
            class="mb-3"
            show-icon
            type="warning"
            message="Chỉ dùng khi nhân sự đổi sang vị trí khác, không dùng để kéo dài thử việc ở vị trí hiện tại."
          />
          <Checkbox
            v-if="result === 'unfit' && decision.level === 'dept'"
            v-model:checked="agreedToMove"
            class="mb-3"
          >
            Đã trao đổi, nhân sự đồng ý thử việc ở vị trí khác
          </Checkbox>
        </template>
        <Input.TextArea
          v-model:value="comment"
          aria-label="Nhận xét"
          placeholder="Nhận xét, lý do"
          :rows="2"
        />
        <div class="mt-3 flex flex-wrap items-center justify-end gap-2">
          <span class="mr-auto text-xs text-muted-foreground">
            Xử lý với tư cách <b>{{ decision.actor }}</b> ({{ decision.title }})
          </span>
          <Button @click="visible = false">Đóng</Button>
          <Button
            v-if="decision.type === 'probation'"
            type="primary"
            @click="evaluate"
          >
            Gửi đánh giá
          </Button>
          <template v-else>
            <Button danger @click="decide(false)">Từ chối</Button>
            <Button type="primary" @click="decide(true)">Duyệt</Button>
          </template>
        </div>
      </div>

      <!-- HR -->
      <div
        v-else-if="mode === 'hr'"
        class="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4"
      >
        <Popconfirm
          v-if="deletable"
          title="Xóa hồ sơ ứng viên này?"
          ok-text="Xóa"
          cancel-text="Hủy"
          @confirm="remove"
        >
          <Button class="mr-auto" danger type="text">Xóa hồ sơ</Button>
        </Popconfirm>
        <Button
          v-if="
            WITHDRAWABLE.includes(candidate.status) &&
            candidate.status !== 'approved'
          "
          @click="ask('withdraw')"
        >
          Ứng viên rút hồ sơ
        </Button>
        <Button
          v-if="!ENDED.includes(candidate.status) && !candidate.employeeId"
          @click="formOpen = true"
        >
          Sửa hồ sơ
        </Button>

        <template v-if="status === 'approved'">
          <Button danger @click="ask('refuseInterview')">
            Từ chối phỏng vấn
          </Button>
          <Button type="primary" @click="criteriaOpen = true">
            Đồng ý, tạo phiếu phỏng vấn
          </Button>
        </template>
        <Button
          v-if="
            ['wait_schedule', 'wait_confirm', 'scheduled'].includes(
              candidate.status,
            )
          "
          @click="criteriaOpen = true"
        >
          Phiếu phỏng vấn
        </Button>
        <Button
          v-if="status === 'wait_schedule'"
          type="primary"
          @click="router.push('/recruitment/interviews')"
        >
          Lập lịch phỏng vấn
        </Button>
        <template v-if="status === 'wait_evaluation'">
          <Button @click="ask('absent')">Vắng, lập lịch lại</Button>
          <Button danger @click="ask('absentEnd')">Vắng, kết thúc</Button>
        </template>
        <template v-if="status === 'wait_trial_confirm'">
          <Button danger @click="ask('refuseTrial')">Từ chối thử việc</Button>
          <Button type="primary" @click="answerTrial(id, true, '')">
            Đồng ý thử việc
          </Button>
        </template>
        <template v-if="status === 'wait_probation'">
          <Button danger @click="ask('refuseTrial')">Từ chối thử việc</Button>
          <Button type="primary" @click="planOpen = true">
            {{
              candidate.probation.plan
                ? 'Sửa lịch thử việc'
                : 'Cập nhật lịch thử việc'
            }}
          </Button>
        </template>
        <template v-if="status === 'wait_official_confirm'">
          <Button danger @click="ask('noOfficial')">Không đồng ý</Button>
          <Button type="primary" @click="agreeOfficial(id)">
            Đồng ý làm chính thức
          </Button>
        </template>
        <Button v-if="onProbation" @click="ask('leave')"> Nghỉ giữa kỳ </Button>
        <template v-if="status === 'wait_replan'">
          <Button danger @click="ask('noMove')">Không đồng ý đổi vị trí</Button>
          <Button type="primary" @click="planOpen = true">
            Cập nhật lịch thử việc mới
          </Button>
        </template>
        <Button
          v-if="
            candidate.employeeId &&
            ENDED.includes(candidate.status) &&
            !candidate.probation.lastWorkingDay
          "
          type="primary"
          @click="ask('stopDate')"
        >
          Nhập ngày làm việc cuối
        </Button>
        <Button
          v-if="
            ['wait_probation', 'wait_replan'].includes(candidate.status) &&
            candidate.probation.plan
          "
          type="dashed"
          @click="start"
        >
          Giả lập: đến ngày bắt đầu
        </Button>
      </div>
    </div>

    <template v-if="candidate">
      <CandidateFormModal v-model:open="formOpen" :candidate="candidate" />
      <CriteriaModal v-model:open="criteriaOpen" :candidate="candidate" />
      <PlanModal v-model:open="planOpen" :candidate="candidate" />
      <ReasonModal
        v-model:open="promptOpen"
        v-bind="PROMPTS[prompt]"
        @submit="submitPrompt"
      />
    </template>
  </Modal>
</template>
