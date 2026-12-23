import dayjs from 'dayjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mockUsers } from '#/mocks/data';
import { required } from '#/views/employee-records/utils';

type Api = ReturnType<(typeof import('./store'))['useRecruitment']>;

let api: Api;
let records: typeof import('#/views/employee-records/store');

const day = (offset: number) => dayjs().add(offset, 'day').format('YYYY-MM-DD');
const byName = (name: string) =>
  required(api.candidates.value.find((item) => item.name === name));
const plan = (positionId: string, start = 5) => ({
  departmentId: byName('Ông Thành Danh').departmentId,
  endDate: day(start + 30),
  mode: 'Toàn thời gian',
  positionGroup: 'college' as const,
  positionId,
  startDate: day(start),
});

beforeEach(async () => {
  vi.resetModules();
  const store = await import('./store');
  api = store.useRecruitment();
  records = await import('#/views/employee-records/store');
});

describe('recruitment flow', () => {
  it('blocks a duplicate in progress and warns for an ended application', () => {
    const active = byName('Trịnh Hoài Phương');
    const ended = byName('La Chí Cường');
    expect(api.findDuplicate(active.phone, 'khac@example.com')?.ended).toBe(
      false,
    );
    expect(api.findDuplicate('0999999999', ended.email)?.ended).toBe(true);
    expect(api.findDuplicate('0999999999', 'moi@example.com')).toBeNull();
  });

  it('plans the interview once every key member joins, without the others', () => {
    const session = required(
      api.sessions.value.find((item) => item.status === 'confirming'),
    );
    api.respond(session.id, 'Trần Quốc Bảo', 'joined');
    expect(session.status).toBe('planned');
    expect(byName('Phan Tuấn Kiệt').status).toBe('scheduled');
    expect(session.sheets.map((item) => item.member)).not.toContain(
      'Phạm Gia Huy',
    );
  });

  it('asks for a new schedule when a key member declines or misses the deadline', () => {
    const session = required(
      api.sessions.value.find((item) => item.status === 'confirming'),
    );
    api.simulateDeadline(session.id);
    expect(session.status).toBe('reschedule');
    expect(byName('Phan Tuấn Kiệt').status).toBe('wait_schedule');
  });

  it('confirms evaluations only when key members submitted every sheet', () => {
    const session = required(
      api.sessions.value.find((item) =>
        item.slots.some(
          (slot) => slot.candidateId === byName('Thái Văn Khôi').id,
        ),
      ),
    );
    api.confirmEvaluations(session.id);
    expect(session.status).toBe('planned');
    for (const sheet of api.missingKeySheets(session)) {
      api.saveSheet(
        session.id,
        { ...sheet, scores: { c1: 8, c2: 8, c3: 8, c4: 8 } },
        'submitted',
      );
    }
    api.confirmEvaluations(session.id);
    expect(session.status).toBe('selecting');

    const chosen = byName('Quách Thu Dung');
    const other = byName('Thái Văn Khôi');
    api.submitSelection(session.id, [chosen.id], {
      [other.id]: 'Thiếu kinh nghiệm',
    });
    expect(chosen.status).toBe('wait_functional');
    expect(other.status).toBe('failed_interview');
    api.decideInterview(chosen.id, true, '');
    expect(chosen.history.at(-1)?.action).toContain('CTO');
    api.decideInterview(chosen.id, true, '');
    expect(chosen.status).toBe('wait_trial_confirm');
  });

  it('returns a transferred candidate to scheduling and keeps the old sheets', () => {
    const candidate = byName('Thái Văn Khôi');
    const session = required(
      api.sessions.value.find((item) =>
        item.slots.some((slot) => slot.candidateId === candidate.id),
      ),
    );
    const target = byName('Mai Đức Thắng');
    api.transferCandidate(
      session.id,
      candidate.id,
      target.departmentId,
      target.positionId,
    );
    expect(candidate.status).toBe('wait_schedule');
    expect(api.missingKeySheets(session)).toHaveLength(1);
    expect(api.sheetsOf(candidate)).toHaveLength(0);
  });
});

describe('probation flow', () => {
  it('creates the employee record on the start date and makes it official after the CEO', () => {
    const candidate = byName('Ông Thành Danh');
    api.savePlan(candidate.id, plan(candidate.positionId), {
      birthday: '1998-01-01',
      citizenId: '079298000999',
      code: 'NV900',
      sex: 'male',
    });
    expect(candidate.status).toBe('wait_probation');
    expect(candidate.employeeId).toBeUndefined();

    api.simulateStart(candidate.id);
    expect(candidate.status).toBe('probation');
    expect(records.currentStage(required(candidate.employeeId))).toBe(
      'probation',
    );

    api.evaluateProbation(candidate.id, 'dept', 'pass', 'Tốt');
    expect(candidate.status).toBe('wait_official_confirm');
    api.agreeOfficial(candidate.id);
    api.evaluateProbation(candidate.id, 'functional', 'pass', '');
    api.evaluateProbation(candidate.id, 'ceo', 'pass', '');
    expect(candidate.status).toBe('official');
    expect(records.currentStage(required(candidate.employeeId))).toBe(
      'official',
    );
  });

  it('shows the official date of a seeded official employee in the list', async () => {
    const candidate = byName('Từ Hạnh Nhi');
    const { mockUsers: users } = await import('#/mocks/data');
    const user = users.find((item) => item.id === candidate.employeeId);
    expect(user?.profile?.starting_date).toBe(candidate.probation.officialDate);
    expect(candidate.probation.officialDate).toBeTruthy();
  });

  it('keeps one employee record when the position changes', () => {
    const candidate = byName('Giang Quốc Việt');
    const { employeeId } = candidate;
    expect(candidate.probation.pastPlans).toHaveLength(1);
    const next = byName('Mai Đức Thắng').positionId;
    api.savePlan(candidate.id, plan(next));
    expect(candidate.status).toBe('wait_replan');
    api.simulateStart(candidate.id);
    expect(candidate.status).toBe('probation');
    expect(candidate.employeeId).toBe(employeeId);
    expect(
      records.recordOf(required(employeeId)).sections['work-history'].at(-1)
        ?.position,
    ).toBe('Sales Executive');
  });

  it('marks the employee resigned from the day after the last working day', () => {
    const candidate = byName('Văn Mỹ Duyên');
    api.evaluateProbation(candidate.id, 'dept', 'fail', 'Không đạt chỉ tiêu');
    expect(candidate.status).toBe('failed_probation');
    api.setLastWorkingDay(candidate.id, day(0));
    const stages = records.recordOf(required(candidate.employeeId)).stages;
    expect(stages.at(-1)).toMatchObject({
      stage: 'resigned',
      startedOn: day(1),
    });
    expect(records.currentStage(required(candidate.employeeId))).toBe(
      'probation',
    );
  });
});

describe('employee identity', () => {
  it('rejects an invalid or duplicated code and citizen id', () => {
    const used = required(mockUsers[0]?.profile);
    const errors = records.validateIdentity({
      birthday: day(1),
      citizenId: '123',
      code: used.code,
    });
    expect(Object.keys(errors).toSorted()).toEqual([
      'birthday',
      'citizenId',
      'code',
    ]);
  });
});
