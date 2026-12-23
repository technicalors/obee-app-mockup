<script setup lang="ts">
import type { InterviewSession, ScoreSheet } from '../../types';

import { computed, ref, watch } from 'vue';

import {
  Alert,
  Button,
  Input,
  InputNumber,
  message,
  Modal,
} from 'ant-design-vue';

import { useRecruitment } from '../../store';
import { sheetScore } from '../../utils';

const props = defineProps<{
  open: boolean;
  session: InterviewSession;
  sheet: ScoreSheet;
}>();
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const { candidateById, saveSheet } = useRecruitment();

const visible = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value),
});
const scores = ref<Record<string, number>>({});
const comment = ref('');

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    scores.value = { ...props.sheet.scores };
    comment.value = props.sheet.comment;
  },
  { immediate: true },
);

const candidate = computed(() => candidateById(props.sheet.candidateId));
const isKey = computed(
  () =>
    props.session.members.find((item) => item.name === props.sheet.member)?.key,
);
const total = computed(() =>
  sheetScore({ ...props.sheet, scores: scores.value }),
);

function save(status: 'absent' | 'draft' | 'submitted') {
  if (
    status === 'submitted' &&
    props.sheet.criteria.some(
      (item) => typeof scores.value[item.id] !== 'number',
    )
  ) {
    message.error('Chấm điểm đủ các tiêu chí trước khi gửi.');
    return;
  }
  saveSheet(
    props.session.id,
    {
      candidateId: props.sheet.candidateId,
      comment: comment.value.trim(),
      member: props.sheet.member,
      scores: scores.value,
    },
    status,
  );
  const text = {
    absent: 'Đã ghi nhận không tham gia phỏng vấn.',
    draft: 'Đã lưu nháp.',
    submitted: 'Đã gửi đánh giá chính thức.',
  };
  message.success(text[status]);
  visible.value = false;
}
</script>

<template>
  <Modal
    v-model:open="visible"
    :title="`Phiếu đánh giá - ${candidate?.name ?? ''}`"
    width="600px"
    destroy-on-close
  >
    <Alert
      class="mb-4"
      show-icon
      type="info"
      :message="`Đánh giá với tư cách ${sheet.member}. Thang điểm 10. Sau khi gửi chính thức không sửa được.`"
    />
    <div
      v-for="criterion in sheet.criteria"
      :key="criterion.id"
      class="mb-2 grid grid-cols-[1fr_110px] items-center gap-3"
    >
      <span class="text-sm">
        {{ criterion.name }}
        <span class="text-xs text-muted-foreground">
          ({{ criterion.weight }}%)
        </span>
      </span>
      <InputNumber
        v-model:value="scores[criterion.id]"
        :aria-label="criterion.name"
        class="w-full"
        :max="10"
        :min="0"
        :step="0.5"
      />
    </div>
    <p class="my-3 text-right text-sm">
      Điểm theo trọng số: <b class="text-primary">{{ total }}</b>
    </p>
    <Input.TextArea
      v-model:value="comment"
      aria-label="Nhận xét"
      placeholder="Nhận xét về ứng viên"
      :rows="3"
    />
    <template #footer>
      <Button v-if="!isKey" class="float-left" @click="save('absent')">
        Tôi không tham gia
      </Button>
      <Button @click="save('draft')">Lưu nháp</Button>
      <Button type="primary" @click="save('submitted')">Gửi chính thức</Button>
    </template>
  </Modal>
</template>
