const express = require("express");
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

const router = express.Router();

// Allowed CSV files
const fileMap = {
    bank: "bank.csv",
    stocks: "stocks.csv",
    loans: "loans.csv",
    "mutual-funds": "mutual_funds.csv",
    assets: "assets.csv",
    "credit-cards": "credit_cards.csv",
};

router.get("/:source", (req, res) => {
    const { source } = req.params;
    const fileName = fileMap[source];

    if (!fileName) return res.status(404).json({ error: "Invalid data source" });

    // FIX: correct path to secure_data folder
    const filePath = path.join(__dirname, "..", "secure_data", fileName);

    if (!fs.existsSync(filePath)) return res.status(404).json({ error: "File not found" });

    const results = [];
    fs.createReadStream(filePath)
        .pipe(csv())
        .on("data", (row) => results.push(row))
        .on("end", () => res.json(results))
        .on("error", (err) => res.status(500).json({ error: err.message }));
});

module.exports = router;