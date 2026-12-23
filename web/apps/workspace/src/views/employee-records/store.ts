import type {
  EmployeeRecord,
  EmploymentStage,
  EmploymentStageKind,
  NewEmployeeInput,
  PersonalInfoForm,
  RecordEntry,
  SectionKey,
  ViewRole,
} from './types';

import type { User } from '#/api';

import { computed, ref } from 'vue';

import dayjs from 'dayjs';

import {
  mockOrganizations,
  mockPositions,
  mockRoles,
  mockUsers,
} from '#/mocks/data';

import { required } from './utils';

export const HR_NAME = 'Vũ Thanh Trúc';

export const ROLE_OPTIONS: Array<{ label: string; value: ViewRole }> = [
  { label: 'HR', value: 'hr' },
  { label: 'CEO', value: 'ceo' },
  { label: 'CTO (khối kỹ thuật)', value: 'cto' },
  { label: 'Trưởng bộ phận (Phát triển Phần mềm)', value: 'dept' },
  { label: 'Nhân viên', value: 'employee' },
];

export const STAGE_META: Record<
  EmploymentStageKind,
  { color: string; text: string }
> = {
  internship: { color: 'purple', text: 'Thực tập' },
  official: { color: 'success', text: 'Chính thức' },
  probation: { color: 'processing', text: 'Thử việc' },
  resigned: { color: 'default', text: 'Nghỉ việc' },
};

export const SECTION_LABELS: Record<SectionKey, string> = {
  achievements: 'Thành tích',
  'education-history': 'Quá trình học tập',
  'hr-notes': 'Ghi chép nhân sự',
  'work-history': 'Quá trình công tác',
};

/** Người đang xem khi chọn vai trò Nhân viên: tài khoản đăng nhập mặc định của mockup. */
const SELF_ID = required(mockUsers[0]).id;
/** Khối Công nghệ & Sản phẩm: phạm vi của CTO. */
const TECH_BLOCK_ID = required(mockOrganizations[2]).id;
/** Phòng Phát triển Phần mềm: phạm vi của Trưởng bộ phận xem thử. */
const DEPT_ID = required(mockOrganizations[3]).id;

const viewRole = ref<ViewRole>('hr');
const records = ref<Record<string, EmployeeRecord>>({});

let nextId = 0;
function uid(prefix: string) {
  nextId += 1;
  return `${prefix}-${Date.now()}-${nextId}`;
}

const today = () => dayjs().format('YYYY-MM-DD');
const now = () => dayjs().format('YYYY-MM-DD HH:mm');

function organizationOf(id: string) {
  return mockOrganizations.find((item) => item.id === id);
}
function positionOf(id: string) {
  return mockPositions.find((item) => item.id === id);
}

/** Bộ phận `id` nằm trong bộ phận `rootId` hoặc trực thuộc nó. */
function isWithin(id: null | string, rootId: string): boolean {
  let current = id;
  while (current) {
    if (current === rootId) return true;
    current = organizationOf(current)?.parent_id ?? null;
  }
  return false;
}

/** BR-HR-EMP-02, 03 và bảng phân quyền: hồ sơ nào nằm trong phạm vi của vai trò. */
export function isInScope(
  user: Pick<User, 'id' | 'organization_id'>,
  role: ViewRole,
) {
  if (role === 'hr' || role === 'ceo') return true;
  if (role === 'employee') return user.id === SELF_ID;
  return isWithin(
    user.organization_id,
    role === 'cto' ? TECH_BLOCK_ID : DEPT_ID,
  );
}

function emptyRecord(
  stage: EmploymentStageKind,
  startedOn: string,
): EmployeeRecord {
  return {
    attendance: [],
    changeLog: [],
    overtime: [],
    rank: '',
    reviews: [],
    sections: {
      achievements: [],
      'education-history': [],
      'hr-notes': [],
      'work-history': [],
    },
    sensitiveLog: [],
    stages: [{ id: uid('stage'), stage, startedOn }],
  };
}

function workEntry(user: User, date: string, note: string): RecordEntry {
  return {
    date,
    id: uid('entry'),
    note,
    organizationId: user.organization_id ?? undefined,
    position: user.profile?.position?.name,
    positionDepartment: user.organization?.name,
    positionId: user.profile?.position_id ?? undefined,
  };
}

function seedRecord(user: User, index: number): EmployeeRecord {
  const record = emptyRecord('probation', '2023-01-15');
  const officialOn = user.profile?.starting_date ?? '2023-03-16';
  const first = workEntry(user, '2023-01-15', 'Tiếp nhận thử việc');
  if (index === 1) {
    const origin = required(mockOrganizations[5]);
    first.organizationId = origin.id;
    first.positionDepartment = origin.name;
  }
  record.rank = ['M2', 'S2', 'S1', 'S1', 'M1', 'S1', 'J2', 'S2'][index] ?? 'J1';
  record.stages.push({
    id: uid('stage'),
    stage: 'official',
    startedOn: officialOn,
  });
  record.sections['work-history'] = [
    first,
    workEntry(
      user,
      index === 1 ? '2025-04-01' : '2023-03-16',
      index === 1 ? 'Điều chuyển theo nhu cầu dự án' : 'Bổ nhiệm chính thức',
    ),
  ];
  record.sections['education-history'] = [
    {
      content: 'Đại học Bách khoa TP. Hồ Chí Minh',
      date: '2017-06-30',
      id: uid('entry'),
      level: 'Đại học',
      note: 'Tốt nghiệp loại Khá',
    },
    {
      content: 'Tiếng Nhật trung cấp',
      date: '2024-07-07',
      id: uid('entry'),
      level: 'N3',
      note: '',
    },
  ];
  record.sections.achievements = [
    {
      award:
        index % 2 === 0
          ? 'Nhân viên xuất sắc năm 2025'
          : 'Sáng kiến cải tiến năm 2025',
      date: '2025-12-26',
      id: uid('entry'),
      note: 'Khen thưởng cấp công ty',
    },
  ];
  record.sections['hr-notes'] = [
    {
      content: 'Hoàn thành khóa đào tạo an toàn thông tin.',
      date: '2026-03-12',
      id: uid('entry'),
      note: '',
      year: 2026,
    },
    {
      content: 'Tham gia hướng dẫn 2 nhân sự mới của bộ phận.',
      date: '2025-08-20',
      id: uid('entry'),
      note: 'Trưởng bộ phận đề nghị ghi nhận',
      year: 2025,
    },
  ];
  const base = 3.6 + (index % 5) * 0.2;
  record.reviews = [
    ['2026 - Kỳ 2 (tháng 10)', 0.2],
    ['2026 - Kỳ 1 (tháng 4)', 0.1],
    ['2025 - Kỳ 2 (tháng 10)', 0],
  ].map(([period, delta]) => {
    const score = Math.round((base + Number(delta)) * 10) / 10;
    return { grade: score >= 4 ? 'A' : 'B', period: String(period), score };
  });
  record.attendance = [
    {
      absentDays: 0,
      lateTimes: index % 4,
      leaveDays: 4,
      period: '2026 - Kỳ 2 (tháng 10)',
      workDays: 124,
    },
    {
      absentDays: index % 2,
      lateTimes: 2,
      leaveDays: 3,
      period: '2026 - Kỳ 1 (tháng 4)',
      workDays: 118,
    },
    {
      absentDays: 0,
      lateTimes: 1,
      leaveDays: 5,
      period: '2025 - Kỳ 2 (tháng 10)',
      workDays: 123,
    },
  ];
  record.overtime = [
    { fiscalYear: '2026', hours: 36 + index * 5 },
    { fiscalYear: '2025', hours: 52 + index * 3 },
  ];
  record.changeLog = [
    {
      action: 'Thêm',
      actor: HR_NAME,
      after: 'Hoàn thành khóa đào tạo an toàn thông tin.',
      at: '2026-03-12 09:20',
      section: SECTION_LABELS['hr-notes'],
    },
  ];
  return record;
}

for (const [index, user] of mockUsers.entries()) {
  records.value[user.id] = seedRecord(user, index);
}

/** Tài khoản tạo từ màn Người dùng chưa có hồ sơ: khởi tạo hồ sơ rỗng khi mở lần đầu. */
export function recordOf(userId: string): EmployeeRecord {
  const existing = records.value[userId];
  if (existing) return existing;
  const user = mockUsers.find((item) => item.id === userId);
  records.value[userId] = emptyRecord(
    'official',
    user?.profile?.joined_at ?? today(),
  );
  return required(records.value[userId]);
}

export function currentStage(userId: string): EmploymentStageKind {
  const stages = recordOf(userId).stages;
  const reached = stages.filter((item) => item.startedOn <= today());
  return required(reached.at(-1) ?? stages[0]).stage;
}

function log(
  userId: string,
  action: 'Sửa' | 'Thêm' | 'Xóa',
  section: string,
  before?: string,
  after?: string,
) {
  recordOf(userId).changeLog.unshift({
    action,
    actor: HR_NAME,
    after,
    at: now(),
    before,
    section,
  });
}

function describe(entry: RecordEntry): string {
  const main = entry.positionDepartment
    ? `${entry.positionDepartment} - ${entry.position}`
    : [entry.award ?? entry.content, entry.level].filter(Boolean).join(' - ');
  return `${entry.date}: ${main}`;
}

/** BR-HR-EMP-19: bộ phận, chức vụ hiện tại lấy theo dòng công tác mới nhất đã đến ngày hiệu lực. */
export function applyCurrentWork(userId: string) {
  const user = mockUsers.find((item) => item.id === userId);
  const latest = recordOf(userId)
    .sections['work-history'].filter(
      (item) => item.organizationId && item.date <= today(),
    )
    .toSorted((a, b) => a.date.localeCompare(b.date))
    .at(-1);
  if (!user?.profile || !latest) return;
  const organization = organizationOf(latest.organizationId ?? '');
  const position = positionOf(latest.positionId ?? '');
  if (organization) {
    user.organization = organization;
    user.organization_id = organization.id;
  }
  if (position) {
    user.profile.position = position;
    user.profile.position_id = position.id;
  }
}

function saveEntry(userId: string, section: SectionKey, entry: RecordEntry) {
  const list = recordOf(userId).sections[section];
  const value = { ...entry };
  if (section === 'work-history') {
    value.positionDepartment = organizationOf(entry.organizationId ?? '')?.name;
    value.position = positionOf(entry.positionId ?? '')?.name;
  }
  const index = list.findIndex((item) => item.id === entry.id);
  if (index === -1) {
    value.id = uid('entry');
    list.push(value);
    log(userId, 'Thêm', SECTION_LABELS[section], undefined, describe(value));
  } else {
    log(
      userId,
      'Sửa',
      SECTION_LABELS[section],
      describe(required(list[index])),
      describe(value),
    );
    list[index] = value;
  }
  if (section === 'work-history') applyCurrentWork(userId);
}

function removeEntry(userId: string, section: SectionKey, id: string) {
  const list = recordOf(userId).sections[section];
  const index = list.findIndex((item) => item.id === id);
  if (index === -1) return;
  log(userId, 'Xóa', SECTION_LABELS[section], describe(required(list[index])));
  list.splice(index, 1);
  if (section === 'work-history') applyCurrentWork(userId);
}

const stagesText = (stages: EmploymentStage[]) =>
  stages
    .map((item) => `${STAGE_META[item.stage].text} từ ${item.startedOn}`)
    .join('; ');

function saveStages(userId: string, stages: EmploymentStage[]) {
  const record = recordOf(userId);
  const sorted = stages.toSorted((a, b) =>
    a.startedOn.localeCompare(b.startedOn),
  );
  const before = stagesText(record.stages);
  const after = stagesText(sorted);
  if (before === after) return;
  record.stages = sorted;
  const profile = mockUsers.find((item) => item.id === userId)?.profile;
  if (profile) {
    profile.starting_date =
      sorted.find((item) => item.stage === 'official')?.startedOn ?? null;
  }
  log(userId, 'Sửa', 'Giai đoạn làm việc', before, after);
}

/** Dùng cho quy trình thử việc: thêm một giai đoạn kế tiếp vào hồ sơ đã có. */
export function addStage(
  userId: string,
  stage: EmploymentStageKind,
  startedOn: string,
) {
  saveStages(userId, [
    ...recordOf(userId).stages.filter((item) => item.startedOn < startedOn),
    { id: uid('stage'), stage, startedOn },
  ]);
}

/** Dùng cho quy trình thử việc: ghi nhận vị trí mới vào Quá trình công tác. */
export function addWorkHistory(
  userId: string,
  input: {
    date: string;
    note: string;
    organizationId: string;
    positionId: string;
  },
) {
  saveEntry(userId, 'work-history', { ...input, id: '' });
}

export function validateIdentity(
  input: { birthday: string; citizenId: string; code: string },
  exceptId?: string,
): Partial<Record<'birthday' | 'citizenId' | 'code', string>> {
  const errors: Partial<Record<'birthday' | 'citizenId' | 'code', string>> = {};
  const others = mockUsers.filter((item) => item.id !== exceptId);
  if (!input.code.trim()) {
    errors.code = 'Nhập mã nhân viên.';
  } else if (
    others.some(
      (item) =>
        item.profile?.code.toLowerCase() === input.code.trim().toLowerCase(),
    )
  ) {
    errors.code = 'Mã nhân viên đã được sử dụng.';
  }
  if (!input.birthday) errors.birthday = 'Chọn ngày sinh.';
  else if (input.birthday > today())
    errors.birthday = 'Ngày sinh không được ở tương lai.';
  if (!/^\d{12}$/.test(input.citizenId)) {
    errors.citizenId = 'CCCD gồm 12 chữ số.';
  } else if (
    others.some(
      (item) => item.profile?.citizen_identification_card === input.citizenId,
    )
  ) {
    errors.citizenId = 'CCCD đã có ở hồ sơ khác.';
  }
  return errors;
}

export function ageOf(birthday: null | string) {
  return birthday ? dayjs().diff(dayjs(birthday), 'year') : null;
}

export function seniorityText(joinedAt: null | string) {
  if (!joinedAt) return null;
  const months = Math.max(0, dayjs().diff(dayjs(joinedAt), 'month'));
  const years = Math.floor(months / 12);
  return [years ? `${years} năm` : '', `${months % 12} tháng`]
    .filter(Boolean)
    .join(' ');
}

const SENSITIVE_FIELDS = {
  bank_account_number: 'Số tài khoản ngân hàng',
  citizen_identification_card: 'CCCD',
} as const;

/** BR-HR-EMP-13, 14: chỉ giữ giá trị hiện tại; CCCD và số tài khoản có nhật ký không kèm giá trị. */
function savePersonal(userId: string, form: PersonalInfoForm, actor: string) {
  const user = mockUsers.find((item) => item.id === userId);
  if (!user?.profile) return;
  const record = recordOf(userId);
  for (const key of Object.keys(SENSITIVE_FIELDS) as Array<
    keyof typeof SENSITIVE_FIELDS
  >) {
    if ((user.profile[key] ?? '') !== form[key]) {
      record.sensitiveLog.unshift({
        actor,
        at: now(),
        field: SENSITIVE_FIELDS[key],
      });
    }
  }
  const { education_level, email, name, rank, sex, ...rest } = form;
  user.name = name;
  user.email = email || null;
  record.rank = rank;
  const profile = user.profile;
  for (const [key, value] of Object.entries(rest)) {
    Object.assign(profile, { [key]: value || null });
  }
  profile.sex = sex ?? null;
  profile.education_level = (education_level ??
    null) as typeof profile.education_level;
  profile.age = ageOf(form.birthday || null);
}

function nextEmployeeCode() {
  let max = 0;
  for (const user of mockUsers) {
    max = Math.max(max, Number(user.profile?.code.replaceAll(/\D/g, '')) || 0);
  }
  return `NV${String(max + 1).padStart(3, '0')}`;
}

/** BR-HR-EMP-01: tạo hồ sơ và tài khoản cùng lúc. */
export function createEmployee(input: NewEmployeeInput, note: string): string {
  const organization = required(organizationOf(input.organizationId));
  const position = required(positionOf(input.positionId));
  const timestamp = new Date().toISOString();
  const username = input.code.trim().toLowerCase();
  const id = `user-${username}`;
  const user: User = {
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
    created_at: timestamp,
    deleted_at: null,
    email: input.email || null,
    email_verified_at: null,
    id,
    matrix_user_id: null,
    name: input.name.trim(),
    organization,
    organization_id: organization.id,
    profile: {
      address: null,
      age: ageOf(input.birthday),
      bank_account_number: null,
      birthday: input.birthday,
      citizen_identification_card: input.citizenId,
      code: input.code.trim(),
      created_at: timestamp,
      dependent_tax_identification_number: null,
      education_level: null,
      employee_type: null,
      health_insurance_card_number: null,
      joined_at: input.joinedAt,
      personal_tax_identification_number: null,
      phone_number: input.phone || null,
      position,
      position_id: position.id,
      seniority: 0,
      sex: input.sex,
      social_insurance_number: null,
      starting_date: input.stage === 'official' ? input.joinedAt : null,
      updated_at: timestamp,
    },
    roles: [required(mockRoles[2])],
    supabase_id: null,
    updated_at: timestamp,
    username,
  };
  mockUsers.push(user);
  const record = emptyRecord(input.stage, input.joinedAt);
  record.sections['work-history'].push(workEntry(user, input.joinedAt, note));
  records.value[id] = record;
  log(id, 'Thêm', 'Hồ sơ nhân sự', undefined, note);
  return id;
}

export function useEmployeeRecords() {
  return {
    canEditAll: computed(() => viewRole.value === 'hr'),
    canEditOwn: computed(() => viewRole.value === 'employee'),
    canViewPrivate: computed(() =>
      ['ceo', 'employee', 'hr'].includes(viewRole.value),
    ),
    createEmployee,
    nextEmployeeCode,
    removeEntry,
    saveEntry,
    savePersonal,
    saveStages,
    viewRole,
  };
}
