/** Vai trò xem thử trên mockup, theo bảng phân quyền chương 9 của tài liệu nghiệp vụ. */
export type ViewRole = 'ceo' | 'cto' | 'dept' | 'employee' | 'hr';

export type EmploymentStageKind =
  | 'internship'
  | 'official'
  | 'probation'
  | 'resigned';

export interface EmploymentStage {
  id: string;
  stage: EmploymentStageKind;
  startedOn: string;
}

export type SectionKey =
  | 'achievements'
  | 'education-history'
  | 'hr-notes'
  | 'work-history';

/** Một dòng của nhóm thông tin có lưu lịch sử. Mỗi nhóm chỉ dùng các cột của mình. */
export interface RecordEntry {
  award?: string;
  content?: string;
  date: string;
  id: string;
  level?: string;
  note?: string;
  organizationId?: string;
  positionDepartment?: string;
  position?: string;
  positionId?: string;
  year?: number;
}

export interface ReviewRecord {
  grade: string;
  period: string;
  score: number;
}

export interface AttendanceRecord {
  absentDays: number;
  lateTimes: number;
  leaveDays: number;
  period: string;
  workDays: number;
}

export interface OvertimeRecord {
  fiscalYear: string;
  hours: number;
}

export interface ChangeLogItem {
  action: 'Sửa' | 'Thêm' | 'Xóa';
  actor: string;
  after?: string;
  at: string;
  before?: string;
  section: string;
}

export interface SensitiveLogItem {
  actor: string;
  at: string;
  field: string;
}

export interface EmployeeRecord {
  attendance: AttendanceRecord[];
  changeLog: ChangeLogItem[];
  overtime: OvertimeRecord[];
  rank: string;
  reviews: ReviewRecord[];
  sections: Record<SectionKey, RecordEntry[]>;
  sensitiveLog: SensitiveLogItem[];
  stages: EmploymentStage[];
}

export interface PersonalInfoForm {
  address: string;
  bank_account_number: string;
  birthday: string;
  citizen_identification_card: string;
  code: string;
  dependent_tax_identification_number: string;
  education_level?: string;
  email: string;
  health_insurance_card_number: string;
  joined_at: string;
  name: string;
  personal_tax_identification_number: string;
  phone_number: string;
  rank: string;
  sex?: 'female' | 'male';
  social_insurance_number: string;
}

export interface NewEmployeeInput {
  birthday: string;
  citizenId: string;
  code: string;
  email: string;
  joinedAt: string;
  name: string;
  organizationId: string;
  phone: string;
  positionId: string;
  sex: 'female' | 'male';
  stage: EmploymentStageKind;
}
