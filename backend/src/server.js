const path = require('node:path');

// The hosting process environment takes precedence over an optional local .env.
for (const file of [path.resolve(__dirname, '../../.env'), path.resolve(__dirname, '../.env')]) {
  try {
    process.loadEnvFile(file);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

const express = require('express');
const cors = require('cors');
const { db, initDatabase, resetDatabase } = require('./db/database');
const { generateMockTickets } = require('./services/aiProcessor');

const app = express();
const PORT = process.env.PORT || 3001;
const frontendDir = path.resolve(__dirname, '../../frontend/dist');

const origins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
if (process.env.MTJ_PUBLIC_ORIGIN) {
  const origin = new URL(process.env.MTJ_PUBLIC_ORIGIN);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.origin !== process.env.MTJ_PUBLIC_ORIGIN.replace(/\/$/, '')) {
    throw new Error('MTJ_PUBLIC_ORIGIN must be an HTTP(S) origin without a path.');
  }
  origins.push(origin.origin);
}
app.use(cors({ origin: origins }));
const { invalidInput } = require('./validation.mjs')
app.disable('x-powered-by')
app.use('/api', (req,res,next) => {
  res.set({'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"})
  if ((Number(req.headers['content-length']) || req.headers['transfer-encoding']) && !req.is('application/json'))
    return res.status(415).json({message:'Use application/json.'})
  next()
})
app.use(express.json({limit:'128kb'}))
app.use('/api',(req,res,next)=>{
  const reason=invalidInput(req.method,req.path,req.body,req.originalUrl.split('?').slice(1).join('?'))
  if(reason)return res.status(400).json({message:reason})
  const body=req.body || {}
  const owners = [body.assignee,body.assignee_id,body.driver_id,body.navigator_id,body.pair_driver_id,body.pair_navigator_id]
  const exists = (name,id) => !id || db.get(name).some({id}).value()
  if (!owners.every(id=>exists('members',id)) || !exists('sprints',body.sprint_id) ||
      !exists('featureSets',body.feature_set_id)) {
    return res.status(400).json({message:'Unknown team member, sprint or feature set.'})
  }
  next()
})
app.use((error,req,res,next)=>{
  const status=error.status===413 ? 413 : 400
  res.status(status).json({message:status===413?'Request too large.':'Invalid JSON request.'})
})

const collection = name => db.get(name).value() || [];
const ticketsFor = id => collection('tickets').filter(ticket => ticket.meeting_id === id);
const meetingSummary = meeting => ({ ...meeting, ticket_count: ticketsFor(meeting.id).length });

// Calculate FDD progress for a feature
const MILESTONE_PERCENT = new Map(Object.entries({
  'Domain Walkthrough': 10,
  'Design': 25,
  'Design Inspection': 40,
  'Code': 65,
  'Code Inspection': 85,
  'Promote to Build': 100,
  'Completed': 100,
}));

require('./services/admin').registerAdmin(app, db, resetDatabase);
require('./services/summary').registerSummaries(app, db);

app.get('/api/health', (req, res) => res.json({ status: 'ok', mode: 'demo' }));

app.get('/api/workspace', (req, res) => {
  const allTickets = collection('tickets');
  const sprints = collection('sprints');
  const activeSprint = sprints.find(s => s.status === 'active') || sprints[0] || null;
  res.json({
    mode: 'demo',
    members: collection('members'),
    meetings: collection('meetings').map(meetingSummary),
    sprints,
    activeSprint,
    featureSets: collection('featureSets'),
    ticket_count: allTickets.length,
    pushed_count: allTickets.filter(ticket => ticket.status === 'Pushed').length,
  });
});

app.get('/api/team', (req, res) => res.json({ members: collection('members') }));

app.get('/api/meetings', (req, res) => res.json({ meetings: collection('meetings').map(meetingSummary) }));

app.get('/api/meetings/:id', (req, res) => {
  const meeting = collection('meetings').find(item => item.id === req.params.id);
  if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
  const members = collection('members');
  const tickets = ticketsFor(meeting.id).map(ticket => ({
    ...ticket,
    assignee_name: members.find(member => member.id === ticket.assignee)?.name || null,
  }));
  return res.json({ meeting, tickets });
});

app.post('/api/meetings', (req, res) => {
  const { title, transcript, ceremony_type = 'Daily Scrum', methodology = 'Scrum', sprint_id = null, feature_set_id = null } = req.body || {};

  const meetingId = `m-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
  const meeting = {
    id: meetingId,
    title: title.trim(),
    transcript: transcript.trim(),
    ceremony_type,
    methodology,
    sprint_id,
    feature_set_id,
    date: new Date().toISOString(),
    status: 'Ready to review',
  };

  const generated = generateMockTickets(meeting.transcript, collection('members'), {
    meetingId,
    sprintId: sprint_id,
    featureSetId: feature_set_id,
    methodology,
    ceremonyType: ceremony_type,
  });

  // FIX: Explicitly call .write() on LowDB chained wrappers so items are persisted
  db.get('meetings').unshift(meeting).write();
  if (generated.length) {
    db.get('tickets').push(...generated).write();
  }

  return res.status(201).json({ meeting, tickets: generated });
});

app.post('/api/meetings/:id/tickets', (req, res) => {
  const meeting = collection('meetings').find(item => item.id === req.params.id);
  if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
  const item = req.body || {};
  // A retry after a lost response must return the same draft.
  if (item.client_id !== undefined) {
    if (typeof item.client_id !== 'string' || !item.client_id.trim() || item.client_id.length > 128) {
      return res.status(400).json({ message: 'Invalid client ticket ID.' });
    }
    const saved = ticketsFor(meeting.id).find(t => t.client_id === item.client_id);
    if (saved) return res.json({ ticket: saved });
  }
  if (!item.summary?.trim()) return res.status(400).json({ message: 'Ticket summary is required.' });

  const ticket = {
    id: `t-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    meeting_id: meeting.id,
    client_id: item.client_id,
    sprint_id: Object.hasOwn(item, 'sprint_id') ? item.sprint_id : meeting.sprint_id || null,
    feature_set_id: item.feature_set_id || meeting.feature_set_id || 'fs-1',
    type: item.type || 'Task',
    summary: item.summary.trim(),
    description: item.description || '',
    priority: item.priority || 'Medium',
    points: Number(item.points) || 3,
    assignee: item.assignee || '',
    status: 'Draft',
    workflow_status: item.workflow_status || 'To Do',
    jiraKey: null,
    class_name: item.class_name || 'GeneralService',
    fdd_milestone: item.fdd_milestone || 'Design',
    xp_type: item.xp_type || 'User Story',
    pair_driver_id: item.pair_driver_id || item.assignee || '',
    pair_navigator_id: item.pair_navigator_id || '',
    acceptance_tests: [],
  };

  db.get('tickets').push(ticket).write();
  return res.status(201).json({ ticket });
});

app.put('/api/tickets/:id', (req, res) => {
  const ticket = collection('tickets').find(item => item.id === req.params.id);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
  const values = req.body || {};

  const next = {
    ...ticket,
    ...(values.type !== undefined ? { type: values.type } : {}),
    ...(values.summary !== undefined ? { summary: values.summary } : {}),
    ...(values.description !== undefined ? { description: values.description } : {}),
    ...(values.priority !== undefined ? { priority: values.priority } : {}),
    ...(values.points !== undefined || values.story_points !== undefined ? { points: Number(values.points ?? values.story_points) } : {}),
    ...(values.assignee !== undefined || values.assignee_id !== undefined ? { assignee: values.assignee ?? values.assignee_id ?? '' } : {}),
    ...(values.sprint_id !== undefined ? { sprint_id: values.sprint_id } : {}),
    ...(values.feature_set_id !== undefined ? { feature_set_id: values.feature_set_id } : {}),
    ...(values.workflow_status !== undefined ? { workflow_status: values.workflow_status } : {}),
    ...(values.class_name !== undefined ? { class_name: values.class_name } : {}),
    ...(values.fdd_milestone !== undefined ? { fdd_milestone: values.fdd_milestone } : {}),
    ...(values.xp_type !== undefined ? { xp_type: values.xp_type } : {}),
    ...(values.pair_driver_id !== undefined ? { pair_driver_id: values.pair_driver_id } : {}),
    ...(values.pair_navigator_id !== undefined ? { pair_navigator_id: values.pair_navigator_id } : {}),
  };

  db.get('tickets').find({ id: ticket.id }).assign(next).write();
  return res.json({ ticket: next });
});

app.delete('/api/tickets/:id', (req, res) => {
  const found = collection('tickets').some(item => item.id === req.params.id);
  if (!found) return res.status(404).json({ message: 'Ticket not found' });
  db.get('tickets').remove({ id: req.params.id }).write();
  return res.json({ message: 'Ticket deleted' });
});

app.post('/api/jira/push', (req, res) => {
  const meetingId = req.body?.meeting_id || req.body?.meetingId;
  const meeting = collection('meetings').find(item => item.id === meetingId);
  if (!meeting) return res.status(404).json({ message: 'Meeting not found' });

  const drafts = ticketsFor(meetingId).filter(ticket => ticket.status !== 'Pushed');
  if (!drafts.length) return res.status(400).json({ message: 'No draft tickets to push.' });

  const approved = req.body.approved_ids;
  if (approved !== undefined && (!Array.isArray(approved) || approved.length !== drafts.length ||
      !drafts.every(t => approved.includes(t.id)))) {
    return res.status(409).json({ message: 'Drafts changed. Reopen the meeting to check the ticket list.' });
  }

  let number = db.get('nextJiraNumber').value() || 112;
  const pushed = drafts.map(ticket => {
    const next = {
      ...ticket,
      status: 'Pushed',
      workflow_status: ticket.workflow_status || 'To Do',
      jiraKey: `MTJ-${number++}`,
    };
    db.get('tickets').find({ id: ticket.id }).assign(next).write();
    return next;
  });

  db.get('meetings').find({ id: meetingId }).assign({ status: 'Pushed to Jira' }).write();
  db.set('nextJiraNumber', number).write();
  return res.json({ message: `Simulated ${pushed.length} Jira issue(s).`, pushed_tickets: pushed, mode: 'demo' });
});

// ==========================================
// SCRUM APIS
// ==========================================
app.get('/api/sprints', (req, res) => {
  const allSprints = collection('sprints');
  const allTickets = collection('tickets');
  const sprintsWithStats = allSprints.map(sprint => {
    const sprintTickets = allTickets.filter(t => t.sprint_id === sprint.id);
    const totalPoints = sprintTickets.reduce((acc, t) => acc + (Number(t.points) || 0), 0);
    const completedPoints = sprintTickets
      .filter(t => t.workflow_status === 'Done')
      .reduce((acc, t) => acc + (Number(t.points) || 0), 0);
    return {
      ...sprint,
      ticket_count: sprintTickets.length,
      total_points: totalPoints,
      completed_points: completedPoints,
      progress: totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0,
    };
  });
  res.json({ sprints: sprintsWithStats });
});

app.post('/api/sprints', (req, res) => {
  const { name, goal, startDate, endDate, capacity } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ message: 'Sprint name is required.' });

  const sprint = {
    id: `s-${Date.now()}`,
    name: name.trim(),
    goal: goal?.trim() || '',
    status: 'planned',
    startDate: startDate || new Date().toISOString(),
    endDate: endDate || new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString(),
    capacity: Number(capacity) || 20,
  };

  db.get('sprints').push(sprint).write();
  res.status(201).json({ sprint });
});

app.post('/api/sprints/:id/start', (req, res) => {
  const sprint = collection('sprints').find(s => s.id === req.params.id);
  if (!sprint) return res.status(404).json({ message: 'Sprint not found' });

  // Update current active to planned or keep multiple
  db.get('sprints').find({ id: sprint.id }).assign({ status: 'active' }).write();
  res.json({ message: `Sprint "${sprint.name}" is now active.` });
});

app.post('/api/sprints/:id/complete', (req, res) => {
  const sprint = collection('sprints').find(s => s.id === req.params.id);
  if (!sprint) return res.status(404).json({ message: 'Sprint not found' });

  db.get('sprints').find({ id: sprint.id }).assign({ status: 'completed' }).write();
  res.json({ message: `Sprint "${sprint.name}" completed.` });
});

app.get('/api/scrum/board', (req, res) => {
  const sprints = collection('sprints');
  const sprintId = req.query.sprint_id || sprints.find(s => s.status === 'active')?.id || sprints[0]?.id;
  const sprint = sprints.find(s => s.id === sprintId);
  const members = collection('members');
  const allTickets = collection('tickets');

  const sprintTickets = sprint
    ? allTickets.filter(t => t.sprint_id === sprint.id)
    : allTickets.filter(t => t.status === 'Pushed');

  const decoratedTickets = sprintTickets.map(t => ({
    ...t,
    assignee_name: members.find(m => m.id === t.assignee)?.name || 'Unassigned',
    assignee_avatar: members.find(m => m.id === t.assignee)?.initials || '?',
    assignee_color: members.find(m => m.id === t.assignee)?.color || '#6c7280',
    pair_driver: members.find(m => m.id === t.pair_driver_id) || null,
    pair_navigator: members.find(m => m.id === t.pair_navigator_id) || null,
  }));

  const columns = {
    'To Do': decoratedTickets.filter(t => (t.workflow_status || 'To Do') === 'To Do'),
    'In Progress': decoratedTickets.filter(t => t.workflow_status === 'In Progress'),
    'In Review': decoratedTickets.filter(t => t.workflow_status === 'In Review'),
    'Done': decoratedTickets.filter(t => t.workflow_status === 'Done'),
  };

  const totalPoints = decoratedTickets.reduce((a, t) => a + (Number(t.points) || 0), 0);
  const completedPoints = columns['Done'].reduce((a, t) => a + (Number(t.points) || 0), 0);

  res.json({
    sprint,
    sprints,
    members,
    columns,
    metrics: {
      totalPoints,
      completedPoints,
      progressPercent: totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0,
      totalTickets: decoratedTickets.length,
    },
  });
});

app.get('/api/scrum/backlog', (req, res) => {
  const sprints = collection('sprints');
  const members = collection('members');
  const allTickets = collection('tickets');

  const backlogTickets = allTickets.filter(t => !t.sprint_id).map(t => ({
    ...t,
    assignee_name: members.find(m => m.id === t.assignee)?.name || 'Unassigned',
    assignee_color: members.find(m => m.id === t.assignee)?.color || '#6c7280',
  }));

  const sprintGroups = sprints.map(sprint => {
    const items = allTickets.filter(t => t.sprint_id === sprint.id).map(t => ({
      ...t,
      assignee_name: members.find(m => m.id === t.assignee)?.name || 'Unassigned',
      assignee_color: members.find(m => m.id === t.assignee)?.color || '#6c7280',
    }));
    const totalPoints = items.reduce((acc, t) => acc + (Number(t.points) || 0), 0);
    return {
      ...sprint,
      tickets: items,
      total_points: totalPoints,
    };
  });

  res.json({ backlog: backlogTickets, sprints: sprintGroups, members });
});

// ==========================================
// FDD (FEATURE-DRIVEN DEVELOPMENT) APIS
// ==========================================
app.get('/api/fdd/parking-lot', (req, res) => {
  const featureSets = collection('featureSets');
  const allTickets = collection('tickets');
  const members = collection('members');

  const parkingLot = featureSets.map(fs => {
    const fsTickets = allTickets.filter(t => t.feature_set_id === fs.id);
    const ownerMember = members.find(m => m.id === fs.owner);

    let progressSum = 0;
    fsTickets.forEach(t => {
      const milestone = t.fdd_milestone || 'Design';
      progressSum += MILESTONE_PERCENT.get(milestone) ?? 25;
    });

    const averageProgress = fsTickets.length > 0 ? Math.round(progressSum / fsTickets.length) : 0;
    const completedCount = fsTickets.filter(t => t.fdd_milestone === 'Promote to Build' || t.fdd_milestone === 'Completed').length;

    return {
      ...fs,
      owner_name: ownerMember?.name || 'Unassigned',
      owner_initials: ownerMember?.initials || '?',
      owner_color: ownerMember?.color || '#6859e8',
      total_features: fsTickets.length,
      completed_features: completedCount,
      progress_percent: averageProgress,
      features: fsTickets.map(t => ({
        ...t,
        assignee_name: members.find(m => m.id === t.assignee)?.name || 'Unassigned',
      })),
    };
  });

  res.json({ featureSets: parkingLot, members });
});

app.put('/api/fdd/milestone/:ticketId', (req, res) => {
  const { milestone } = req.body;
  const ticket = collection('tickets').find(t => t.id === req.params.ticketId);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  const next = {
    ...ticket,
    fdd_milestone: milestone,
    ...(milestone === 'Promote to Build' || milestone === 'Completed' ? { workflow_status: 'Done' } : {}),
  };
  db.get('tickets').find({ id: ticket.id }).assign(next).write();
  res.json({ ticket: next });
});

// ==========================================
// XP (EXTREME PROGRAMMING) APIS
// ==========================================
app.get('/api/xp/iteration', (req, res) => {
  const members = collection('members');
  const allTickets = collection('tickets');
  const activeSprint = collection('sprints').find(s => s.status === 'active');

  const iterationTickets = allTickets.filter(t => !activeSprint || t.sprint_id === activeSprint.id || t.status === 'Pushed');

  // Pair allocation matrix
  const pairMatrix = [];
  members.forEach(driver => {
    members.forEach(navigator => {
      if (driver.id !== navigator.id) {
        const pairedTickets = iterationTickets.filter(
          t => t.pair_driver_id === driver.id && t.pair_navigator_id === navigator.id
        );
        if (pairedTickets.length > 0) {
          pairMatrix.push({
            driver,
            navigator,
            tickets: pairedTickets,
            count: pairedTickets.length,
          });
        }
      }
    });
  });

  // TDD Acceptance Tests pass rates
  let totalTests = 0;
  let passedTests = 0;
  iterationTickets.forEach(t => {
    (t.acceptance_tests || []).forEach(test => {
      totalTests++;
      if (test.passed) passedTests++;
    });
  });

  const spikes = iterationTickets.filter(t => t.xp_type === 'Spike' || t.type === 'Spike');
  const refactorings = iterationTickets.filter(t => t.xp_type === 'Refactoring');

  res.json({
    iteration: activeSprint || { name: 'Current Iteration', goal: 'Test-driven release cycle' },
    tickets: iterationTickets.map(t => ({
      ...t,
      driver_name: members.find(m => m.id === t.pair_driver_id)?.name || 'Unassigned',
      navigator_name: members.find(m => m.id === t.pair_navigator_id)?.name || 'Solo',
    })),
    pairMatrix,
    spikes,
    refactorings,
    tddStats: {
      totalTests,
      passedTests,
      passRate: totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0,
    },
    members,
  });
});

app.put('/api/xp/pair/:ticketId', (req, res) => {
  const { driver_id, navigator_id } = req.body;
  const ticket = collection('tickets').find(t => t.id === req.params.ticketId);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  const next = { ...ticket, pair_driver_id: driver_id, pair_navigator_id: navigator_id, assignee: driver_id };
  db.get('tickets').find({ id: ticket.id }).assign(next).write();
  res.json({ ticket: next });
});

app.put('/api/xp/test/:ticketId/:testId', (req, res) => {
  const ticket = collection('tickets').find(t => t.id === req.params.ticketId);
  if (!ticket) return res.status(404).json({ message: 'Ticket not found' });

  const tests = (ticket.acceptance_tests || []).map(test =>
    test.id === req.params.testId ? { ...test, passed: !test.passed } : test
  );

  const next = { ...ticket, acceptance_tests: tests };
  db.get('tickets').find({ id: ticket.id }).assign(next).write();
  res.json({ ticket: next });
});

// Keep unknown API paths JSON; never let the React fallback intercept them.
app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));

// Serve the built Vite application from the same process and origin as the API.
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
  });
  next();
});
app.use(express.static(frontendDir, { index: false, dotfiles: 'ignore' }));
app.get('*', (req, res, next) => {
  // Missing assets must remain 404s rather than returning HTML to a script request.
  if (!req.accepts('html') || req.path.split('/').some(segment => segment.startsWith('.')) || path.extname(req.path) || /^\/assets(?:\/|$)/i.test(req.path)) return next();
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(frontendDir, 'index.html'), error => {
    if (!error) return;
    if (error.code === 'ENOENT' && !res.headersSent) {
      return res.status(503).json({ message: 'Frontend build missing. Run npm run build from the repository root.' });
    }
    next(error);
  });
});
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

initDatabase();
function start() {
  return app.listen(PORT, '0.0.0.0', () => console.log(`MeetingToJira listening on port ${PORT}`));
}
if (require.main === module) start();
module.exports = app;
module.exports.start = start;
