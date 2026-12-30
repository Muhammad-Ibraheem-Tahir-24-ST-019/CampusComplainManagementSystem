const { randomUUID } = require('crypto');

const ACTION = /\b(will|need to|needs to|should|must|fix|build|create|add|update|investigate|implement|review|test|ship|finish|share|improve|resolve|write|design|configure|spike|refactor|pair)\b/i;

function generateMockTickets(transcript, members = [], options = {}) {
  const { sprintId = null, featureSetId = null, methodology = 'Scrum', ceremonyType = 'General' } = options;
  const lines = String(transcript || '')
    .split(/\n|(?<=[.!?])\s+/)
    .map(line => line.trim())
    .filter(Boolean);

  const actions = lines.filter(line => ACTION.test(line)).slice(0, 10);
  const candidates = actions;

  return candidates.map((line, index) => {
    const clean = line.replace(/^[A-Z][a-z]+:\s*/, '').replace(/[.!?]+$/, '');

    // Identify mentioned team members for assignees and XP pairing
    const words = line.toLowerCase().match(/[a-z]+/g) || [];
    const position = m => words.indexOf(m.name.split(' ')[0].toLowerCase());
    const mentioned = members.filter(m => position(m) >= 0).sort((a, b) => position(a) - position(b));
    const primaryAssignee = mentioned[0]?.id || '';
    const navigatorAssignee = mentioned[1]?.id || '';

    // Issue Type & XP Type
    let type = 'Task';
    let xpType = 'User Story';

    if (/\b(spike|evaluate|research|prototype|investigate)\b/i.test(line)) {
      type = 'Spike';
      xpType = 'Spike';
    } else if (/\b(refactor|clean up|optimize|speed up|simplify)\b/i.test(line)) {
      type = 'Task';
      xpType = 'Refactoring';
    } else if (/\b(bug|broken|error|crash|fail|fix|issue|regression)\b/i.test(line)) {
      type = 'Bug';
      xpType = 'Defect';
    } else if (/\b(story|feature|onboarding|indicator|screens|flow|ui)\b/i.test(line)) {
      type = 'Story';
      xpType = 'User Story';
    }

    // Priority
    const priority = /\b(blocker|critical|urgent|high priority|important)\b/i.test(line)
      ? 'High'
      : /\b(later|optional|low priority|low)\b/i.test(line)
      ? 'Low'
      : 'Medium';

    // FDD Formatted Summary & Class Name
    let summary = clean.charAt(0).toUpperCase() + clean.slice(1);
    let className = 'GeneralService';
    if (/\b(auth|login|password|signup|user)\b/i.test(line)) className = 'AuthService';
    else if (/\b(checkout|payment|card|price)\b/i.test(line)) className = 'PaymentGateway';
    else if (/\b(settings|profile|preferences|nav)\b/i.test(line)) className = 'SettingsController';
    else if (/\b(test|spec|regression)\b/i.test(line)) className = 'QualitySuite';

    let fddMilestone = 'Design';
    if (type === 'Bug' || xpType === 'Defect') fddMilestone = 'Design Inspection';
    else if (type === 'Story') fddMilestone = 'Code';

    const points = [2, 3, 5, 8][index % 4];

    // Acceptance criteria & XP TDD tests
    const acceptanceTests = [
      { id: `at-${index}-1`, title: `Unit test verifies behavior for ${summary.toLowerCase()}`, passed: false },
      { id: `at-${index}-2`, title: `Automated integration test verifies end-to-end contract`, passed: false },
    ];

    return {
      id: randomUUID(),
      meeting_id: options.meetingId || null,
      sprint_id: sprintId,
      feature_set_id: featureSetId || (index % 2 === 0 ? 'fs-1' : 'fs-2'),
      type,
      issue_type: type,
      summary: summary.slice(0, 120),
      description: `${summary}\n\nAcceptance criteria\n• Run the relevant automated tests\n• Review with: ${mentioned.map(m => m.name).join(' & ') || 'Assigned team member'}`,
      priority,
      points,
      story_points: points,
      assignee: primaryAssignee,
      assignee_id: primaryAssignee,
      status: 'Draft',
      workflow_status: 'To Do',
      jiraKey: null,
      class_name: className,
      fdd_milestone: fddMilestone,
      xp_type: xpType,
      pair_driver_id: primaryAssignee,
      pair_navigator_id: navigatorAssignee,
      acceptance_tests: acceptanceTests,
    };
  });
}

module.exports = { generateMockTickets };
