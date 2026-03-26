require('dotenv').config();

const express = require('express');
const cors = require('cors');

// Initialize database on startup
require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/jobs',     require('./routes/jobs'));
app.use('/api/training', require('./routes/training'));
app.use('/api/courses',  require('./routes/courses'));
app.use('/api/search',   require('./routes/search'));

// Admin routes
const adminAuth = require('./middleware/auth');
app.use('/api/admin/login',    require('./routes/admin/login'));
app.use('/api/admin/jobs',     adminAuth, require('./routes/admin/jobs'));
app.use('/api/admin/training', adminAuth, require('./routes/admin/training'));
app.use('/api/admin/courses',  adminAuth, require('./routes/admin/courses'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: true, message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

module.exports = app;
