
// ==================== server.js ====================
const app = require('./src/app');
const PORT = process.env.PORT || 5000;
const initScheduler = require('./src/scheduler');

app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV}`);
  initScheduler(); 
});