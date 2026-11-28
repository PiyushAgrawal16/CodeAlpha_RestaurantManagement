require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const restaurantRoutes = require('./routes/restaurantRoutes');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('RESTAURANT DATABASE CONNECT HO GAYA!'))
  .catch(err => console.error('DB ERROR:', err.message));

app.use('/api', restaurantRoutes);

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`Restaurant Server chal raha hai port ${PORT} par`));
