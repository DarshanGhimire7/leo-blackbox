const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();

// Middleware
app.use(express.json());

// CORS configuration - works for both local and production
const allowedOrigins = [
  'https://leo-x8sw.onrender.com',
  'http://localhost:3000',
  'http://localhost:5000'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true
}));


// Connect to MongoDB with better error handling
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/leo-club');
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    // Don't exit the process, just log the error for local development
    console.log('Continuing without database connection for development...');
  }
};

// Connect to database
connectDB();

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/members', require('./src/routes/members'));
app.use('/api/admin', require('./src/routes/admin'));
app.use('/api/public', require('./src/routes/public'));
app.use('/api/member-profiles', require('./src/routes/member-profiles'));


// Test API route
app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend is working!' });
});

// ---------- Serve frontend safely ----------
const frontendPath = path.join(__dirname, 'src');

// Serve static files
app.use(express.static(frontendPath));

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});


// Serve member profile page
app.get('/member-profile', (req, res) => {
  res.sendFile(path.join(frontendPath, 'member-profile.html'));
});

// Catch-all route (any route not starting with /api)
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});
// ---------- End frontend serving ----------

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Access the app at: http://localhost:${PORT}`);
});
