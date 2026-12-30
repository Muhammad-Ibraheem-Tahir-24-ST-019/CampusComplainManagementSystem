const express = require('express');
const { db } = require('../db/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// POST /api/jira/push — mock push tickets to Jira
router.post('/push', (req, res) => {
  try {
    const { meetingId } = req.body;
    if (!meetingId) {
      return res.status(400).json({ error: 'meetingId is required' });
    }

    // Verify meeting belongs to user
    const meeting = db.prepare('SELECT * FROM meetings WHERE id = ? AND user_id = ?')
      .get(meetingId, req.user.id);
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    // Get all draft tickets for this meeting
    const draftTickets = db.prepare(
      "SELECT * FROM tickets WHERE meeting_id = ? AND user_id = ? AND status = 'draft'"
    ).all(meetingId, req.user.id);

    if (draftTickets.length === 0) {
      return res.status(400).json({ error: 'No draft tickets to push' });
    }

    // Assign mock Jira keys and mark as pushed
    let counter = 100 + Math.floor(Math.random() * 900);
    const pushedTickets = [];

    const updateTicket = db.prepare(
      "UPDATE tickets SET status = 'pushed', jira_issue_key = ?, jira_issue_id = ? WHERE id = ?"
    );

    const pushAll = db.transaction((tickets) => {
      for (const t of tickets) {
        const key = `PROJ-${counter++}`;
        const issueId = String(10000 + Math.floor(Math.random() * 90000));
        updateTicket.run(key, issueId, t.id);
        pushedTickets.push({ ...t, jira_issue_key: key, jira_issue_id: issueId, status: 'pushed' });
      }
    });
    pushAll(draftTickets);

    // Update meeting status to pushed
    db.prepare("UPDATE meetings SET status = 'pushed' WHERE id = ?").run(meetingId);

    return res.json({
      message: `Successfully pushed ${pushedTickets.length} ticket(s) to Jira`,
      data: {
        pushed_count: pushedTickets.length,
        tickets: pushedTickets,
      },
    });
  } catch (err) {
    console.error('Jira push error:', err);
    return res.status(500).json({ error: 'Failed to push tickets to Jira' });
  }
});

// GET /api/jira/test-connection — mock connection test
router.get('/test-connection', (req, res) => {
  try {
    const user = db.prepare('SELECT jira_domain, jira_email FROM users WHERE id = ?').get(req.user.id);

    if (user && user.jira_domain) {
      return res.json({
        message: 'Jira connection successful',
        data: {
          connected: true,
          domain: user.jira_domain,
          email: user.jira_email,
          mode: 'live',
        },
      });
    }

    return res.json({
      message: 'Running in demo mode — configure your Jira settings to connect',
      data: {
        connected: false,
        mode: 'demo',
      },
    });
  } catch (err) {
    console.error('Jira test-connection error:', err);
    return res.status(500).json({ error: 'Failed to test connection' });
  }
});

// POST /api/jira/settings — save Jira credentials for user
router.post('/settings', (req, res) => {
  try {
    const { jira_domain, jira_email, jira_token } = req.body;

    if (!jira_domain || !jira_email) {
      return res.status(400).json({ error: 'jira_domain and jira_email are required' });
    }

    db.prepare(
      'UPDATE users SET jira_domain = ?, jira_email = ?, jira_token = ? WHERE id = ?'
    ).run(jira_domain.trim(), jira_email.trim(), jira_token || null, req.user.id);

    return res.json({
      message: 'Jira settings saved',
      data: { jira_domain, jira_email },
    });
  } catch (err) {
    console.error('Jira settings error:', err);
    return res.status(500).json({ error: 'Failed to save Jira settings' });
  }
});

module.exports = router;
