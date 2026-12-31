require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');
const { connectPG, query } = require('./config/pg');

const fs = require('fs');

// Ensure required environment variables are configured
if (!process.env.JWT_SECRET) {
  console.error('[Config Error]: JWT_SECRET is missing. Copy server/.env.example to server/.env and set JWT_SECRET.');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('[Config Error]: DATABASE_URL is missing. Copy server/.env.example to server/.env and set DATABASE_URL.');
  process.exit(1);
}

// Connect to Supabase PostgreSQL
connectPG();

const app = express();
const server = http.createServer(app);

// Socket.IO configuration
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Attach io to express app for controller access
app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Socket.IO Connection Handler
io.on('connection', (socket) => {
  // Join attendance session room for live attendee updates
  socket.on('join_session', (sessionId) => {
    socket.join(`session_${sessionId}`);
  });

  socket.on('leave_session', (sessionId) => {
    socket.leave(`session_${sessionId}`);
  });

  socket.on('disconnect', () => {});
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/leaves', require('./routes/leaveRoutes'));
app.use('/api/parent', require('./routes/parentRoutes'));
app.use('/api/resources', require('./routes/resourceRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/academic', require('./routes/academicRoutes'));
app.use('/api/coordinator', require('./routes/coordinatorRoutes'));
app.use('/api/users', require('./routes/userRoutes'));

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({
      status: 'healthy',
      database: 'connected',
      platform: 'SAIQ — Smart Attendance IQ',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
      platform: 'SAIQ — Smart Attendance IQ',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  }
});

// Serve static client build if it exists
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
});

// Central Error Handler
app.use((err, req, res, next) => {
  console.error('[Server Error]:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error occurred.',
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`[SAIQ Server Running]: http://localhost:${PORT}`);
});

module.exports = { app, server };
