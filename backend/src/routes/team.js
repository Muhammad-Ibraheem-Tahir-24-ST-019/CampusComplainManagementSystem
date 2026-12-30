const express = require('express');
const { db } = require('../db/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/team — list all team members for user
router.get('/', (req, res) => {
  try {
    const members = db.prepare(
      'SELECT * FROM team_members WHERE user_id = ? ORDER BY name ASC'
    ).all(req.user.id);

    return res.json({ data: members });
  } catch (err) {
    console.error('Get team error:', err);
    return res.status(500).json({ error: 'Failed to fetch team members' });
  }
});

// POST /api/team — add team member
router.post('/', (req, res) => {
  try {
    const { name, email, avatar_color } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }

    const now = new Date().toISOString();
    const result = db.prepare(
      'INSERT INTO team_members (user_id, name, email, avatar_color, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(req.user.id, name.trim(), email || null, avatar_color || '#6366f1', now);

    const member = db.prepare('SELECT * FROM team_members WHERE id = ?').get(result.lastInsertRowid);

    return res.status(201).json({
      message: 'Team member added',
      data: member,
    });
  } catch (err) {
    console.error('Add team member error:', err);
    return res.status(500).json({ error: 'Failed to add team member' });
  }
});

// DELETE /api/team/:id — remove team member
router.delete('/:id', (req, res) => {
  try {
    const member = db.prepare('SELECT id FROM team_members WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.user.id);

    if (!member) {
      return res.status(404).json({ error: 'Team member not found' });
    }

    db.prepare('DELETE FROM team_members WHERE id = ?').run(req.params.id);

    return res.json({ message: 'Team member removed', data: { id: parseInt(req.params.id) } });
  } catch (err) {
    console.error('Delete team member error:', err);
    return res.status(500).json({ error: 'Failed to remove team member' });
  }
});

module.exports = router;
