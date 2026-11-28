const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  tableNumber: { type: Number, required: true, unique: true },
  capacity: { type: Number, required: true },
  status: { type: String, enum: ['Available', 'Reserved', 'Occupied'], default: 'Available' },
  reservedBy: { type: String, default: '' },
  reservationTime: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Table', tableSchema);
