<script setup lang="ts">
import type { HistoryItem } from '../types';

import { computed } from 'vue';

import { Empty, Timeline } from 'ant-design-vue';

import { dateTimeText, TONE_COLOR } from '../utils';

const props = defineProps<{ items: HistoryItem[] }>();
const ordered = computed(() => props.items.toReversed());
</script>

<template>
  <Empty
    v-if="ordered.length === 0"
    :image="Empty.PRESENTED_IMAGE_SIMPLE"
    description="Chưa có lịch sử."
  />
  <Timeline v-else class="pl-1 pt-2">
    <Timeline.Item
      v-for="(item, index) in ordered"
      :key="index"
      :color="TONE_COLOR[item.tone]"
    >
      <div class="flex flex-wrap items-baseline gap-x-2">
        <span class="text-sm font-medium">{{ item.action }}</span>
        <span class="text-xs text-muted-foreground">
          {{ item.actor }} · {{ dateTimeText(item.at) }}
        </span>
      </div>
      <p
        v-if="item.comment"
        class="m-0 mt-1 rounded border border-border/50 bg-muted/40 p-2 text-xs text-muted-foreground"
      >
        {{ item.comment }}
      </p>
    </Timeline.Item>
  </Timeline>
</template>
