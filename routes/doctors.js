const express = require('express');
const router = express.Router();
const db = require('../database');

function getDepartments() {
  return db.prepare('SELECT * FROM departments ORDER BY name').all();
}

// Read (list)
router.get('/', (req, res) => {
  const doctors = db.prepare(`
    SELECT doctors.*, departments.name AS department_name
    FROM doctors
    LEFT JOIN departments ON doctors.department_id = departments.id
    ORDER BY doctors.name
  `).all();
  res.render('doctors/index', { doctors, error: req.query.error });
});

// Create (form)
router.get('/new', (req, res) => {
  res.render('doctors/form', { doctor: null, departments: getDepartments(), error: null });
});

// Create (save)
router.post('/', (req, res) => {
  const { name, specialty, phone, department_id } = req.body;
  if (!name || !name.trim()) {
    return res.render('doctors/form', {
      doctor: req.body, departments: getDepartments(), error: 'Name is required'
    });
  }
  db.prepare(
    'INSERT INTO doctors (name, specialty, phone, department_id) VALUES (?, ?, ?, ?)'
  ).run(name.trim(), specialty, phone, department_id || null);
  res.redirect('/doctors');
});

// Update (form)
router.get('/:id/edit', (req, res) => {
  const doctor = db.prepare('SELECT * FROM doctors WHERE id = ?').get(req.params.id);
  if (!doctor) return res.redirect('/doctors');
  res.render('doctors/form', { doctor, departments: getDepartments(), error: null });
});

// Update (save)
router.post('/:id/edit', (req, res) => {
  const { name, specialty, phone, department_id } = req.body;
  if (!name || !name.trim()) {
    return res.render('doctors/form', {
      doctor: { ...req.body, id: req.params.id },
      departments: getDepartments(), error: 'Name is required'
    });
  }
  db.prepare(
    'UPDATE doctors SET name = ?, specialty = ?, phone = ?, department_id = ? WHERE id = ?'
  ).run(name.trim(), specialty, phone, department_id || null, req.params.id);
  res.redirect('/doctors');
});

// Delete
router.post('/:id/delete', (req, res) => {
  const used = db.prepare('SELECT COUNT(*) AS n FROM appointments WHERE doctor_id = ?').get(req.params.id);
  if (used.n > 0) {
    return res.redirect('/doctors?error=Cannot delete a doctor who has appointments');
  }
  db.prepare('DELETE FROM doctors WHERE id = ?').run(req.params.id);
  res.redirect('/doctors');
});

module.exports = router;