const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());


// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/data", require("./routes/dataRoutes"));
app.use("/api/goals", require("./routes/goalsRoutes"));  // <-- ✅ Added Goals route

// Test route
app.get("/", (req, res) => {
  res.send("Financial Assistant Backend Running");
});

module.exports = app;
