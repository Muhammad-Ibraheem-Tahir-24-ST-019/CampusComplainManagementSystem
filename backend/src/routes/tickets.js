const express = require('express');
const { db } = require('../db/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/tickets?meetingId=xxx
router.get('/', (req, res) => {
  try {
    const { meetingId } = req.query;
    if (!meetingId) {
      return res.status(400).json({ error: 'meetingId query parameter is required' });
    }

    // Verify meeting belongs to user
    const meeting = db.prepare('SELECT id FROM meetings WHERE id = ? AND user_id = ?')
      .get(meetingId, req.user.id);
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const tickets = db.prepare(`
      SELECT t.*, tm.name as assignee_name, tm.email as assignee_email, tm.avatar_color as assignee_avatar_color
      FROM tickets t
      LEFT JOIN team_members tm ON tm.id = t.assignee_id
      WHERE t.meeting_id = ? AND t.user_id = ?
      ORDER BY t.created_at ASC
    `).all(meetingId, req.user.id);

    return res.json({ data: tickets });
  } catch (err) {
    console.error('Get tickets error:', err);
    return res.status(500).json({ error: 'Failed to fetch tickets' });
  }
});

// PUT /api/tickets/:id — update ticket fields
router.put('/:id', (req, res) => {
  try {
    const ticket = db.prepare('SELECT * FROM tickets WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    const {
      summary,
      description,
      priority,
      assignee_id,
      story_points,
      issue_type,
    } = req.body;

    const updatedSummary      = summary      !== undefined ? summary      : ticket.summary;
    const updatedDescription  = description  !== undefined ? description  : ticket.description;
    const updatedPriority     = priority     !== undefined ? priority     : ticket.priority;
    const updatedAssigneeId   = assignee_id  !== undefined ? assignee_id  : ticket.assignee_id;
    const updatedStoryPoints  = story_points !== undefined ? story_points : ticket.story_points;
    const updatedIssueType    = issue_type   !== undefined ? issue_type   : ticket.issue_type;

    db.prepare(`
      UPDATE tickets
      SET summary = ?, description = ?, priority = ?, assignee_id = ?, story_points = ?, issue_type = ?
      WHERE id = ?
    `).run(
      updatedSummary,
      updatedDescription,
      updatedPriority,
      updatedAssigneeId,
      updatedStoryPoints,
      updatedIssueType,
      req.params.id
    );

    const updated = db.prepare(`
      SELECT t.*, tm.name as assignee_name, tm.email as assignee_email, tm.avatar_color as assignee_avatar_color
      FROM tickets t
      LEFT JOIN team_members tm ON tm.id = t.assignee_id
      WHERE t.id = ?
    `).get(req.params.id);

    return res.json({ message: 'Ticket updated', data: updated });
  } catch (err) {
    console.error('Update ticket error:', err);
    return res.status(500).json({ error: 'Failed to update ticket' });
  }
});

// DELETE /api/tickets/:id
router.delete('/:id', (req, res) => {
  try {
    const ticket = db.prepare('SELECT id FROM tickets WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    db.prepare('DELETE FROM tickets WHERE id = ?').run(req.params.id);

    return res.json({ message: 'Ticket deleted', data: { id: req.params.id } });
  } catch (err) {
    console.error('Delete ticket error:', err);
    return res.status(500).json({ error: 'Failed to delete ticket' });
  }
});

module.exports = router;
