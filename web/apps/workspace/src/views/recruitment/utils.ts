import type {
  Candidate,
  CandidateStatus,
  Department,
  HistoryItem,
  MemberResponse,
  PositionGroup,
  ProbationLevel,
  ProbationResult,
  ScoreSheet,
  SessionStatus,
  SheetStatus,
} from './types';

import dayjs from 'dayjs';

import { mockOrganizations, mockPositions } from '#/mocks/data';
import { required } from '#/views/employee-records/utils';

export interface TagMeta {
  color: string;
  text: string;
}

export const HR = 'Vũ Thanh Trúc';
export const CTO = 'Lý Minh Triết';
export const CFO = 'Lê Thu Hà';
export const CEO = 'Trần Anh Tuấn';

function organizationId(name: string) {
  return required(mockOrganizations.find((item) => item.name === name)).id;
}

export const DEPARTMENTS: Department[] = [
  {
    block: 'tech',
    head: 'Trần Quốc Bảo',
    id: organizationId('Phòng Phát triển Phần mềm'),
    name: 'Phòng Phát triển Phần mềm',
  },
  {
    block: 'tech',
    head: 'Đặng Nhật Nam',
    id: organizationId('Phòng Sản phẩm & Thiết kế'),
    name: 'Phòng Sản phẩm & Thiết kế',
  },
  {
    block: 'other',
    head: 'Vũ Thanh Trúc',
    id: organizationId('Phòng Nhân sự & Hành chính'),
    name: 'Phòng Nhân sự & Hành chính',
  },
  {
    block: 'other',
    head: 'Hồ Đức Long',
    id: organizationId('Phòng Kinh doanh & Đối ngoại'),
    name: 'Phòng Kinh doanh & Đối ngoại',
  },
];

export const INTERVIEWERS = [
  'Trần Quốc Bảo',
  'Lê Hoàng Yến',
  'Phạm Gia Huy',
  'Vũ Thanh Trúc',
  'Đặng Nhật Nam',
  'Bùi Khánh Linh',
  'Hồ Đức Long',
];

export const SOURCES = [
  'TopCV',
  'VietnamWorks',
  'LinkedIn',
  'Giới thiệu nội bộ',
  'Website công ty',
  'Ngày hội việc làm',
];

export const PROBATION_MODES = [
  'Toàn thời gian tại văn phòng',
  'Kết hợp tại văn phòng và từ xa',
  'Bán thời gian',
];

/** Thời gian thử việc tối đa theo Điều 25 Bộ luật Lao động 2019. */
export const POSITION_GROUPS: Record<
  PositionGroup,
  { label: string; maxDays: number }
> = {
  college: { label: 'Cần trình độ cao đẳng trở lên', maxDays: 60 },
  intermediate: {
    label: 'Cần trình độ trung cấp, công nhân kỹ thuật, nhân viên nghiệp vụ',
    maxDays: 30,
  },
  manager: { label: 'Người quản lý doanh nghiệp', maxDays: 180 },
  other: { label: 'Công việc khác (06 ngày làm việc)', maxDays: 6 },
};

export const departmentOptions = DEPARTMENTS.map((item) => ({
  label: item.name,
  value: item.id,
}));
export const positionOptions = mockPositions.map((item) => ({
  label: item.name,
  value: item.id,
}));

export function departmentOf(id: string) {
  return required(DEPARTMENTS.find((item) => item.id === id));
}
export function positionName(id: string) {
  return mockPositions.find((item) => item.id === id)?.name ?? '';
}

export function functionalApprover(departmentId: string) {
  return departmentOf(departmentId).block === 'tech'
    ? { name: CTO, title: 'CTO' }
    : { name: CFO, title: 'CFO' };
}

export const CANDIDATE_STATUS: Record<CandidateStatus, TagMeta> = {
  approved: { color: 'cyan', text: 'Đã duyệt' },
  failed_interview: { color: 'error', text: 'Trượt phỏng vấn' },
  failed_probation: { color: 'error', text: 'Trượt thử việc' },
  official: { color: 'success', text: 'Chính thức' },
  pending_review: { color: 'processing', text: 'Chờ duyệt' },
  probation: { color: 'blue', text: 'Thử việc' },
  refused_official: { color: 'default', text: 'Từ chối chính thức' },
  refused_trial: { color: 'default', text: 'Từ chối thử việc' },
  rejected: { color: 'error', text: 'Từ chối' },
  scheduled: { color: 'cyan', text: 'Có lịch PV' },
  wait_ceo: { color: 'processing', text: 'Chờ CEO duyệt' },
  wait_ceo_probation: { color: 'processing', text: 'Chờ CEO duyệt thử việc' },
  wait_confirm: { color: 'gold', text: 'Chờ xác nhận lịch PV' },
  wait_evaluation: { color: 'purple', text: 'Chờ kết quả đánh giá' },
  wait_functional: { color: 'processing', text: 'Chờ CTO/CFO duyệt' },
  wait_functional_probation: {
    color: 'processing',
    text: 'Chờ CTO/CFO duyệt thử việc',
  },
  wait_official_confirm: { color: 'gold', text: 'Chờ xác nhận chính thức' },
  wait_probation: { color: 'cyan', text: 'Chờ thử việc' },
  wait_replan: { color: 'warning', text: 'Chờ cập nhật lịch thử việc' },
  wait_schedule: { color: 'gold', text: 'Chờ lịch PV' },
  wait_trial_confirm: { color: 'gold', text: 'Chờ xác nhận thử việc' },
};

export const PROBATION_STATUSES: CandidateStatus[] = [
  'wait_probation',
  'probation',
  'wait_official_confirm',
  'wait_functional_probation',
  'wait_ceo_probation',
  'wait_replan',
  'official',
  'failed_probation',
  'refused_official',
];

/** Trạng thái còn trước khi CEO duyệt, ứng viên được rút hồ sơ (BR-HR-REC-13). */
export const WITHDRAWABLE: CandidateStatus[] = [
  'pending_review',
  'approved',
  'wait_schedule',
  'wait_confirm',
  'scheduled',
  'wait_evaluation',
  'wait_functional',
  'wait_ceo',
];

/** Hồ sơ đã kết thúc mà không được tuyển. */
export const ENDED: CandidateStatus[] = [
  'rejected',
  'failed_interview',
  'refused_trial',
  'failed_probation',
  'refused_official',
];

export const SESSION_STATUS: Record<SessionStatus, TagMeta> = {
  canceled: { color: 'default', text: 'Đã hủy' },
  confirming: { color: 'gold', text: 'Chờ xác nhận tham gia' },
  done: { color: 'success', text: 'Đã chọn ứng viên' },
  planned: { color: 'cyan', text: 'Đã có kế hoạch' },
  reschedule: { color: 'error', text: 'Cần lập lịch mới' },
  selecting: { color: 'purple', text: 'Chờ chọn ứng viên' },
};

export const RESPONSE: Record<MemberResponse, TagMeta> = {
  declined: { color: 'error', text: 'Từ chối' },
  expired: { color: 'default', text: 'Quá hạn phản hồi' },
  joined: { color: 'success', text: 'Tham gia' },
  pending: { color: 'gold', text: 'Chờ phản hồi' },
};

export const SHEET_STATUS: Record<SheetStatus, TagMeta> = {
  absent: { color: 'default', text: 'Không tham gia' },
  draft: { color: 'gold', text: 'Bản nháp' },
  none: { color: 'default', text: 'Chưa đánh giá' },
  submitted: { color: 'success', text: 'Đã gửi' },
};

export const PROBATION_RESULT: Record<ProbationResult, TagMeta> = {
  fail: { color: 'error', text: 'Không đạt' },
  pass: { color: 'success', text: 'Đạt' },
  unfit: { color: 'warning', text: 'Chưa phù hợp' },
};

export const PROBATION_LEVEL: Record<ProbationLevel, string> = {
  ceo: 'CEO',
  dept: 'Trưởng bộ phận',
  functional: 'CTO/CFO',
};

export const TONE_COLOR: Record<HistoryItem['tone'], string> = {
  bad: 'red',
  good: 'green',
  info: 'blue',
  warn: 'orange',
};

export function nowText() {
  return dayjs().format('YYYY-MM-DD HH:mm');
}
export function todayText() {
  return dayjs().format('YYYY-MM-DD');
}
export function dateText(value: string) {
  return dayjs(value).format('DD/MM/YYYY');
}

export function dateTimeText(value: string) {
  return dayjs(value).format('DD/MM/YYYY HH:mm');
}

/** Điểm theo thang 10, tính theo trọng số tiêu chí của phiếu. */
export function sheetScore(sheet: ScoreSheet) {
  const total = sheet.criteria.reduce((sum, item) => sum + item.weight, 0);
  if (total === 0) return 0;
  const sum = sheet.criteria.reduce(
    (value, item) => value + (sheet.scores[item.id] ?? 0) * item.weight,
    0,
  );
  return Math.round((sum / total) * 100) / 100;
}

export function averageScore(sheets: ScoreSheet[]) {
  const submitted = sheets.filter((item) => item.status === 'submitted');
  if (submitted.length === 0) return null;
  const sum = submitted.reduce((value, item) => value + sheetScore(item), 0);
  return Math.round((sum / submitted.length) * 100) / 100;
}

export function daysLeft(candidate: Candidate) {
  const end = candidate.probation.plan?.endDate;
  return end ? dayjs(end).diff(dayjs(todayText()), 'day') : null;
}
