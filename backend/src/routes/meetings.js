const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/database');
const authMiddleware = require('../middleware/auth');
const { generateMockTickets } = require('../services/aiProcessor');

const router = express.Router();
router.use(authMiddleware);

// POST /api/meetings — create meeting, run AI, save tickets
router.post('/', async (req, res) => {
  try {
    const { title, transcript } = req.body;
    if (!title || !transcript) {
      return res.status(400).json({ error: 'title and transcript are required' });
    }

    const meetingId = uuidv4();
    const now = new Date().toISOString();

    // Insert meeting as 'processing'
    db.prepare(
      'INSERT INTO meetings (id, user_id, title, transcript, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(meetingId, req.user.id, title, transcript, 'processing', now);

    // Generate tickets via mock AI
    let generatedTickets = [];
    try {
      generatedTickets = generateMockTickets(transcript);
    } catch (aiErr) {
      console.error('AI processing error:', aiErr);
    }

    const processedAt = new Date().toISOString();

    // Save tickets to DB
    const insertTicket = db.prepare(
      `INSERT INTO tickets (id, meeting_id, user_id, issue_type, summary, description, priority, story_points, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const saveAll = db.transaction((tickets) => {
      for (const t of tickets) {
        insertTicket.run(
          t.id,
          meetingId,
          req.user.id,
          t.issue_type,
          t.summary,
          t.description,
          t.priority,
          t.story_points,
          'draft',
          processedAt
        );
      }
    });
    saveAll(generatedTickets);

    // Update meeting status to processed
    db.prepare(
      'UPDATE meetings SET status = ?, processed_at = ? WHERE id = ?'
    ).run('processed', processedAt, meetingId);

    const meeting = db.prepare('SELECT * FROM meetings WHERE id = ?').get(meetingId);
    const tickets = db.prepare('SELECT * FROM tickets WHERE meeting_id = ?').all(meetingId);

    return res.status(201).json({
      message: 'Meeting created and processed',
      data: { meeting, tickets },
    });
  } catch (err) {
    console.error('Create meeting error:', err);
    return res.status(500).json({ error: 'Failed to create meeting' });
  }
});

// GET /api/meetings — list all meetings for user with ticket count
router.get('/', (req, res) => {
  try {
    const meetings = db.prepare(`
      SELECT m.*, COUNT(t.id) as ticket_count
      FROM meetings m
      LEFT JOIN tickets t ON t.meeting_id = m.id
      WHERE m.user_id = ?
      GROUP BY m.id
      ORDER BY m.created_at DESC
    `).all(req.user.id);

    return res.json({ data: meetings });
  } catch (err) {
    console.error('List meetings error:', err);
    return res.status(500).json({ error: 'Failed to fetch meetings' });
  }
});

// GET /api/meetings/:id — single meeting with tickets
router.get('/:id', (req, res) => {
  try {
    const meeting = db.prepare('SELECT * FROM meetings WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);

    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const tickets = db.prepare(`
      SELECT t.*, tm.name as assignee_name, tm.email as assignee_email, tm.avatar_color as assignee_avatar_color
      FROM tickets t
      LEFT JOIN team_members tm ON tm.id = t.assignee_id
      WHERE t.meeting_id = ?
      ORDER BY t.created_at ASC
    `).all(req.params.id);

    return res.json({ data: { meeting, tickets } });
  } catch (err) {
    console.error('Get meeting error:', err);
    return res.status(500).json({ error: 'Failed to fetch meeting' });
  }
});

// DELETE /api/meetings/:id — delete meeting and its tickets (cascade)
router.delete('/:id', (req, res) => {
  try {
    const meeting = db.prepare('SELECT id FROM meetings WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);

    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    db.prepare('DELETE FROM meetings WHERE id = ?').run(req.params.id);

    return res.json({ message: 'Meeting deleted', data: { id: req.params.id } });
  } catch (err) {
    console.error('Delete meeting error:', err);
    return res.status(500).json({ error: 'Failed to delete meeting' });
  }
});

module.exports = router;
