const express = require('express');
const router = express.Router();
const db = require('../database');

function getDoctors() {
  return db.prepare('SELECT * FROM doctors ORDER BY name').all();
}

// Returns an error message, or null if everything is fine.
// ignoreId is used when editing, so an appointment doesn't clash with itself.
function validate(data, ignoreId) {
  const { doctor_id, date, start_time, end_time } = data;
  if (!doctor_id || !date || !start_time || !end_time) {
    return 'All fields are required';
  }
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  if (date < today) return 'The date cannot be in the past';
  if (end_time <= start_time) return 'End time must be after start time';

  const clash = db.prepare(`
    SELECT id FROM appointments
    WHERE doctor_id = ? AND date = ?
      AND start_time < ? AND end_time > ?
      AND id != ?
  `).get(doctor_id, date, end_time, start_time, ignoreId || 0);
  if (clash) return 'This doctor already has an appointment at that time';

  return null;
}

// Read (list)
router.get('/', (req, res) => {
  const appointments = db.prepare(`
    SELECT appointments.*, doctors.name AS doctor_name
    FROM appointments
    JOIN doctors ON appointments.doctor_id = doctors.id
    ORDER BY appointments.date, appointments.start_time
  `).all();
  res.render('appointments/index', { appointments, error: req.query.error });
});

// Create (form)
router.get('/new', (req, res) => {
  res.render('appointments/form', { appointment: null, doctors: getDoctors(), error: null });
});

// Create (save)
router.post('/', (req, res) => {
  const error = validate(req.body);
  if (error) {
    return res.render('appointments/form', {
      appointment: req.body, doctors: getDoctors(), error
    });
  }
  const { doctor_id, date, start_time, end_time } = req.body;
  db.prepare(
    'INSERT INTO appointments (doctor_id, date, start_time, end_time) VALUES (?, ?, ?, ?)'
  ).run(doctor_id, date, start_time, end_time);
  res.redirect('/appointments');
});

// Update (form)
router.get('/:id/edit', (req, res) => {
  const appointment = db.prepare('SELECT * FROM appointments WHERE id = ?').get(req.params.id);
  if (!appointment) return res.redirect('/appointments');
  res.render('appointments/form', { appointment, doctors: getDoctors(), error: null });
});

// Update (save)
router.post('/:id/edit', (req, res) => {
  const error = validate(req.body, req.params.id);
  if (error) {
    return res.render('appointments/form', {
      appointment: { ...req.body, id: req.params.id },
      doctors: getDoctors(),
      error
    });
  }
  const { doctor_id, date, start_time, end_time } = req.body;
  db.prepare(
    'UPDATE appointments SET doctor_id = ?, date = ?, start_time = ?, end_time = ? WHERE id = ?'
  ).run(doctor_id, date, start_time, end_time, req.params.id);
  res.redirect('/appointments');
});

// Delete
router.post('/:id/delete', (req, res) => {
  const used = db.prepare('SELECT COUNT(*) AS n FROM bookings WHERE appointment_id = ?').get(req.params.id);
  if (used.n > 0) {
    return res.redirect('/appointments?error=Cannot delete an appointment that has a booking');
  }
  db.prepare('DELETE FROM appointments WHERE id = ?').run(req.params.id);
  res.redirect('/appointments');
});

module.exports = router;
