const express = require('express');
const router = express.Router();
const db = require('../database');

// Read (list)
router.get('/', (req, res) => {
  const departments = db.prepare('SELECT * FROM departments ORDER BY name').all();
  res.render('departments/index', { departments, error: req.query.error });
});

// Create (form)
router.get('/new', (req, res) => {
  res.render('departments/form', { department: null, error: null });
});

// Create (save)
router.post('/', (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) {
    return res.render('departments/form', { department: null, error: 'Name is required' });
  }
  db.prepare('INSERT INTO departments (name) VALUES (?)').run(name);
  res.redirect('/departments');
});

// Update (form)
router.get('/:id/edit', (req, res) => {
  const department = db.prepare('SELECT * FROM departments WHERE id = ?').get(req.params.id);
  if (!department) return res.redirect('/departments');
  res.render('departments/form', { department, error: null });
});

// Update (save)
router.post('/:id/edit', (req, res) => {
  const name = (req.body.name || '').trim();
  const department = { id: req.params.id, name };
  if (!name) {
    return res.render('departments/form', { department, error: 'Name is required' });
  }
  db.prepare('UPDATE departments SET name = ? WHERE id = ?').run(name, req.params.id);
  res.redirect('/departments');
});

// Delete
router.post('/:id/delete', (req, res) => {
  const used = db.prepare('SELECT COUNT(*) AS n FROM doctors WHERE department_id = ?').get(req.params.id);
  if (used.n > 0) {
    return res.redirect('/departments?error=Cannot delete a department that has doctors');
  }
  db.prepare('DELETE FROM departments WHERE id = ?').run(req.params.id);
  res.redirect('/departments');
});

module.exports = router;