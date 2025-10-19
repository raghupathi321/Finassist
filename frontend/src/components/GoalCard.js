import React, { useState } from "react";
// We are adding Calendar icon for the deadline
import { Edit, Trash, Plus, Calendar } from "lucide-react";

// Import the new stylesheet
import "./GoalCard.css";

function GoalCard({ goal, onDelete, onEdit, onAddSavings }) {
  const [savingsInput, setSavingsInput] = useState("");

  const handleAddSavingsClick = () => {
    const amount = Number(savingsInput);
    if (amount > 0) {
      onAddSavings(goal.id, amount);
      setSavingsInput("");
    } else {
      alert("Please enter a valid amount to add.");
    }
  };

  // Calculate progress
  const progress = goal.target > 0 ? (goal.saved / goal.target) * 100 : 0;
  // Get a simple class name for the category for CSS styling
  const categoryClassName = `category-${goal.category || 'other'}`;

  return (
    <div className="goal-card">
      {/* --- Header Section --- */}
      <div className="goal-card-header">
        <div>
          <span className={`category-badge ${categoryClassName}`}>
            {goal.category.replace("-", " ")}
          </span>
          <h3 className="goal-title">{goal.name}</h3>
        </div>
        <div className="goal-actions">
          <button onClick={() => onEdit(goal)} className="icon-button">
            <Edit />
          </button>
          <button onClick={() => onDelete(goal.id)} className="icon-button danger">
            <Trash />
          </button>
        </div>
      </div>

      {/* --- Progress Section --- */}
      <div className="goal-card-progress-section">
        <div className="progress-details">
          <span className="progress-saved">₹{goal.saved.toLocaleString()}</span>
          <span className="progress-target">Target: ₹{goal.target.toLocaleString()}</span>
        </div>
        <div className="progress-bar-container">
          <div className="progress-bar-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
        </div>
        <p className="progress-percentage">{progress.toFixed(1)}%</p>
      </div>
      
      {/* --- Deadline Info Section --- */}
      <div className="goal-card-deadline">
        <Calendar />
        <span>
          Deadline: {goal.deadline ? new Date(goal.deadline).toLocaleDateString() : "Not set"}
        </span>
      </div>

      {/* --- Add Savings Section --- */}
      <div className="goal-card-add-savings">
        <input
          type="number"
          placeholder="Add savings (₹)"
          value={savingsInput}
          onChange={(e) => setSavingsInput(e.target.value)}
          className="add-savings-input"
        />
        <button
          onClick={handleAddSavingsClick}
          className="add-savings-button"
          aria-label="Add Savings"
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}

export default GoalCard;