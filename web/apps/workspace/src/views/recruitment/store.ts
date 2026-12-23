import type {
  Candidate,
  CandidateInput,
  Criterion,
  EmployeeDraft,
  HistoryItem,
  InterviewSession,
  ProbationLevel,
  ProbationPlan,
  ProbationResult,
  ScoreSheet,
  SessionInput,
} from './types';

import { ref } from 'vue';

import dayjs from 'dayjs';

import {
  addStage,
  addWorkHistory,
  createEmployee,
} from '#/views/employee-records/store';

import {
  defaultCriteria,
  initialCandidates,
  initialSessions,
} from './mock-data';
import {
  averageScore,
  CANDIDATE_STATUS,
  CEO,
  departmentOf,
  ENDED,
  functionalApprover,
  HR,
  nowText,
  positionName,
  PROBATION_RESULT,
  todayText,
} from './utils';

const SYSTEM = 'Hệ thống';

const candidates = ref<Candidate[]>(structuredClone(initialCandidates));
const sessions = ref<InterviewSession[]>(structuredClone(initialSessions));

let idCounter = 0;
function uid(prefix: string) {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

/** Số chứng từ: <TIỀN TỐ>-<năm>-<5 chữ số>, chạy lại mỗi năm. */
function nextCode(prefix: string, codes: string[]) {
  const head = `${prefix}-${dayjs().year()}-`;
  const max = Math.max(
    0,
    ...codes
      .filter((code) => code.startsWith(head))
      .map((code) => Number(code.slice(head.length)) || 0),
  );
  return `${head}${String(max + 1).padStart(5, '0')}`;
}

function candidateById(id: string) {
  return candidates.value.find((item) => item.id === id);
}
function sessionById(id: string) {
  return sessions.value.find((item) => item.id === id);
}

function note(
  candidate: Candidate,
  actor: string,
  action: string,
  tone: HistoryItem['tone'] = 'info',
  comment?: string,
) {
  candidate.history.push({
    action,
    actor,
    at: nowText(),
    comment: comment || undefined,
    tone,
  });
}

/* ---------- Hồ sơ nhân sự gắn với thử việc ---------- */

/** BR-HR-PRO-03: đến ngày bắt đầu thì tạo hồ sơ và tài khoản; đổi vị trí thì dùng lại hồ sơ cũ. */
function startProbation(candidate: Candidate) {
  const { employee, plan } = candidate.probation;
  if (!plan) return;
  if (candidate.employeeId) {
    addWorkHistory(candidate.employeeId, {
      date: plan.startDate,
      note: 'Thử việc ở vị trí mới',
      organizationId: plan.departmentId,
      positionId: plan.positionId,
    });
    note(candidate, SYSTEM, 'Bắt đầu thử việc ở vị trí mới');
  } else {
    if (!employee) return;
    candidate.employeeId = createEmployee(
      {
        ...employee,
        email: candidate.email,
        joinedAt: plan.startDate,
        name: candidate.name,
        organizationId: plan.departmentId,
        phone: candidate.phone,
        positionId: plan.positionId,
        stage: 'probation',
      },
      `Tiếp nhận thử việc từ hồ sơ ứng viên ${candidate.code}`,
    );
    note(candidate, SYSTEM, 'Bắt đầu thử việc, tạo hồ sơ nhân sự và tài khoản');
  }
  candidate.status = 'probation';
}

/** Hồ sơ mẫu đã qua ngày bắt đầu thử việc cần có sẵn hồ sơ nhân sự tương ứng. */
for (const [index, candidate] of candidates.value.entries()) {
  const { plan } = candidate.probation;
  if (!plan) continue;
  const number = String(index + 1).padStart(2, '0');
  candidate.probation.employee = {
    birthday: '1999-08-20',
    citizenId: `0792990000${number}`,
    code: `NV1${number}`,
    sex: index % 2 === 0 ? 'female' : 'male',
  };
  const { status } = candidate;
  const history = [...candidate.history];
  startProbation(candidate);
  candidate.status = status;
  candidate.history = history;
  const official = candidate.probation.officialDate;
  if (official && candidate.employeeId)
    addStage(candidate.employeeId, 'official', official);
}

/* ---------- Phỏng vấn ---------- */

function openSlots(session: InterviewSession) {
  return session.slots.filter((item) => !item.closed);
}

function isSlotStarted(session: InterviewSession, start: string) {
  return `${session.date} ${start}` <= nowText();
}

function addSheets(session: InterviewSession, member: string) {
  for (const slot of session.slots) {
    if (slot.closed) continue;
    const candidate = candidateById(slot.candidateId);
    if (
      !candidate ||
      session.sheets.some(
        (item) =>
          item.member === member && item.candidateId === slot.candidateId,
      )
    )
      continue;
    session.sheets.push({
      candidateId: slot.candidateId,
      comment: '',
      criteria: candidate.criteria.map((item) => ({ ...item })),
      member,
      scores: {},
      status: 'none',
    });
  }
}

/** BR-HR-SCH-07, 08: tạo kế hoạch khi đủ nhân sự chủ chốt, hoặc yêu cầu lập lịch mới. */
function resolveKeyMembers(session: InterviewSession) {
  if (session.status !== 'confirming') return;
  const keys = session.members.filter((item) => item.key);
  const missing = keys.find(
    (item) => item.response === 'declined' || item.response === 'expired',
  );
  if (missing) {
    session.status = 'reschedule';
    session.reason =
      missing.response === 'expired'
        ? `${missing.name} quá hạn phản hồi.`
        : `${missing.name} từ chối: ${missing.reason}`;
    for (const slot of openSlots(session)) {
      const candidate = candidateById(slot.candidateId);
      if (candidate?.status !== 'wait_confirm') continue;
      candidate.status = 'wait_schedule';
      note(
        candidate,
        SYSTEM,
        'Cần lập lịch phỏng vấn mới',
        'warn',
        session.reason,
      );
    }
    return;
  }
  if (!keys.every((item) => item.response === 'joined')) return;
  session.status = 'planned';
  for (const member of session.members) {
    if (member.response === 'joined') addSheets(session, member.name);
  }
  for (const slot of openSlots(session)) {
    const candidate = candidateById(slot.candidateId);
    if (candidate?.status !== 'wait_confirm') continue;
    candidate.status = 'scheduled';
    note(candidate, SYSTEM, `Tạo kế hoạch phỏng vấn ${session.code}`, 'good');
  }
}

function expireResponses(session: InterviewSession) {
  for (const member of session.members) {
    if (member.response === 'pending') member.response = 'expired';
  }
  resolveKeyMembers(session);
}

function beginInterviews(session: InterviewSession, force = false) {
  if (session.status !== 'planned') return;
  for (const slot of openSlots(session)) {
    const candidate = candidateById(slot.candidateId);
    if (
      candidate?.status === 'scheduled' &&
      (force || isSlotStarted(session, slot.start))
    )
      candidate.status = 'wait_evaluation';
  }
}

/** Các chuyển trạng thái theo thời gian do hệ thống tự thực hiện. */
export function syncClock() {
  for (const session of sessions.value) {
    if (
      ['confirming', 'planned'].includes(session.status) &&
      session.deadline < nowText()
    )
      expireResponses(session);
    beginInterviews(session);
  }
  for (const candidate of candidates.value) {
    const { employee, plan } = candidate.probation;
    if (
      ['wait_probation', 'wait_replan'].includes(candidate.status) &&
      plan &&
      (employee || candidate.employeeId) &&
      plan.startDate <= todayText()
    )
      startProbation(candidate);
  }
}

/** Kế hoạch cũ được chuyển vào `pastPlans` để `plan` chỉ chứa lịch còn hiệu lực. */
for (const candidate of candidates.value) {
  const { plan } = candidate.probation;
  if (candidate.status === 'wait_replan' && plan) {
    candidate.probation.pastPlans.push(plan);
    candidate.probation.plan = undefined;
  }
}
syncClock();

export function useRecruitment() {
  /* ----- Flow 1: hồ sơ ứng viên ----- */

  /** BR-HR-REC-02, 03: tìm hồ sơ trùng số điện thoại hoặc email. */
  function findDuplicate(
    phone: string,
    email: string,
    exceptId?: string,
  ): null | { candidate: Candidate; ended: boolean } {
    const same = candidates.value.filter(
      (item) =>
        item.id !== exceptId &&
        (item.phone === phone.trim() ||
          item.email.toLowerCase() === email.trim().toLowerCase()),
    );
    const active = same.find((item) => !ENDED.includes(item.status));
    const found = active ?? same.at(-1);
    return found ? { candidate: found, ended: !active } : null;
  }

  function createCandidate(input: CandidateInput) {
    const candidate: Candidate = {
      ...input,
      code: nextCode(
        'UV',
        candidates.value.map((item) => item.code),
      ),
      createdAt: nowText(),
      criteria: defaultCriteria(input.departmentId),
      history: [],
      id: uid('candidate'),
      probation: { evaluations: [], pastPlans: [] },
      status: 'pending_review',
    };
    note(candidate, HR, 'Tạo hồ sơ ứng viên');
    candidates.value.unshift(candidate);
    return candidate.code;
  }

  function updateCandidate(id: string, input: CandidateInput) {
    const candidate = candidateById(id);
    if (!candidate) return;
    if (candidate.departmentId !== input.departmentId)
      candidate.criteria = defaultCriteria(input.departmentId);
    Object.assign(candidate, input);
    note(candidate, HR, 'Cập nhật thông tin hồ sơ');
  }

  function removeCandidate(id: string) {
    candidates.value = candidates.value.filter((item) => item.id !== id);
  }

  function review(id: string, approved: boolean, comment: string) {
    const candidate = candidateById(id);
    if (candidate?.status !== 'pending_review') return;
    const { head } = departmentOf(candidate.departmentId);
    candidate.status = approved ? 'approved' : 'rejected';
    if (!approved) candidate.reason = comment;
    note(
      candidate,
      head,
      approved ? 'Trưởng bộ phận duyệt hồ sơ' : 'Trưởng bộ phận từ chối hồ sơ',
      approved ? 'good' : 'bad',
      comment,
    );
  }

  /** BR-HR-REC-11, 12: ứng viên đồng ý, HR tạo phiếu phỏng vấn theo tiêu chí đã chọn. */
  function createSheetForm(id: string, criteria: Criterion[]) {
    const candidate = candidateById(id);
    if (!candidate) return;
    candidate.criteria = criteria;
    if (candidate.status === 'approved') {
      candidate.status = 'wait_schedule';
      note(
        candidate,
        HR,
        'Ứng viên đồng ý phỏng vấn, tạo phiếu phỏng vấn',
        'good',
      );
      return;
    }
    for (const session of sessions.value) {
      for (const sheet of session.sheets) {
        if (sheet.candidateId === id && sheet.status === 'none')
          sheet.criteria = criteria.map((item) => ({ ...item }));
      }
    }
    note(candidate, HR, 'Cập nhật phiếu phỏng vấn');
  }

  /** Đóng lượt phỏng vấn còn hiệu lực; lịch không còn ứng viên nào thì hủy. */
  function closeSlots(
    candidateId: string,
    closed: 'absent' | 'withdrawn',
    reason: string,
  ) {
    for (const session of sessions.value) {
      if (!['confirming', 'planned', 'selecting'].includes(session.status))
        continue;
      const slot = openSlots(session).find(
        (item) => item.candidateId === candidateId,
      );
      if (!slot) continue;
      slot.closed = closed;
      if (
        session.slots.every(
          (item) => item.closed && item.closed !== 'transferred',
        )
      ) {
        session.status = 'canceled';
        session.reason = reason;
      }
    }
  }

  /** BR-HR-REC-10, 13: ứng viên từ chối phỏng vấn hoặc rút hồ sơ. */
  function rejectByCandidate(id: string, action: string, reason: string) {
    const candidate = candidateById(id);
    if (!candidate) return;
    candidate.status = 'rejected';
    candidate.reason = reason;
    closeSlots(id, 'withdrawn', `Ứng viên ${candidate.name} rút hồ sơ.`);
    note(candidate, HR, action, 'bad', reason);
  }

  /* ----- Flow 2: lịch phỏng vấn ----- */

  function createSession(input: SessionInput) {
    const session: InterviewSession = {
      ...input,
      changes: [],
      code: nextCode(
        'LPV',
        sessions.value.map((item) => item.code),
      ),
      createdAt: nowText(),
      id: uid('ses'),
      members: input.members.map((item) => ({ ...item, response: 'pending' })),
      sheets: [],
      status: 'confirming',
    };
    sessions.value.unshift(session);
    for (const slot of input.slots) {
      const candidate = candidateById(slot.candidateId);
      if (!candidate) continue;
      candidate.status = 'wait_confirm';
      note(candidate, HR, `Tạo lịch phỏng vấn ${session.code}`);
    }
    return session.code;
  }

  function respond(
    id: string,
    name: string,
    response: 'declined' | 'joined',
    reason?: string,
  ) {
    const session = sessionById(id);
    const member = session?.members.find((item) => item.name === name);
    if (!session || member?.response !== 'pending') return;
    member.response = response;
    member.reason = reason;
    member.respondedAt = nowText();
    if (session.status === 'planned' && response === 'joined')
      addSheets(session, name);
    resolveKeyMembers(session);
  }

  /** BR-HR-SCH-11 */
  function cancelSession(id: string, reason: string) {
    const session = sessionById(id);
    if (!session) return;
    session.status = 'canceled';
    session.reason = reason;
    for (const slot of openSlots(session)) {
      const candidate = candidateById(slot.candidateId);
      if (!candidate) continue;
      candidate.status = 'wait_schedule';
      note(candidate, HR, `Hủy lịch phỏng vấn ${session.code}`, 'warn', reason);
    }
  }

  /** BR-HR-SCH-12 */
  function markAbsent(
    candidateId: string,
    reschedule: boolean,
    reason: string,
  ) {
    const candidate = candidateById(candidateId);
    if (!candidate) return;
    closeSlots(candidateId, 'absent', `Ứng viên ${candidate.name} vắng mặt.`);
    candidate.status = reschedule ? 'wait_schedule' : 'rejected';
    if (!reschedule) candidate.reason = reason;
    note(
      candidate,
      HR,
      reschedule
        ? 'Ứng viên vắng, lập lịch phỏng vấn mới'
        : 'Ứng viên vắng, kết thúc hồ sơ',
      reschedule ? 'warn' : 'bad',
      reason,
    );
  }

  /* ----- Flow 3: đánh giá, chọn và duyệt ----- */

  /** BR-HR-INT-04: đổi giờ, địa điểm; không xác nhận lại. */
  function adjustSession(
    id: string,
    input: {
      date: string;
      location: string;
      slots: Array<{ candidateId: string; end: string; start: string }>;
    },
    reason: string,
  ) {
    const session = sessionById(id);
    if (!session) return;
    session.changes.push({
      action: `Từ ${session.date}, ${session.location} sang ${input.date}, ${input.location}`,
      actor: HR,
      at: nowText(),
      comment: reason,
      tone: 'warn',
    });
    session.date = input.date;
    session.location = input.location;
    for (const next of input.slots) {
      const slot = session.slots.find(
        (item) => item.candidateId === next.candidateId,
      );
      if (slot) Object.assign(slot, { end: next.end, start: next.start });
      const candidate = candidateById(next.candidateId);
      if (!candidate || !slot || slot.closed) continue;
      note(candidate, HR, `Điều chỉnh lịch ${session.code}`, 'warn', reason);
      if (
        candidate.status === 'wait_evaluation' &&
        !isSlotStarted(session, next.start)
      )
        candidate.status = 'scheduled';
    }
    syncClock();
  }

  /** BR-HR-INT-05: chuyển phòng ban, phiếu ở phòng ban cũ vẫn được gửi và lưu. */
  function transferCandidate(
    sessionId: string,
    candidateId: string,
    departmentId: string,
    positionId: string,
  ) {
    const session = sessionById(sessionId);
    const candidate = candidateById(candidateId);
    const slot = session?.slots.find(
      (item) => item.candidateId === candidateId,
    );
    if (!candidate || !slot) return;
    slot.closed = 'transferred';
    const from = departmentOf(candidate.departmentId).name;
    candidate.departmentId = departmentId;
    candidate.positionId = positionId;
    candidate.criteria = defaultCriteria(departmentId);
    candidate.status = 'wait_schedule';
    note(
      candidate,
      HR,
      'Chuyển phỏng vấn sang phòng ban khác',
      'warn',
      `Từ ${from} sang ${departmentOf(departmentId).name}, vị trí ${positionName(positionId)}`,
    );
  }

  function saveSheet(
    sessionId: string,
    input: Pick<ScoreSheet, 'candidateId' | 'comment' | 'member' | 'scores'>,
    status: 'absent' | 'draft' | 'submitted',
  ) {
    const sheet = sessionById(sessionId)?.sheets.find(
      (item) =>
        item.member === input.member && item.candidateId === input.candidateId,
    );
    if (!sheet) return;
    Object.assign(sheet, input, { status });
    if (status === 'submitted') sheet.submittedAt = nowText();
  }

  /** Các phiếu của nhân sự chủ chốt còn thiếu, tính cả ứng viên đã chuyển phòng ban. */
  function missingKeySheets(session: InterviewSession) {
    const keys = new Set(
      session.members.filter((item) => item.key).map((item) => item.name),
    );
    const needed = new Set(
      session.slots
        .filter((item) => !item.closed || item.closed === 'transferred')
        .map((item) => item.candidateId),
    );
    return session.sheets.filter(
      (item) =>
        keys.has(item.member) &&
        needed.has(item.candidateId) &&
        item.status !== 'submitted',
    );
  }

  /** BR-HR-INT-08, 09 */
  function confirmEvaluations(id: string) {
    const session = sessionById(id);
    if (!session || missingKeySheets(session).length > 0) return;
    for (const sheet of session.sheets) {
      if (sheet.status !== 'submitted') sheet.status = 'absent';
    }
    session.status = openSlots(session).length > 0 ? 'selecting' : 'done';
    for (const slot of openSlots(session)) {
      const candidate = candidateById(slot.candidateId);
      if (candidate) note(candidate, HR, 'Xác nhận đủ đánh giá phỏng vấn');
    }
  }

  /** BR-HR-INT-10: ứng viên không được chọn phải có lý do. */
  function submitSelection(
    id: string,
    selected: string[],
    reasons: Record<string, string>,
  ) {
    const session = sessionById(id);
    if (session?.status !== 'selecting') return;
    const actor = session.members.find((item) => item.key)?.name ?? HR;
    for (const slot of openSlots(session)) {
      const candidate = candidateById(slot.candidateId);
      if (!candidate) continue;
      if (selected.includes(candidate.id)) {
        candidate.status = 'wait_functional';
        note(candidate, actor, 'Chọn ứng viên đạt và trình duyệt', 'good');
      } else {
        candidate.status = 'failed_interview';
        candidate.reason = reasons[candidate.id];
        note(
          candidate,
          actor,
          'Không chọn sau phỏng vấn',
          'bad',
          candidate.reason,
        );
      }
    }
    session.status = 'done';
  }

  /** Các phiếu dùng để chọn và duyệt: chỉ tính phòng ban đang ứng tuyển. */
  function sheetsOf(candidate: Candidate) {
    return sessions.value
      .filter(
        (session) =>
          ['done', 'planned', 'selecting'].includes(session.status) &&
          session.slots.some(
            (item) => item.candidateId === candidate.id && !item.closed,
          ),
      )
      .flatMap((session) =>
        session.sheets.filter((item) => item.candidateId === candidate.id),
      );
  }
  function scoreOf(candidate: Candidate) {
    return averageScore(sheetsOf(candidate));
  }

  function decideInterview(id: string, approved: boolean, comment: string) {
    const candidate = candidateById(id);
    if (!candidate) return;
    const isCeo = candidate.status === 'wait_ceo';
    const functional = functionalApprover(candidate.departmentId);
    const actor = isCeo ? CEO : functional.name;
    const title = isCeo ? 'CEO' : functional.title;
    if (approved) {
      candidate.status = isCeo ? 'wait_trial_confirm' : 'wait_ceo';
      note(
        candidate,
        actor,
        `${title} duyệt kết quả phỏng vấn`,
        'good',
        comment,
      );
    } else {
      candidate.status = 'failed_interview';
      candidate.reason = comment;
      note(
        candidate,
        actor,
        `${title} từ chối kết quả phỏng vấn`,
        'bad',
        comment,
      );
    }
  }

  /* ----- Flow 4: thử việc ----- */

  function answerTrial(id: string, agreed: boolean, reason: string) {
    const candidate = candidateById(id);
    if (!candidate) return;
    candidate.status = agreed ? 'wait_probation' : 'refused_trial';
    if (!agreed) candidate.reason = reason;
    note(
      candidate,
      HR,
      agreed ? 'Ứng viên đồng ý thử việc' : 'Ứng viên từ chối thử việc',
      agreed ? 'good' : 'bad',
      reason,
    );
  }

  function savePlan(id: string, plan: ProbationPlan, employee?: EmployeeDraft) {
    const candidate = candidateById(id);
    if (!candidate) return;
    candidate.probation.plan = plan;
    if (employee) candidate.probation.employee = employee;
    note(
      candidate,
      HR,
      'Cập nhật lịch thử việc',
      'info',
      `${positionName(plan.positionId)}, ${plan.startDate} đến ${plan.endDate}`,
    );
    syncClock();
  }

  function evaluateProbation(
    id: string,
    level: ProbationLevel,
    result: ProbationResult,
    comment: string,
  ) {
    const candidate = candidateById(id);
    const plan = candidate?.probation.plan;
    if (!candidate || !plan) return;
    const functional = functionalApprover(plan.departmentId);
    const actor = {
      ceo: CEO,
      dept: departmentOf(plan.departmentId).head,
      functional: functional.name,
    }[level];
    const title = {
      ceo: 'CEO',
      dept: 'Trưởng bộ phận',
      functional: functional.title,
    }[level];
    candidate.probation.evaluations.push({
      actor,
      at: nowText(),
      comment,
      level,
      positionName: positionName(plan.positionId),
      result,
    });
    note(
      candidate,
      actor,
      `${title} đánh giá thử việc: ${PROBATION_RESULT[result].text}`,
      { fail: 'bad' as const, pass: 'good' as const, unfit: 'warn' as const }[
        result
      ],
      comment,
    );
    if (result === 'fail') {
      candidate.status = 'failed_probation';
      candidate.reason = comment;
    } else if (result === 'unfit') {
      candidate.probation.pastPlans.push(plan);
      candidate.probation.plan = undefined;
      candidate.status = 'wait_replan';
    } else if (level === 'dept') {
      candidate.status = 'wait_official_confirm';
    } else if (level === 'functional') {
      candidate.status = 'wait_ceo_probation';
    } else {
      candidate.status = 'official';
      candidate.probation.officialDate = todayText();
      if (candidate.employeeId)
        addStage(candidate.employeeId, 'official', todayText());
      note(candidate, SYSTEM, 'Chuyển nhân viên chính thức', 'good');
    }
  }

  function agreeOfficial(id: string) {
    const candidate = candidateById(id);
    if (!candidate) return;
    candidate.status = 'wait_functional_probation';
    note(
      candidate,
      HR,
      'Nhân sự đồng ý trở thành nhân viên chính thức',
      'good',
    );
  }

  /** BR-HR-PRO-16: từ ngày kế tiếp ngày làm việc cuối, hồ sơ chuyển sang Nghỉ việc. */
  function setLastWorkingDay(id: string, date: string) {
    const candidate = candidateById(id);
    if (!candidate) return;
    candidate.probation.lastWorkingDay = date;
    if (candidate.employeeId)
      addStage(
        candidate.employeeId,
        'resigned',
        dayjs(date).add(1, 'day').format('YYYY-MM-DD'),
      );
    note(candidate, HR, 'Ghi nhận ngày làm việc cuối', 'info', date);
  }

  /** BR-HR-PRO-08, 11, 14: kết thúc thử việc theo ý muốn của nhân sự. */
  function endProbation(
    id: string,
    status: 'failed_probation' | 'refused_official',
    action: string,
    reason: string,
    lastWorkingDay: string,
  ) {
    const candidate = candidateById(id);
    if (!candidate) return;
    candidate.status = status;
    candidate.reason = reason;
    note(candidate, HR, action, 'bad', reason);
    setLastWorkingDay(id, lastWorkingDay);
  }

  /* ----- Giả lập mốc thời gian cho mockup ----- */

  function simulateDeadline(id: string) {
    const session = sessionById(id);
    if (session) expireResponses(session);
  }
  function simulateInterview(id: string) {
    const session = sessionById(id);
    if (session) beginInterviews(session, true);
  }
  function simulateStart(id: string) {
    const candidate = candidateById(id);
    if (!candidate?.probation.plan) return;
    const { plan } = candidate.probation;
    if (plan.startDate > todayText()) {
      const length = dayjs(plan.endDate).diff(dayjs(plan.startDate), 'day');
      plan.startDate = todayText();
      plan.endDate = dayjs().add(length, 'day').format('YYYY-MM-DD');
    }
    startProbation(candidate);
  }

  return {
    adjustSession,
    agreeOfficial,
    answerTrial,
    cancelSession,
    candidateById,
    candidates,
    confirmEvaluations,
    createCandidate,
    createSession,
    createSheetForm,
    decideInterview,
    endProbation,
    evaluateProbation,
    findDuplicate,
    markAbsent,
    missingKeySheets,
    rejectByCandidate,
    removeCandidate,
    respond,
    review,
    savePlan,
    saveSheet,
    scoreOf,
    sessionById,
    sessions,
    setLastWorkingDay,
    sheetsOf,
    simulateDeadline,
    simulateInterview,
    simulateStart,
    statusText: (candidate: Candidate) =>
      CANDIDATE_STATUS[candidate.status].text,
    submitSelection,
    transferCandidate,
    updateCandidate,
  };
}
