// routes/goals.js
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Goal = require("../models/Goal");

// Helper: validate ObjectId
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/goals - list all goals
router.get("/", async (req, res, next) => {
  try {
    const goals = await Goal.find().sort({ createdAt: -1 });
    res.json(goals);
  } catch (err) {
    next(err);
  }
});

// POST /api/goals - create a new goal
router.post("/", async (req, res, next) => {
  try {
    const {
      name,
      target,
      saved = 0,
      deadline = null,
      category = "savings",
      monthlyContribution = 0,
    } = req.body;

    if (!name || typeof target === "undefined") {
      return res.status(400).json({ error: "Name and target are required" });
    }

    const goal = new Goal({
      name: String(name).trim(),
      target: Number(target),
      saved: Number(saved || 0),
      deadline: deadline ? new Date(deadline) : null,
      category,
      monthlyContribution: Number(monthlyContribution || 0),
    });

    await goal.save();
    res.status(201).json(goal.toJSON());
  } catch (err) {
    next(err);
  }
});

// PUT /api/goals/:id - update a goal
router.put("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id))
      return res.status(400).json({ error: "Invalid goal id" });

    const allowed = [
      "name",
      "target",
      "saved",
      "deadline",
      "category",
      "monthlyContribution",
    ];
    const updates = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        updates[key] =
          key === "deadline" && req.body[key] ? new Date(req.body[key]) : req.body[key];
      }
    }

    const updated = await Goal.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ error: "Goal not found" });
    res.json(updated.toJSON());
  } catch (err) {
    next(err);
  }
});

// DELETE /api/goals/:id - delete a goal
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id))
      return res.status(400).json({ error: "Invalid goal id" });

    const removed = await Goal.findByIdAndDelete(id);
    if (!removed) return res.status(404).json({ error: "Goal not found" });
    res.json({ success: true, id: removed.id });
  } catch (err) {
    next(err);
  }
});

// POST /api/goals/:id/add-savings - add amount to saved
router.post("/:id/add-savings", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount } = req.body;
    if (!isValidObjectId(id))
      return res.status(400).json({ error: "Invalid goal id" });

    const num = Number(amount);
    if (isNaN(num) || num <= 0)
      return res.status(400).json({ error: "Amount must be a positive number" });

    // Use atomic operator to increment saved
    const updated = await Goal.findByIdAndUpdate(
      id,
      { $inc: { saved: num } },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: "Goal not found" });

    // Optional: ensure saved doesn't exceed target (you can remove or change this)
    if (updated.saved > updated.target) {
      // clamp saved to target
      updated.saved = updated.target;
      await updated.save();
    }

    res.json(updated.toJSON());
  } catch (err) {
    next(err);
  }
});

module.exports = router;
