const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/saiq_db', {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB Connected]: ${conn.connection.host}/${conn.connection.name}`);

    // Self-healing check: if database has 0 users, run seed automatically
    try {
      const userCount = await conn.connection.collection('users').countDocuments();
      if (userCount === 0) {
        console.log('[Auto-Seed]: Database empty, auto-populating demo data...');
        const { fork } = require('child_process');
        const path = require('path');
        const seedProcess = fork(path.join(__dirname, '..', 'seed.js'));
        seedProcess.on('exit', (code) => {
          console.log(`[Auto-Seed]: Seed process completed with exit code ${code}`);
        });
      }
    } catch (seedErr) {
      console.warn('[Auto-Seed Warning]:', seedErr.message);
    }

    return conn;
  } catch (error) {
    console.error(`[MongoDB Connection Error]: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
