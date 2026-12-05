# Medical Appointment Booking System

A web app for managing doctors, departments, patients, appointments and bookings.

## Tech stack
Node.js, Express, SQLite (better-sqlite3), EJS

## How to run
1. Install Node.js and Git
2. git clone https://github.com/Smrhus04/clinic-booking.git
3. cd clinic-booking
4. npm install
5. node app.js
6. Open http://localhost:3000

The database file (clinic.db) is created automatically on the first run.

## Pages
- /departments
- /doctors
- /patients
- /appointments
- /bookings

## Database tables
- departments (id, name)
- doctors (id, name, specialty, phone, department_id)
- patients (id, name, phone, birth_date, email)
- appointments (id, doctor_id, date, start_time, end_time)
- bookings (id, patient_id, appointment_id, status)

## Team
- ahmed hussein samar: Doctors and Departments
- motayo marie daniel: Patients and Appointments
-elmahi ahmed mohamed noon: Bookings, layout and documentation
