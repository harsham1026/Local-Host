require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { seedDatabase } = require('./seed');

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

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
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

async function connectDatabase() {
  const configuredUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/police360';
  try {
    await mongoose.connect(configuredUri, { serverSelectionTimeoutMS: 2500 });
    console.log('Connected to MongoDB:', configuredUri);
  } catch (err) {
    console.warn('Local MongoDB unavailable, starting in-memory MongoDB instance...');
    const mongod = await MongoMemoryServer.create();
    const memUri = mongod.getUri();
    await mongoose.connect(memUri);
    console.log('Connected to MongoMemoryServer:', memUri);
  }

  const seedResult = await seedDatabase(false);
  if (!seedResult.skipped) {
    console.log(`Seeded database with ${seedResult.count} personnel records.`);
  }
}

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
