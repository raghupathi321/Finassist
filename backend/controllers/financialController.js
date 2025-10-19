const DataFile = require('../models/DataFile');
const csv = require('csvtojson');

exports.uploadCSV = async (req, res) => {
    try {
        const userId = req.body.userId; // or get from JWT
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

        const csvString = req.file.buffer.toString();
        const jsonData = await csv().fromString(csvString);

        const newDataFile = new DataFile({
            user: userId,
            filename: req.file.originalname,
            data: jsonData,
        });

        await newDataFile.save();
        res.status(201).json({ message: 'File uploaded successfully', data: newDataFile });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};

exports.getUserData = async (req, res) => {
    try {
        const userId = req.params.userId;
        const files = await DataFile.find({ user: userId });

        // Example suggestion logic
        const suggestions = files.map(file =>
            file.data.map(row => {
                if (row.amount && parseFloat(row.amount) > 1000) {
                    return { ...row, suggestion: 'Good performance' };
                }
                return { ...row, suggestion: 'Needs improvement' };
            })
        );

        res.status(200).json({ files, suggestions });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};