export type CandidateStatus =
  | 'approved'
  | 'failed_interview'
  | 'failed_probation'
  | 'official'
  | 'pending_review'
  | 'probation'
  | 'refused_official'
  | 'refused_trial'
  | 'rejected'
  | 'scheduled'
  | 'wait_ceo'
  | 'wait_ceo_probation'
  | 'wait_confirm'
  | 'wait_evaluation'
  | 'wait_functional'
  | 'wait_functional_probation'
  | 'wait_official_confirm'
  | 'wait_probation'
  | 'wait_replan'
  | 'wait_schedule'
  | 'wait_trial_confirm';

/** Khối kỹ thuật do CTO duyệt, các khối còn lại do CFO duyệt. */
export type Block = 'other' | 'tech';

export interface Department {
  block: Block;
  head: string;
  id: string;
  name: string;
}

export interface HistoryItem {
  action: string;
  actor: string;
  at: string;
  comment?: string;
  tone: 'bad' | 'good' | 'info' | 'warn';
}

export interface Criterion {
  id: string;
  name: string;
  weight: number;
}

export type ProbationResult = 'fail' | 'pass' | 'unfit';
export type ProbationLevel = 'ceo' | 'dept' | 'functional';

export interface ProbationPlan {
  departmentId: string;
  endDate: string;
  mode: string;
  /** Nhóm vị trí quyết định thời gian thử việc tối đa theo luật. */
  positionGroup: PositionGroup;
  positionId: string;
  startDate: string;
}

export type PositionGroup = 'college' | 'intermediate' | 'manager' | 'other';

export interface ProbationEvaluation {
  actor: string;
  at: string;
  comment: string;
  level: ProbationLevel;
  positionName: string;
  result: ProbationResult;
}

export interface EmployeeDraft {
  birthday: string;
  citizenId: string;
  code: string;
  sex: 'female' | 'male';
}

export interface Probation {
  employee?: EmployeeDraft;
  evaluations: ProbationEvaluation[];
  lastWorkingDay?: string;
  officialDate?: string;
  plan?: ProbationPlan;
  /** Các vị trí đã thử việc, không được thử lại. */
  pastPlans: ProbationPlan[];
}

export interface Candidate {
  code: string;
  createdAt: string;
  criteria: Criterion[];
  cvFile: string;
  departmentId: string;
  email: string;
  /** Hồ sơ nhân sự đã tạo khi bắt đầu thử việc. */
  employeeId?: string;
  history: HistoryItem[];
  id: string;
  name: string;
  note: string;
  phone: string;
  positionId: string;
  probation: Probation;
  reason?: string;
  source: string;
  status: CandidateStatus;
}

export type MemberResponse = 'declined' | 'expired' | 'joined' | 'pending';

export interface SessionMember {
  key: boolean;
  name: string;
  reason?: string;
  respondedAt?: string;
  response: MemberResponse;
}

export interface SessionSlot {
  candidateId: string;
  /** Lý do lượt phỏng vấn không còn hiệu lực trong lịch này. */
  closed?: 'absent' | 'transferred' | 'withdrawn';
  end: string;
  start: string;
}

export type SheetStatus = 'absent' | 'draft' | 'none' | 'submitted';

export interface ScoreSheet {
  candidateId: string;
  comment: string;
  /** Tiêu chí được chốt theo phiếu tại thời điểm lập lịch. */
  criteria: Criterion[];
  member: string;
  scores: Record<string, number>;
  status: SheetStatus;
  submittedAt?: string;
}

export type SessionStatus =
  | 'canceled'
  | 'confirming'
  | 'done'
  | 'planned'
  | 'reschedule'
  | 'selecting';

export interface InterviewSession {
  changes: HistoryItem[];
  code: string;
  createdAt: string;
  date: string;
  deadline: string;
  departmentId: string;
  id: string;
  location: string;
  members: SessionMember[];
  reason?: string;
  sheets: ScoreSheet[];
  slots: SessionSlot[];
  status: SessionStatus;
}

export interface CandidateInput {
  cvFile: string;
  departmentId: string;
  email: string;
  name: string;
  note: string;
  phone: string;
  positionId: string;
  source: string;
}

export interface SessionInput {
  date: string;
  deadline: string;
  departmentId: string;
  location: string;
  members: Array<{ key: boolean; name: string }>;
  slots: Array<{ candidateId: string; end: string; start: string }>;
}
