const express = require('express');
const router = express.Router();
const MenuItem = require('../models/MenuItem');
const Table = require('../models/Table');
const Order = require('../models/Order');
const Inventory = require('../models/Inventory');

// --- MENU ROUTES ---
router.post('/menu', async (req, res) => {
  try {
    const item = await MenuItem.create(req.body);
    res.status(201).json(item);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.get('/menu', async (req, res) => {
  const items = await MenuItem.find().sort({ createdAt: -1 });
  res.json(items);
});

// --- TABLE RESERVATION ROUTES ---
router.post('/tables', async (req, res) => {
  try {
    const table = await Table.create(req.body);
    res.status(201).json(table);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.get('/tables', async (req, res) => {
  const tables = await Table.find().sort({ tableNumber: 1 });
  res.json(tables);
});

router.patch('/tables/:id/reserve', async (req, res) => {
  try {
    const { reservedBy, reservationTime, status } = req.body;
    const table = await Table.findByIdAndUpdate(
      req.params.id,
      { status: status || 'Reserved', reservedBy: reservedBy || '', reservationTime: reservationTime || '' },
      { new: true }
    );
    res.json(table);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- ORDER PROCESSING ROUTES ---
router.post('/orders', async (req, res) => {
  try {
    const { tableNumber, customerName, items } = req.body;
    const totalAmount = items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    const order = await Order.create({ tableNumber, customerName, items, totalAmount });
    await Table.findOneAndUpdate({ tableNumber }, { status: 'Occupied' });
    res.status(201).json(order);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.get('/orders', async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json(orders);
});

router.patch('/orders/:id/status', async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (req.body.status === 'Paid' && order) {
      await Table.findOneAndUpdate({ tableNumber: order.tableNumber }, { status: 'Available', reservedBy: '', reservationTime: '' });
    }
    res.json(order);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// --- INVENTORY MANAGEMENT ROUTES ---
router.post('/inventory', async (req, res) => {
  try {
    const { itemName, quantity, unit, lowStockThreshold } = req.body;
    const item = await Inventory.findOneAndUpdate(
      { itemName },
      { $inc: { quantity: Number(quantity) }, unit: unit || 'kg', lowStockThreshold: lowStockThreshold || 5 },
      { upsert: true, new: true }
    );
    res.status(201).json(item);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.get('/inventory', async (req, res) => {
  const stock = await Inventory.find().sort({ itemName: 1 });
  res.json(stock);
});

// --- DAILY SALES & REPORTS ---
router.get('/reports/summary', async (req, res) => {
  const totalOrders = await Order.countDocuments();
  const paidOrders = await Order.find({ status: 'Paid' });
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const availableTables = await Table.countDocuments({ status: 'Available' });
  const lowStockItems = await Inventory.find({ $expr: { $lte: ['$quantity', '$lowStockThreshold'] } });
  res.json({ totalOrders, totalRevenue, availableTables, lowStockCount: lowStockItems.length });
});

module.exports = router;
