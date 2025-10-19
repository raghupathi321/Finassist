const express = require("express");
const axios = require("axios");
const router = express.Router();

// Route: POST /api/ask
router.post("/ask", async (req, res) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ error: "Question is required" });
  }

  try {
    // Forward the question to Flask service
    const response = await axios.post("http://localhost:8000/api/ask", { question });
    res.json(response.data);
  } catch (error) {
    console.error("Error communicating with Flask service:", error.message);
    res.status(500).json({ error: "Error communicating with AI service" });
  }
});

module.exports = router;
