const express = require('express');
const router = express.Router();
const db = require('../database');

function isPast(date, startTime) {
  const now = new Date();
  const today = now.toLocaleDateString('en-CA'); // YYYY-MM-DD
  const time = now.toTimeString().slice(0, 5);   // HH:MM
  return date < today || (date === today && startTime <= time);
}

function getPatients() {
  return db.prepare('SELECT * FROM patients ORDER BY name').all();
}

// Appointments that can be chosen in the form:
// not already booked by someone else, and not in the past
// (the appointment of the booking being edited is always kept in the list).
function getAppointments(current) {
  const rows = db.prepare(`
    SELECT appointments.*, doctors.name AS doctor_name
    FROM appointments
    JOIN doctors ON appointments.doctor_id = doctors.id
    WHERE appointments.id NOT IN (
      SELECT appointment_id FROM bookings WHERE status = 'booked' AND id != ?
    )
    ORDER BY appointments.date, appointments.start_time
  `).all(current ? current.id : 0);

  return rows.filter(a =>
    !isPast(a.date, a.start_time) ||
    (current && String(current.appointment_id) === String(a.id))
  );
}

function renderForm(res, booking, error) {
  res.render('bookings/form', {
    booking,
    patients: getPatients(),
    appointments: getAppointments(booking && booking.id ? booking : null),
    error
  });
}

// Returns an error message, or null if everything is fine.
// `current` is the existing booking when editing.
function validate(data, current) {
  const { patient_id, appointment_id } = data;
  const status = data.status || 'booked';

  if (!patient_id || !appointment_id) {
    return 'Patient and appointment are required';
  }
  if (!['booked', 'cancelled'].includes(status)) {
    return 'Status must be booked or cancelled';
  }
  const patient = db.prepare('SELECT id FROM patients WHERE id = ?').get(patient_id);
  if (!patient) return 'Patient not found';

  const appt = db.prepare('SELECT * FROM appointments WHERE id = ?').get(appointment_id);
  if (!appt) return 'Appointment not found';

  const appointmentChanged = !current || String(current.appointment_id) !== String(appointment_id);
  if (appointmentChanged && isPast(appt.date, appt.start_time)) {
    return 'You cannot book an appointment that is in the past';
  }

  if (status === 'booked') {
    const taken = db.prepare(
      "SELECT id FROM bookings WHERE appointment_id = ? AND status = 'booked' AND id != ?"
    ).get(appointment_id, current ? current.id : 0);
    if (taken) return 'This appointment is already booked';
  }
  return null;
}

// Read (list)
router.get('/', (req, res) => {
  const bookings = db.prepare(`
    SELECT bookings.*,
           patients.name AS patient_name,
           doctors.name AS doctor_name,
           appointments.date, appointments.start_time, appointments.end_time
    FROM bookings
    JOIN patients ON bookings.patient_id = patients.id
    JOIN appointments ON bookings.appointment_id = appointments.id
    JOIN doctors ON appointments.doctor_id = doctors.id
    ORDER BY appointments.date, appointments.start_time
  `).all();
  res.render('bookings/index', { bookings, error: req.query.error });
});

// Create (form)
router.get('/new', (req, res) => {
  renderForm(res, null, null);
});

// Create (save)
router.post('/', (req, res) => {
  const error = validate(req.body, null);
  if (error) return renderForm(res, req.body, error);

  const { patient_id, appointment_id } = req.body;
  db.prepare(
    "INSERT INTO bookings (patient_id, appointment_id, status) VALUES (?, ?, 'booked')"
  ).run(patient_id, appointment_id);
  res.redirect('/bookings');
});

// Update (form)
router.get('/:id/edit', (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!booking) return res.redirect('/bookings');
  renderForm(res, booking, null);
});

// Update (save)
router.post('/:id/edit', (req, res) => {
  const current = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
  if (!current) return res.redirect('/bookings');

  const error = validate(req.body, current);
  if (error) {
    return renderForm(res, { ...req.body, id: current.id, appointment_id: current.appointment_id }, error);
  }

  const { patient_id, appointment_id } = req.body;
  const status = req.body.status || 'booked';
  db.prepare(
    'UPDATE bookings SET patient_id = ?, appointment_id = ?, status = ? WHERE id = ?'
  ).run(patient_id, appointment_id, status, req.params.id);
  res.redirect('/bookings');
});

// Cancel (quick action: sets status to cancelled)
router.post('/:id/cancel', (req, res) => {
  db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(req.params.id);
  res.redirect('/bookings');
});

// Delete
router.post('/:id/delete', (req, res) => {
  db.prepare('DELETE FROM bookings WHERE id = ?').run(req.params.id);
  res.redirect('/bookings');
});

module.exports = router;
