const envalid = require('envalid');

const env = envalid.cleanEnv(process.env, {
  NODE_ENV: envalid.str({ 
    choices: ['development', 'production', 'test'],
    default: 'development'
  }),
  PORT: envalid.port({ default: 5000 }),
  
  // Database
  DB_HOST: envalid.host({ default: 'localhost' }),
  DB_PORT: envalid.port({ default: 5432 }),
  DB_NAME: envalid.str(),
  DB_USER: envalid.str(),
  DB_PASSWORD: envalid.str(),
  
  // JWT
  JWT_SECRET: envalid.str(),
  JWT_REFRESH_SECRET: envalid.str(),
  JWT_EXPIRE: envalid.str({ default: '7d' }),
  JWT_REFRESH_EXPIRE: envalid.str({ default: '30d' }),
  
  // Email
  EMAIL_HOST: envalid.host({ default: 'smtp.gmail.com' }),
  EMAIL_PORT: envalid.port({ default: 587 }),
  EMAIL_USER: envalid.email(),
  EMAIL_PASSWORD: envalid.str(),
  EMAIL_FROM: envalid.email(),
  
  // Frontend
  FRONTEND_URL: envalid.url({ default: 'http://localhost:3000' }),
  
  // Optional
  LOG_LEVEL: envalid.str({ 
    choices: ['error', 'warn', 'info', 'debug'],
    default: 'info'
  }),
  DB_POOL_MAX: envalid.num({ default: 20 }),
});

module.exports = env;

