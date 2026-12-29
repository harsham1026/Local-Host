const { app, connectDatabase } = require('../server');

module.exports = async (req, res) => {
  try {
    await connectDatabase();
    return app(req, res);
  } catch (err) {
    console.error('Serverless handler error:', err.message);
    return res.status(500).json({ error: 'Database connection error.' });
  }
};
