require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { seedDatabase, ensureWeeklyDemoData } = require('./seed');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const rosterRoutes = require('./routes/roster');
const leaveRoutes = require('./routes/leave');
const personnelRoutes = require('./routes/personnel');
const documentRoutes = require('./routes/documents');
const auditRoutes = require('./routes/audit');
const dutyRoleRoutes = require('./routes/dutyRoles');
const spRoutes = require('./routes/sp');
const operationsRoutes = require('./routes/operations');
const geoRoutes = require('./routes/geo');
const profileRoutes = require('./routes/profile');
const attendanceRoutes = require('./routes/attendance');
const payrollRoutes = require('./routes/payroll');
const transferRoutes = require('./routes/transfers');
const specialEventRoutes = require('./routes/specialEvents');

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');

const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin) || origin.endsWith('.onrender.com')) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);
app.options('*', cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/roster', rosterRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/personnel', personnelRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/duty-roles', dutyRoleRoutes);
app.use('/api/sp', spRoutes);
app.use('/api/operations', operationsRoutes);
app.use('/api/geo', geoRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/special-events', specialEventRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'police360-backend',
    dbState: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    station: 'Vinobhanagara Police Station',
    dbState: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED',
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err.message);
  res.status(err.status || 500).json({ error: IS_PROD ? 'Internal server error.' : err.message });
});

let dbConnectPromise = null;

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return;
  if (dbConnectPromise) return dbConnectPromise;

  dbConnectPromise = (async () => {
    const rawUri = String(process.env.MONGODB_URI || '').trim();
    if (IS_PROD && !rawUri) {
      throw new Error('MONGODB_URI environment variable is not set in Render.');
    }
    const configuredUri = rawUri || 'mongodb://127.0.0.1:27017/police360';
    const connectOpts = { serverSelectionTimeoutMS: 15000 };
    if (process.env.DB_NAME) {
      connectOpts.dbName = process.env.DB_NAME.trim();
    }
    try {
      await mongoose.connect(configuredUri, connectOpts);
      console.log('Connected to MongoDB:', configuredUri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@'));
    } catch (err) {
      if (IS_PROD) {
        dbConnectPromise = null;
        throw new Error(`MongoDB Atlas connection failed in production: ${err.message}`);
      }
      console.warn('Local MongoDB unavailable, starting in-memory MongoDB instance...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      const memUri = mongod.getUri();
      await mongoose.connect(memUri);
      console.log('Connected to MongoMemoryServer:', memUri);
    }

    const seedResult = await seedDatabase(false);
    if (!seedResult.skipped) {
      console.log(`Seeded database with ${seedResult.count} personnel records.`);
    }
    try {
      await ensureWeeklyDemoData();
    } catch (wkErr) {
      console.warn('Weekly demo seed skipped:', wkErr.message);
    }
  })();

  return dbConnectPromise;
}

if (require.main === module) {
  connectDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`POLICE360 server running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}

module.exports = { app, connectDatabase };
