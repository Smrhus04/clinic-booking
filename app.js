const express = require('express');
const app = express();
require('./database');

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.get('/', (req, res) => res.render('home'));

app.use('/departments', require('./routes/departments'));
app.use('/doctors', require('./routes/doctors'));
app.use('/patients', require('./routes/patients'));
app.use('/appointments', require('./routes/appointments'));
app.use('/bookings', require('./routes/bookings'));
app.use((req, res) => {
  res.status(404).render('404');
});
app.listen(3000, () => console.log('http://localhost:3000'));