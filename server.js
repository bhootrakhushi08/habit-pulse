const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Habit = require('./models/Habit');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/habit_pulse';

mongoose
  .connect(MONGO_URI)
  .then(() => console.log('MongoDB Connected (habit_pulse)'))
  .catch((err) => console.error('MongoDB Error:', err));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

app.get('/api/habits', async (req, res) => {
  try {
    const filter =
      req.query.category && req.query.category !== 'All'
        ? { category: req.query.category }
        : {};
    const habits = await Habit.find(filter).sort({ createdAt: -1 });
    res.json(habits);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch habits' });
  }
});

app.post('/api/habits', async (req, res) => {
  try {
    const { title, category } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Habit title is required' });
    }
    const habit = new Habit({
      title: title.trim(),
      category: category || 'Study'
    });
    await habit.save();
    res.status(201).json(habit);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create habit' });
  }
});

app.patch('/api/habits/:id/toggle', async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    habit.completedToday = !habit.completedToday;
    habit.streak = habit.completedToday
      ? habit.streak + 1
      : Math.max(0, habit.streak - 1);

    await habit.save();
    res.json(habit);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update habit' });
  }
});

app.delete('/api/habits/:id', async (req, res) => {
  try {
    const deleted = await Habit.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Habit not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete habit' });
  }
});

app.listen(PORT, () => console.log(`HabitPulse API running on port ${PORT}`));