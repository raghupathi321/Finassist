// server.js
const dotenv = require("dotenv");
const app = require("./app");

// Load environment variables from .env
dotenv.config();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
});