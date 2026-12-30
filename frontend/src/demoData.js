const KEY = 'meetingtojira.demo.v2';

const members = [
  { id: 'u1', name: 'Ayesha Khan', role: 'Frontend developer', initials: 'AK', color: '#6859e8' },
  { id: 'u2', name: 'Hamza Ali', role: 'Backend developer', initials: 'HA', color: '#178c76' },
  { id: 'u3', name: 'Sara Ahmed', role: 'QA engineer', initials: 'SA', color: '#d98743' },
  { id: 'u4', name: 'Omar Farooq', role: 'Product designer', initials: 'OF', color: '#cf6681' },
];

const sprints = [
  {
    id: 's-1',
    name: 'Sprint 14 · Auth & Core UI',
    goal: 'Deliver password strength feedback, resolve reset email delivery, and improve signup verification.',
    status: 'active',
    startDate: '2026-11-10T00:00:00.000Z',
    endDate: '2026-11-24T00:00:00.000Z',
    capacity: 20,
  },
  {
    id: 's-2',
    name: 'Sprint 15 · Checkout & Mobile',
    goal: 'Improve checkout page load times and fix mobile payment transaction handling.',
    status: 'planned',
    startDate: '2026-11-25T00:00:00.000Z',
    endDate: '2026-12-09T00:00:00.000Z',
    capacity: 25,
  },
  {
    id: 's-0',
    name: 'Sprint 13 · Settings & Foundation',
    goal: 'Simplify account settings layout and complete keyboard accessibility pass.',
    status: 'completed',
    startDate: '2026-10-27T00:00:00.000Z',
    endDate: '2026-11-09T00:00:00.000Z',
    capacity: 15,
  },
];

const featureSets = [
  {
    id: 'fs-1',
    name: 'User Authentication & Security',
    description: 'Onboarding flows, credential management, reset delivery, and session validation.',
    targetDate: '2026-11-30',
    owner: 'u2',
  },
  {
    id: 'fs-2',
    name: 'Checkout & Transaction Processing',
    description: 'Cart checkout performance, mobile payment routing, and receipt confirmation.',
    targetDate: '2026-12-15',
    owner: 'u1',
  },
  {
    id: 'fs-3',
    name: 'Account & Workspace Preferences',
    description: 'Settings architecture, accessibility compliance, and layout modernization.',
    targetDate: '2026-11-20',
    owner: 'u4',
  },
];

const initialTickets = [
  {
    id: 't-1',
    meeting_id: 'm-1',
    sprint_id: 's-1',
    feature_set_id: 'fs-1',
    type: 'Story',
    summary: 'Add password strength indicator to onboarding',
    description: 'Show clear password requirements and strength feedback while a user creates an account.\n\nAcceptance criteria\n• Strength updates as the password changes\n• Requirements are accessible to keyboard and screen reader users',
    priority: 'Medium',
    points: 3,
    assignee: 'u1',
    status: 'Pushed',
    workflow_status: 'In Progress',
    jiraKey: 'MTJ-107',
    class_name: 'AuthFormValidator',
    fdd_milestone: 'Code',
    xp_type: 'User Story',
    pair_driver_id: 'u1',
    pair_navigator_id: 'u4',
    acceptance_tests: [
      { id: 'at-1', title: 'Calculates entropy as user types password', passed: true },
      { id: 'at-2', title: 'Exposes aria-live announcement for screen readers', passed: false },
    ],
  },
  {
    id: 't-2',
    meeting_id: 'm-1',
    sprint_id: 's-1',
    feature_set_id: 'fs-1',
    type: 'Bug',
    summary: 'Fix password reset email delivery',
    description: 'Password reset emails are failing for some users. Investigate the delivery path, identify the cause, and verify the fix.',
    priority: 'High',
    points: 5,
    assignee: 'u2',
    status: 'Pushed',
    workflow_status: 'To Do',
    jiraKey: 'MTJ-108',
    class_name: 'MailerService',
    fdd_milestone: 'Design Inspection',
    xp_type: 'Defect',
    pair_driver_id: 'u2',
    pair_navigator_id: 'u3',
    acceptance_tests: [
      { id: 'at-3', title: 'Handles SMTP timeout and attempts fallback queue', passed: false },
      { id: 'at-4', title: 'Emits audit log when reset email is dispatched', passed: true },
    ],
  },
  {
    id: 't-3',
    meeting_id: 'm-1',
    sprint_id: 's-1',
    feature_set_id: 'fs-1',
    type: 'Task',
    summary: 'Add signup flow regression tests',
    description: 'Cover the signup flow and password validation in the automated regression suite.',
    priority: 'Medium',
    points: 3,
    assignee: 'u3',
    status: 'Pushed',
    workflow_status: 'In Review',
    jiraKey: 'MTJ-109',
    class_name: 'SignupTestSuite',
    fdd_milestone: 'Code Inspection',
    xp_type: 'User Story',
    pair_driver_id: 'u3',
    pair_navigator_id: 'u1',
    acceptance_tests: [
      { id: 'at-5', title: 'Automated Playwright test runs on every pull request', passed: true },
      { id: 'at-6', title: 'Simulates network drop during verification step', passed: true },
    ],
  },
  {
    id: 't-4',
    meeting_id: 'm-1',
    sprint_id: 's-1',
    feature_set_id: 'fs-3',
    type: 'Task',
    summary: 'Review updated empty state designs',
    description: 'Share the updated empty state designs with the product team and collect feedback.',
    priority: 'Low',
    points: 2,
    assignee: 'u4',
    status: 'Pushed',
    workflow_status: 'Done',
    jiraKey: 'MTJ-110',
    class_name: 'EmptyStateView',
    fdd_milestone: 'Promote to Build',
    xp_type: 'User Story',
    pair_driver_id: 'u4',
    pair_navigator_id: 'u1',
    acceptance_tests: [
      { id: 'at-7', title: 'Design system tokens adhere to light and dark theme', passed: true },
    ],
  },
  {
    id: 't-5',
    meeting_id: 'm-2',
    sprint_id: 's-2',
    feature_set_id: 'fs-2',
    type: 'Story',
    summary: 'Reduce checkout page load time',
    description: 'Optimize the checkout route and verify performance on mobile.',
    priority: 'High',
    points: 5,
    assignee: 'u2',
    status: 'Pushed',
    workflow_status: 'To Do',
    jiraKey: 'MTJ-104',
    class_name: 'CheckoutBundleLoader',
    fdd_milestone: 'Design',
    xp_type: 'Refactoring',
    pair_driver_id: 'u2',
    pair_navigator_id: 'u1',
    acceptance_tests: [
      { id: 'at-8', title: 'Lighthouse mobile score exceeds 85 on 4G throttle', passed: false },
    ],
  },
  {
    id: 't-6',
    meeting_id: 'm-2',
    sprint_id: 's-2',
    feature_set_id: 'fs-2',
    type: 'Bug',
    summary: 'Resolve mobile payment confirmation error',
    description: 'Investigate and fix the payment confirmation error on mobile devices.',
    priority: 'High',
    points: 3,
    assignee: 'u3',
    status: 'Pushed',
    workflow_status: 'To Do',
    jiraKey: 'MTJ-105',
    class_name: 'PaymentProcessor',
    fdd_milestone: 'Domain Walkthrough',
    xp_type: 'Defect',
    pair_driver_id: 'u3',
    pair_navigator_id: 'u2',
    acceptance_tests: [
      { id: 'at-9', title: 'Handles idempotency key reuse during mobile retry', passed: false },
    ],
  },
  {
    id: 't-7',
    meeting_id: 'm-3',
    sprint_id: 's-0',
    feature_set_id: 'fs-3',
    type: 'Story',
    summary: 'Refresh account settings layout',
    description: 'Simplify navigation and clarify account settings sections.',
    priority: 'Medium',
    points: 5,
    assignee: 'u4',
    status: 'Pushed',
    workflow_status: 'Done',
    jiraKey: 'MTJ-101',
    class_name: 'SettingsNavLayout',
    fdd_milestone: 'Promote to Build',
    xp_type: 'User Story',
    pair_driver_id: 'u4',
    pair_navigator_id: 'u1',
    acceptance_tests: [
      { id: 'at-10', title: 'Navigation tabs respond to left and right arrow keys', passed: true },
    ],
  },
  {
    id: 't-8',
    meeting_id: 'm-3',
    sprint_id: 's-0',
    feature_set_id: 'fs-3',
    type: 'Task',
    summary: 'Audit settings pages for keyboard access',
    description: 'Check focus order and keyboard interaction across account settings.',
    priority: 'Medium',
    points: 3,
    assignee: 'u1',
    status: 'Pushed',
    workflow_status: 'Done',
    jiraKey: 'MTJ-102',
    class_name: 'FocusManager',
    fdd_milestone: 'Promote to Build',
    xp_type: 'User Story',
    pair_driver_id: 'u1',
    pair_navigator_id: 'u3',
    acceptance_tests: [
      { id: 'at-11', title: 'Focus rings maintain 3:1 contrast against background', passed: true },
    ],
  },
  {
    id: 't-9',
    meeting_id: 'm-1',
    sprint_id: null,
    feature_set_id: 'fs-1',
    type: 'Spike',
    summary: 'Spike: Evaluate WebAuthn passkey support',
    description: 'Investigate browser compatibility and backend requirements for WebAuthn passkey authentication.',
    priority: 'Medium',
    points: 3,
    assignee: 'u2',
    status: 'Pushed',
    workflow_status: 'To Do',
    jiraKey: 'MTJ-111',
    class_name: 'PasskeyService',
    fdd_milestone: 'Domain Walkthrough',
    xp_type: 'Spike',
    pair_driver_id: 'u2',
    pair_navigator_id: 'u1',
    acceptance_tests: [
      { id: 'at-12', title: 'Document proof-of-concept with TouchID and Windows Hello', passed: false },
    ],
  },
];

const seed = {
  members,
  sprints,
  featureSets,
  meetings: [
    {
      id: 'm-1',
      title: 'Sprint 14 Daily Standup · Monday',
      ceremony_type: 'Daily Scrum',
      methodology: 'Scrum',
      sprint_id: 's-1',
      date: '2026-11-17T09:15:00',
      status: 'Pushed to Jira',
      transcript: 'Ayesha: I will finish the onboarding screens and add the password strength indicator today. Hamza: The password reset email is failing for some users, I will investigate and fix it as a high priority. Sara: I need to add regression tests for the signup flow before the release. Omar: I will share the updated empty state designs for review.',
      tickets: initialTickets.filter(t => t.meeting_id === 'm-1'),
    },
    {
      id: 'm-2',
      title: 'Sprint 15 Planning · Checkout',
      ceremony_type: 'Sprint Planning',
      methodology: 'Scrum',
      sprint_id: 's-2',
      date: '2026-11-14T10:00:00',
      status: 'Pushed to Jira',
      transcript: 'The team agreed to improve checkout performance and resolve the mobile payment error.',
      tickets: initialTickets.filter(t => t.meeting_id === 'm-2'),
    },
    {
      id: 'm-3',
      title: 'Sprint 13 Retrospective · Account settings',
      ceremony_type: 'Sprint Retrospective',
      methodology: 'Scrum',
      sprint_id: 's-0',
      date: '2026-11-12T14:30:00',
      status: 'Pushed to Jira',
      transcript: 'We need a clearer account settings layout and a keyboard accessibility pass.',
      tickets: initialTickets.filter(t => t.meeting_id === 'm-3'),
    },
  ],
};

export function readWorkspace() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.meetings && saved?.members && saved?.sprints) return saved;
  } catch {}
  localStorage.setItem(KEY, JSON.stringify(seed));
  return structuredClone(seed);
}

export function writeWorkspace(value) {
  localStorage.setItem(KEY, JSON.stringify(value));
  return value;
}

export function resetWorkspace() {
  localStorage.removeItem(KEY);
  return readWorkspace();
}

export function createTickets(transcript, members, options = {}) {
  const lines = transcript
    .split(/\n|(?<=[.!?])\s+/)
    .map(x => x.trim())
    .filter(Boolean);
  const action = /\b(will|need to|needs to|should|must|fix|build|create|add|update|investigate|implement|review|test|ship|finish|share|improve|resolve|write|design|configure|spike|refactor|pair)\b/i;
  const selected = lines.filter(x => action.test(x)).slice(0, 10);
  const candidates = selected;

  return candidates.map((line, i) => {
    let type = 'Task';
    let xpType = 'User Story';
    if (/\b(spike|evaluate|research|prototype)\b/i.test(line)) {
      type = 'Spike';
      xpType = 'Spike';
    } else if (/\b(refactor|clean|speed|optimize)\b/i.test(line)) {
      type = 'Task';
      xpType = 'Refactoring';
    } else if (/\b(bug|broken|error|crash|fail|fix)\b/i.test(line)) {
      type = 'Bug';
      xpType = 'Defect';
    } else if (/\b(user story|feature|as a user|onboarding|improve|screens)\b/i.test(line)) {
      type = 'Story';
      xpType = 'User Story';
    }

    const priority = /\b(blocker|critical|urgent|high priority)\b/i.test(line)
      ? 'High'
      : /\b(later|optional|low priority)\b/i.test(line)
      ? 'Low'
      : 'Medium';

    const words = line.toLowerCase().match(/[a-z]+/g) || [];
    const position = m => words.indexOf(m.name.split(' ')[0].toLowerCase());
    const mentioned = members.filter(m => position(m) >= 0).sort((a, b) => position(a) - position(b));
    const primary = mentioned[0]?.id || '';
    const navigator = mentioned[1]?.id || '';
    const summary = line.replace(/^[A-Z][a-z]+:\s*/, '').replace(/[.!?]+$/, '');

    let className = 'GeneralService';
    if (/\b(auth|login|password|signup)\b/i.test(line)) className = 'AuthService';
    else if (/\b(checkout|payment|cart)\b/i.test(line)) className = 'PaymentGateway';
    else if (/\b(settings|profile)\b/i.test(line)) className = 'SettingsController';

    return {
      id: `t-local-${Date.now()}-${i}`,
      sprint_id: options.sprint_id || 's-1',
      feature_set_id: options.feature_set_id || (i % 2 === 0 ? 'fs-1' : 'fs-2'),
      type,
      summary: summary.charAt(0).toUpperCase() + summary.slice(1),
      description: `${summary}\n\nAcceptance criteria\n• Run the relevant automated tests\n• Review with: ${mentioned.map(m => m.name).join(' & ') || 'Assigned team member'}`,
      priority,
      points: [2, 3, 5, 8][i % 4],
      assignee: primary,
      status: 'Draft',
      workflow_status: 'To Do',
      jiraKey: null,
      class_name: className,
      fdd_milestone: type === 'Bug' ? 'Design Inspection' : type === 'Story' ? 'Code' : 'Design',
      xp_type: xpType,
      pair_driver_id: primary,
      pair_navigator_id: navigator,
      acceptance_tests: [
        { id: `at-${Date.now()}-${i}-1`, title: `Unit test verifies behavior for ${summary.toLowerCase()}`, passed: false },
        { id: `at-${Date.now()}-${i}-2`, title: `Automated integration contract test`, passed: false },
      ],
    };
  });
}
