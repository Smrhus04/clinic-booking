const db = require('./database');

const departments = ['Cardiology', 'Pediatrics', 'Neurology', 'Dermatology', 'Orthopedics'];

const doctors = [
  ['Dr. Nagy Péter', 'Heart specialist', '+36 20 111 1111', 'Cardiology'],
  ['Dr. Kovács Anna', 'Cardiac surgery', '+36 30 222 2222', 'Cardiology'],
  ['Dr. Szabó Gábor', 'Child health', '+36 70 333 3333', 'Pediatrics'],
  ['Dr. Tóth Katalin', 'Neonatology', '+36 20 444 4444', 'Pediatrics'],
  ['Dr. Horváth László', 'Brain and nerves', '+36 30 555 5555', 'Neurology'],
  ['Dr. Varga Eszter', 'Skin care', '+36 70 666 6666', 'Dermatology'],
  ['Dr. Kiss Balázs', 'Bones and joints', '+36 20 777 7777', 'Orthopedics'],
  ['Dr. Molnár Zsófia', 'Allergy and skin', '+36 30 888 8888', 'Dermatology'],
];
const findDep = db.prepare('SELECT id FROM departments WHERE name = ?');
const addDep = db.prepare('INSERT INTO departments (name) VALUES (?)');
const findDoc = db.prepare('SELECT id FROM doctors WHERE name = ?');
const addDoc = db.prepare(
  'INSERT INTO doctors (name, specialty, phone, department_id) VALUES (?, ?, ?, ?)'
);

departments.forEach(name => {
  if (!findDep.get(name)) addDep.run(name);
});

doctors.forEach(([name, specialty, phone, depName]) => {
  if (!findDoc.get(name)) {
    addDoc.run(name, specialty, phone, findDep.get(depName).id);
  }
});

console.log('Seed data added.');