import type { RouteRecordRaw } from 'vue-router';

import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    children: [
      {
        component: () => import('#/views/recruitment/candidates/index.vue'),
        meta: {
          icon: 'lucide:users',
          title: $t('recruitment.menu.candidates'),
        },
        name: 'RecruitmentCandidates',
        path: 'candidates',
      },
      {
        component: () => import('#/views/recruitment/interviews/index.vue'),
        meta: {
          icon: 'lucide:calendar-check',
          title: $t('recruitment.menu.interviews'),
        },
        name: 'RecruitmentInterviews',
        path: 'interviews',
      },
      {
        component: () => import('#/views/recruitment/approvals/index.vue'),
        meta: {
          icon: 'lucide:check-square',
          title: $t('recruitment.menu.approvals'),
        },
        name: 'RecruitmentApprovals',
        path: 'approvals',
      },
      {
        component: () => import('#/views/recruitment/probation/index.vue'),
        meta: {
          icon: 'lucide:user-check',
          title: $t('recruitment.menu.probation'),
        },
        name: 'RecruitmentProbation',
        path: 'probation',
      },
    ],
    meta: {
      icon: 'lucide:user-plus',
      order: 17,
      title: $t('recruitment.routeTitle'),
    },
    name: 'Recruitment',
    path: '/recruitment',
    redirect: '/recruitment/candidates',
  },
];

export default routes;
