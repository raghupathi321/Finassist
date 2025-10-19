const DataFile = require('../models/DataFile');
const User = require('../models/User');
const csv = require('csv-parser');
const fs = require('fs');

// Upload CSV files
exports.uploadCsv = async (req, res) => {
    try {
        const files = req.files; // from multer
        if (!files || files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        // Fixed user: abc
        const user = await User.findOne({ username: 'abc' });
        if (!user) return res.status(404).json({ error: 'User not found' });

        const savedFiles = [];

        for (const file of files) {
            const dataRows = [];

            // parse CSV
            await new Promise((resolve, reject) => {
                fs.createReadStream(file.path)
                    .pipe(csv())
                    .on('data', (row) => dataRows.push(row))
                    .on('end', resolve)
                    .on('error', reject);
            });

            const newDataFile = new DataFile({
                filename: file.originalname,
                path: file.path,
                user: user._id,   // use ObjectId
                data: dataRows
            });

            await newDataFile.save();
            savedFiles.push(newDataFile);
        }

        res.json({ message: 'Files uploaded successfully', files: savedFiles });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error during file upload' });
    }
};

// Get all CSV data for the user abc
exports.getUserData = async (req, res) => {
    try {
        const user = await User.findOne({ username: 'abc' });
        if (!user) return res.status(404).json({ error: 'User not found' });

        const files = await DataFile.find({ user: user._id });
        res.json({ files });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching user data' });
    }
};