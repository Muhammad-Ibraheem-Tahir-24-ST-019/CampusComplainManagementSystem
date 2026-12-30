const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const fs = require('fs');

const dataDir = process.env.MTJ_DATA_DIR || path.join(__dirname, '../../data');
// Only the local process can configure the database directory. No HTTP input reaches this path.
// eslint-disable-next-line security/detect-non-literal-fs-filename
fs.mkdirSync(dataDir, { recursive: true });
const db = low(new FileSync(path.join(dataDir, 'meetingtojira.json')));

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

const tickets = [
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

const meetings = [
  {
    id: 'm-1',
    title: 'Sprint 14 Daily Standup · Monday',
    ceremony_type: 'Daily Scrum',
    methodology: 'Scrum',
    sprint_id: 's-1',
    date: '2026-11-17T09:15:00.000Z',
    status: 'Pushed to Jira',
    transcript: 'Ayesha: I will finish the onboarding screens and add the password strength indicator today.\nHamza: The password reset email is failing for some users, I will investigate and fix it as a high priority.\nSara: I need to add regression tests for the signup flow before the release.\nOmar: I will share the updated empty state designs for review.',
  },
  {
    id: 'm-2',
    title: 'Sprint 15 Planning · Checkout',
    ceremony_type: 'Sprint Planning',
    methodology: 'Scrum',
    sprint_id: 's-2',
    date: '2026-11-14T10:00:00.000Z',
    status: 'Pushed to Jira',
    transcript: 'The team agreed to improve checkout performance and resolve the mobile payment error.',
  },
  {
    id: 'm-3',
    title: 'Sprint 13 Retrospective · Account settings',
    ceremony_type: 'Sprint Retrospective',
    methodology: 'Scrum',
    sprint_id: 's-0',
    date: '2026-11-12T14:30:00.000Z',
    status: 'Pushed to Jira',
    transcript: 'We need a clearer account settings layout and a keyboard accessibility pass.',
  },
];

function initDatabase() {
  db.defaults({
    meetings: [],
    tickets: [],
    members: [],
    sprints: [],
    featureSets: [],
    nextJiraNumber: 112,
    initialized: false,
  }).write();

  if (!db.get('initialized').value()) {
    db.set('members', structuredClone(members))
      .set('sprints', structuredClone(sprints))
      .set('featureSets', structuredClone(featureSets))
      .set('meetings', structuredClone(meetings))
      .set('tickets', structuredClone(tickets))
      .set('nextJiraNumber', 112)
      .set('initialized', true)
      .write();
  }
}

function resetDatabase() {
  db.set('meetings', [])
    .set('tickets', [])
    .set('members', [])
    .set('sprints', [])
    .set('featureSets', [])
    .set('nextJiraNumber', 112)
    .set('initialized', false)
    .write();
  initDatabase();
}

module.exports = { db, initDatabase, resetDatabase };

