const express = require('express');
const router = express.Router();
const db = require('../database');

function validate(data) {
  const name = (data.name || '').trim();
  const email = (data.email || '').trim();
  if (!name) return 'Name is required';
  if (email && !email.includes('@')) return 'Email is not valid';
  return null;
}

// Read (list)
router.get('/', (req, res) => {
  const patients = db.prepare('SELECT * FROM patients ORDER BY name').all();
  res.render('patients/index', { patients, error: req.query.error });
});

// Create (form)
router.get('/new', (req, res) => {
  res.render('patients/form', { patient: null, error: null });
});

// Create (save)
router.post('/', (req, res) => {
  const error = validate(req.body);
  if (error) {
    return res.render('patients/form', { patient: req.body, error });
  }
  const { name, phone, birth_date, email } = req.body;
  db.prepare(
    'INSERT INTO patients (name, phone, birth_date, email) VALUES (?, ?, ?, ?)'
  ).run(name.trim(), phone, birth_date, email);
  res.redirect('/patients');
});

// Update (form)
router.get('/:id/edit', (req, res) => {
  const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
  if (!patient) return res.redirect('/patients');
  res.render('patients/form', { patient, error: null });
});

// Update (save)
router.post('/:id/edit', (req, res) => {
  const error = validate(req.body);
  if (error) {
    return res.render('patients/form', {
      patient: { ...req.body, id: req.params.id },
      error
    });
  }
  const { name, phone, birth_date, email } = req.body;
  db.prepare(
    'UPDATE patients SET name = ?, phone = ?, birth_date = ?, email = ? WHERE id = ?'
  ).run(name.trim(), phone, birth_date, email, req.params.id);
  res.redirect('/patients');
});

// Delete
router.post('/:id/delete', (req, res) => {
  const used = db.prepare('SELECT COUNT(*) AS n FROM bookings WHERE patient_id = ?').get(req.params.id);
  if (used.n > 0) {
    return res.redirect('/patients?error=Cannot delete a patient who has bookings');
  }
  db.prepare('DELETE FROM patients WHERE id = ?').run(req.params.id);
  res.redirect('/patients');
});

module.exports = router;
