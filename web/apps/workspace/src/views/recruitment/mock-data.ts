import type {
  Candidate,
  CandidateStatus,
  Criterion,
  HistoryItem,
  InterviewSession,
  ProbationPlan,
  ScoreSheet,
  SheetStatus,
} from './types';

import dayjs from 'dayjs';

import { mockPositions } from '#/mocks/data';
import { required } from '#/views/employee-records/utils';

import { CEO, DEPARTMENTS, functionalApprover, HR } from './utils';

/** Ngày mẫu tính theo hôm nay để mockup luôn có đủ các mốc đang diễn ra. */
const day = (offset: number) => dayjs().add(offset, 'day').format('YYYY-MM-DD');
const at = (offset: number, time = '09:00') => `${day(offset)} ${time}`;

const position = (name: string) =>
  required(mockPositions.find((item) => item.name === name)).id;
const [DEV, DESIGN, HRD, SALES] = DEPARTMENTS as [
  (typeof DEPARTMENTS)[0],
  (typeof DEPARTMENTS)[0],
  (typeof DEPARTMENTS)[0],
  (typeof DEPARTMENTS)[0],
];

const TECH_CRITERIA: Criterion[] = [
  { id: 'c1', name: 'Kiến thức chuyên môn', weight: 40 },
  { id: 'c2', name: 'Kinh nghiệm thực tế', weight: 25 },
  { id: 'c3', name: 'Tư duy giải quyết vấn đề', weight: 20 },
  { id: 'c4', name: 'Giao tiếp, làm việc nhóm', weight: 15 },
];
const OFFICE_CRITERIA: Criterion[] = [
  { id: 'c1', name: 'Nghiệp vụ chuyên môn', weight: 35 },
  { id: 'c2', name: 'Kinh nghiệm thực tế', weight: 25 },
  { id: 'c3', name: 'Giao tiếp, thuyết phục', weight: 25 },
  { id: 'c4', name: 'Phù hợp văn hóa công ty', weight: 15 },
];

export function defaultCriteria(departmentId: string): Criterion[] {
  const tech =
    DEPARTMENTS.find((item) => item.id === departmentId)?.block === 'tech';
  return (tech ? TECH_CRITERIA : OFFICE_CRITERIA).map((item) => ({ ...item }));
}

let sequence = 0;
const step = (
  offset: number,
  actor: string,
  action: string,
  tone: HistoryItem['tone'] = 'info',
  comment?: string,
): HistoryItem => ({ action, actor, at: at(offset), comment, tone });

function candidate(
  name: string,
  department: (typeof DEPARTMENTS)[0],
  positionText: string,
  status: CandidateStatus,
  created: number,
  source: string,
  extra: Partial<Candidate> = {},
): Candidate {
  sequence += 1;
  const number = String(sequence).padStart(2, '0');
  const history = [step(created, HR, 'Tạo hồ sơ ứng viên')];
  if (status !== 'pending_review' && extra.history === undefined) {
    history.push(
      step(created + 1, department.head, 'Trưởng bộ phận duyệt hồ sơ', 'good'),
    );
  }
  return {
    code: `UV-${dayjs().year()}-${String(sequence).padStart(5, '0')}`,
    createdAt: at(created),
    criteria: defaultCriteria(department.id),
    cvFile: `CV_ung_vien_${number}.pdf`,
    departmentId: department.id,
    email: `ungvien${number}@example.com`,
    id: `candidate-${number}`,
    name,
    note: '',
    phone: `09120000${number}`,
    positionId: position(positionText),
    probation: { evaluations: [], pastPlans: [] },
    source,
    status,
    ...extra,
    history: [...history, ...(extra.history ?? [])],
  };
}

const plan = (
  department: (typeof DEPARTMENTS)[0],
  positionText: string,
  start: number,
  length = 59,
): ProbationPlan => ({
  departmentId: department.id,
  endDate: day(start + length),
  mode: 'Toàn thời gian tại văn phòng',
  positionGroup: 'college',
  positionId: position(positionText),
  startDate: day(start),
});

const approvedTrail = (
  offset: number,
  department: (typeof DEPARTMENTS)[0],
): HistoryItem[] => {
  const functional = functionalApprover(department.id);
  return [
    step(offset - 14, department.head, 'Trưởng bộ phận duyệt hồ sơ', 'good'),
    step(
      offset - 6,
      department.head,
      'Chọn ứng viên đạt và trình duyệt',
      'good',
    ),
    step(
      offset - 5,
      functional.name,
      `${functional.title} duyệt kết quả phỏng vấn`,
      'good',
    ),
    step(offset - 4, CEO, 'CEO duyệt cuối', 'good'),
    step(offset - 2, HR, 'Ứng viên đồng ý thử việc', 'good'),
  ];
};

const deptPass = (offset: number, head: string, positionName: string) => ({
  actor: head,
  at: at(offset, '15:30'),
  comment: 'Hoàn thành tốt công việc được giao, chủ động và đúng hạn.',
  level: 'dept' as const,
  positionName,
  result: 'pass' as const,
});

export const initialCandidates: Candidate[] = [
  candidate(
    'Trịnh Hoài Phương',
    DEV,
    'Backend Developer',
    'pending_review',
    -1,
    'TopCV',
    {
      note: '3 năm kinh nghiệm PHP, Laravel.',
    },
  ),
  candidate(
    'Mai Đức Thắng',
    SALES,
    'Sales Executive',
    'pending_review',
    -2,
    'LinkedIn',
  ),
  candidate(
    'Cao Bảo Ngọc',
    DESIGN,
    'UI/UX Designer',
    'approved',
    -5,
    'Giới thiệu nội bộ',
  ),
  candidate(
    'Lương Quang Minh',
    DEV,
    'Frontend Developer',
    'wait_schedule',
    -7,
    'VietnamWorks',
  ),
  candidate('Tạ Thu Uyên', DEV, 'QA Engineer', 'wait_schedule', -6, 'TopCV'),
  candidate(
    'Phan Tuấn Kiệt',
    DEV,
    'Backend Developer',
    'wait_confirm',
    -9,
    'TopCV',
  ),
  candidate(
    'Đoàn Khánh Vy',
    DEV,
    'Backend Developer',
    'wait_confirm',
    -9,
    'Website công ty',
  ),
  candidate(
    'Nghiêm Hải Đăng',
    SALES,
    'Sales Executive',
    'scheduled',
    -11,
    'LinkedIn',
  ),
  candidate(
    'Quách Thu Dung',
    DESIGN,
    'UI/UX Designer',
    'wait_evaluation',
    -14,
    'Giới thiệu nội bộ',
  ),
  candidate(
    'Thái Văn Khôi',
    DESIGN,
    'Business Analyst',
    'wait_evaluation',
    -14,
    'TopCV',
  ),
  candidate(
    'Hà Ngọc Diệp',
    HRD,
    'HR Specialist',
    'wait_evaluation',
    -16,
    'VietnamWorks',
  ),
  candidate(
    'Tô Gia Bình',
    HRD,
    'HR Specialist',
    'wait_evaluation',
    -16,
    'Ngày hội việc làm',
  ),
  candidate(
    'Châu Minh Quân',
    DEV,
    'Frontend Developer',
    'wait_functional',
    -20,
    'TopCV',
  ),
  candidate(
    'Lâm Tú Anh',
    SALES,
    'Sales Executive',
    'wait_ceo',
    -22,
    'LinkedIn',
  ),
  candidate(
    'Kiều Nhật Hạ',
    DEV,
    'QA Engineer',
    'wait_trial_confirm',
    -26,
    'Website công ty',
  ),
  candidate(
    'Ông Thành Danh',
    DEV,
    'Backend Developer',
    'wait_probation',
    -28,
    'TopCV',
    {
      history: approvedTrail(-3, DEV),
    },
  ),
  candidate(
    'Văn Mỹ Duyên',
    SALES,
    'Sales Executive',
    'probation',
    -90,
    'Giới thiệu nội bộ',
    {
      history: approvedTrail(-54, SALES),
      probation: {
        evaluations: [],
        pastPlans: [],
        plan: plan(SALES, 'Sales Executive', -54),
      },
    },
  ),
  candidate(
    'Âu Dương Khải',
    DEV,
    'Frontend Developer',
    'wait_official_confirm',
    -95,
    'TopCV',
    {
      history: approvedTrail(-58, DEV),
      probation: {
        evaluations: [deptPass(-1, DEV.head, 'Frontend Developer')],
        pastPlans: [],
        plan: plan(DEV, 'Frontend Developer', -58),
      },
    },
  ),
  candidate(
    'Tăng Mỹ Linh',
    DESIGN,
    'Business Analyst',
    'wait_functional_probation',
    -100,
    'LinkedIn',
    {
      history: approvedTrail(-60, DESIGN),
      probation: {
        evaluations: [deptPass(-3, DESIGN.head, 'Business Analyst')],
        pastPlans: [],
        plan: plan(DESIGN, 'Business Analyst', -60),
      },
    },
  ),
  candidate(
    'Giang Quốc Việt',
    DEV,
    'QA Engineer',
    'wait_replan',
    -70,
    'VietnamWorks',
    {
      history: approvedTrail(-40, DEV),
      probation: {
        evaluations: [
          {
            actor: DEV.head,
            at: at(-1, '10:00'),
            comment:
              'Có thế mạnh phân tích nghiệp vụ, đã trao đổi và đồng ý đổi vị trí.',
            level: 'dept',
            positionName: 'QA Engineer',
            result: 'unfit',
          },
        ],
        pastPlans: [],
        plan: plan(DEV, 'QA Engineer', -40),
      },
    },
  ),
  candidate('Từ Hạnh Nhi', HRD, 'HR Specialist', 'official', -130, 'TopCV', {
    history: approvedTrail(-80, HRD),
    probation: {
      evaluations: [
        deptPass(-22, HRD.head, 'HR Specialist'),
        {
          actor: functionalApprover(HRD.id).name,
          at: at(-21),
          comment: 'Đồng ý tiếp nhận.',
          level: 'functional',
          positionName: 'HR Specialist',
          result: 'pass',
        },
        {
          actor: CEO,
          at: at(-20),
          comment: '',
          level: 'ceo',
          positionName: 'HR Specialist',
          result: 'pass',
        },
      ],
      officialDate: day(-20),
      pastPlans: [],
      plan: plan(HRD, 'HR Specialist', -80),
    },
  }),
  candidate(
    'La Chí Cường',
    SALES,
    'Sales Executive',
    'rejected',
    -40,
    'TopCV',
    {
      history: [
        step(
          -39,
          SALES.head,
          'Trưởng bộ phận từ chối hồ sơ',
          'bad',
          'Chưa có kinh nghiệm bán hàng B2B.',
        ),
      ],
      reason: 'Chưa có kinh nghiệm bán hàng B2B.',
    },
  ),
  candidate(
    'Ứng Thị Lan',
    DESIGN,
    'UI/UX Designer',
    'failed_interview',
    -45,
    'LinkedIn',
    {
      history: [
        step(-44, DESIGN.head, 'Trưởng bộ phận duyệt hồ sơ', 'good'),
        step(
          -36,
          DESIGN.head,
          'Không chọn sau phỏng vấn',
          'bad',
          'Kỹ năng thiết kế hệ thống chưa đáp ứng.',
        ),
      ],
      reason: 'Kỹ năng thiết kế hệ thống chưa đáp ứng.',
    },
  ),
];

function sheet(
  candidateIndex: number,
  member: string,
  status: SheetStatus,
  scores: number[] = [],
  comment = '',
): ScoreSheet {
  const source = required(initialCandidates[candidateIndex]);
  return {
    candidateId: source.id,
    comment,
    criteria: source.criteria.map((item) => ({ ...item })),
    member,
    scores: Object.fromEntries(
      source.criteria
        .map((item, index) => [item.id, scores[index]])
        .filter(([, value]) => value !== undefined),
    ),
    status,
    submittedAt: status === 'submitted' ? at(-1, '16:00') : undefined,
  };
}

const slot = (index: number, start: string, end: string) => ({
  candidateId: required(initialCandidates[index]).id,
  end,
  start,
});
const joined = (name: string, key: boolean, offset: number) => ({
  key,
  name,
  respondedAt: at(offset, '14:10'),
  response: 'joined' as const,
});

function session(
  number: number,
  input: Omit<InterviewSession, 'changes' | 'code' | 'id'>,
): InterviewSession {
  return {
    ...input,
    changes: [],
    code: `LPV-${dayjs().year()}-${String(number).padStart(5, '0')}`,
    id: `ses-${number}`,
  };
}

export const initialSessions: InterviewSession[] = [
  session(1, {
    createdAt: at(-14),
    date: day(-10),
    deadline: at(-12, '17:00'),
    departmentId: DEV.id,
    location: 'Phòng họp A1',
    members: [joined(DEV.head, true, -13), joined('Lê Hoàng Yến', false, -13)],
    sheets: [
      sheet(
        12,
        DEV.head,
        'submitted',
        [8.5, 8, 8, 7.5],
        'Nắm chắc Vue, tư duy tốt.',
      ),
      sheet(
        12,
        'Lê Hoàng Yến',
        'submitted',
        [8, 7.5, 8, 8],
        'Giao tiếp rõ ràng.',
      ),
      sheet(
        14,
        DEV.head,
        'submitted',
        [8, 8.5, 7.5, 8],
        'Kinh nghiệm kiểm thử tự động tốt.',
      ),
      sheet(
        14,
        'Lê Hoàng Yến',
        'submitted',
        [7.5, 8, 8, 8],
        'Cẩn thận, phù hợp đội ngũ.',
      ),
    ],
    slots: [slot(12, '09:00', '09:45'), slot(14, '10:00', '10:45')],
    status: 'done',
  }),
  session(2, {
    createdAt: at(-15),
    date: day(-9),
    deadline: at(-12, '17:00'),
    departmentId: SALES.id,
    location: 'Phòng họp B2',
    members: [joined(SALES.head, true, -13), joined(HR, false, -14)],
    sheets: [
      sheet(
        13,
        SALES.head,
        'submitted',
        [8, 8.5, 9, 8],
        'Có sẵn mạng lưới khách hàng.',
      ),
      sheet(13, HR, 'submitted', [7.5, 8, 8.5, 8.5], 'Thái độ tích cực.'),
    ],
    slots: [slot(13, '14:00', '14:45')],
    status: 'done',
  }),
  session(3, {
    createdAt: at(-8),
    date: day(-1),
    deadline: at(-4, '17:00'),
    departmentId: DESIGN.id,
    location: 'Phòng họp A2',
    members: [
      joined(DESIGN.head, true, -6),
      joined('Bùi Khánh Linh', false, -6),
      {
        key: false,
        name: 'Phạm Gia Huy',
        reason: 'Trùng lịch công tác.',
        respondedAt: at(-6, '10:20'),
        response: 'declined',
      },
    ],
    sheets: [
      sheet(
        8,
        DESIGN.head,
        'submitted',
        [8, 8, 7.5, 8.5],
        'Danh mục sản phẩm tốt.',
      ),
      sheet(8, 'Bùi Khánh Linh', 'draft', [7.5, 8], 'Tư duy thị giác tốt.'),
      sheet(9, DESIGN.head, 'draft', [6.5, 6], ''),
      sheet(9, 'Bùi Khánh Linh', 'none'),
    ],
    slots: [slot(8, '09:00', '09:45'), slot(9, '10:00', '10:45')],
    status: 'planned',
  }),
  session(4, {
    createdAt: at(-9),
    date: day(-3),
    deadline: at(-6, '17:00'),
    departmentId: HRD.id,
    location: 'Phòng họp B1',
    members: [joined(HRD.head, true, -8), joined('Hồ Đức Long', false, -7)],
    sheets: [
      sheet(
        10,
        HRD.head,
        'submitted',
        [8.5, 8, 8, 9],
        'Nắm vững nghiệp vụ tuyển dụng.',
      ),
      sheet(10, 'Hồ Đức Long', 'submitted', [8, 7.5, 8, 8], 'Phù hợp văn hóa.'),
      sheet(11, HRD.head, 'submitted', [6, 5.5, 7, 7], 'Cần thêm kinh nghiệm.'),
      sheet(11, 'Hồ Đức Long', 'absent'),
    ],
    slots: [slot(10, '13:30', '14:15'), slot(11, '14:30', '15:15')],
    status: 'selecting',
  }),
  session(5, {
    createdAt: at(-4),
    date: day(3),
    deadline: at(1, '17:00'),
    departmentId: SALES.id,
    location: 'Phòng họp B2',
    members: [
      joined(SALES.head, true, -2),
      { key: false, name: HR, response: 'pending' },
    ],
    sheets: [sheet(7, SALES.head, 'none')],
    slots: [slot(7, '09:30', '10:15')],
    status: 'planned',
  }),
  session(6, {
    createdAt: at(-1),
    date: day(5),
    deadline: at(2, '17:00'),
    departmentId: DEV.id,
    location: 'Phòng họp A1',
    members: [
      { key: true, name: DEV.head, response: 'pending' },
      joined('Lê Hoàng Yến', true, 0),
      { key: false, name: 'Phạm Gia Huy', response: 'pending' },
    ],
    sheets: [],
    slots: [slot(5, '09:00', '09:45'), slot(6, '10:00', '10:45')],
    status: 'confirming',
  }),
];
