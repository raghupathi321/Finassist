import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Target,
  Plus,
  Edit3,
  Trash2,
  TrendingUp,
  PiggyBank,
  AlertCircle,
  Loader2 // Added for a better loading state
} from "lucide-react";

// Import the new CSS file for styling
import "./GoalsPlanning.css";

function GoalsPlanning() {
  // --- All your state and logic functions remain the same ---
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newGoal, setNewGoal] = useState({
    name: "",
    target: "",
    saved: "",
    deadline: "",
    category: "savings",
    monthlyContribution: "",
  });
  const [editingGoal, setEditingGoal] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addSavingsValue, setAddSavingsValue] = useState(0);

  const API_URL = "http://localhost:5000/api/goals";

  useEffect(() => {
    const fetchGoals = async () => {
      try {
        const res = await axios.get(API_URL);
        setGoals(
          res.data.map((g) => ({
            ...g,
            deadline: g.deadline ? new Date(g.deadline).toISOString().split("T")[0] : "",
          }))
        );
      } catch (err) {
        console.error("Error fetching goals:", err);
      } finally {
        setLoading(false);
      }
    };
    // Simulate a slightly longer load time to see the loader
    setTimeout(fetchGoals, 500); 
  }, []);

  const handleAddGoal = async () => {
    if (!newGoal.name || !newGoal.target) {
      alert("Please enter at least a goal name and target amount");
      return;
    }
    try {
      const payload = {
        ...newGoal,
        target: Number(newGoal.target),
        saved: Number(newGoal.saved || 0),
        monthlyContribution: Number(newGoal.monthlyContribution || 0),
        deadline: newGoal.deadline ? new Date(newGoal.deadline) : null,
      };
      const res = await axios.post(API_URL, payload);
      setGoals([
        ...goals,
        { ...res.data, deadline: res.data.deadline ? new Date(res.data.deadline).toISOString().split("T")[0] : "" },
      ]);
      setNewGoal({ name: "", target: "", saved: "", deadline: "", category: "savings", monthlyContribution: "" });
      setShowAddForm(false);
    } catch (err) {
      console.error("Error adding goal:", err);
      alert("Failed to add goal");
    }
  };

  const handleUpdateGoal = async (id, updatedData, extraSavings = 0) => {
    try {
      const payload = {
        ...updatedData,
        saved: Number(updatedData.saved || 0) + Number(extraSavings || 0),
        deadline: updatedData.deadline ? new Date(updatedData.deadline) : null,
      };
      const res = await axios.put(`${API_URL}/${id}`, payload);
      setGoals((prev) =>
        prev.map((goal) =>
          goal.id === id
            ? { ...res.data, deadline: res.data.deadline ? new Date(res.data.deadline).toISOString().split("T")[0] : "" }
            : goal
        )
      );
      setEditingGoal(null);
      setAddSavingsValue(0);
    } catch (err) {
      console.error("Error updating goal:", err);
      alert("Failed to update goal");
    }
  };

  const handleDeleteGoal = async (id) => {
    if (!window.confirm("Are you sure you want to delete this goal?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`);
      setGoals(goals.filter((goal) => goal.id !== id));
    } catch (err) {
      console.error("Error deleting goal:", err);
      alert("Failed to delete goal");
    }
  };
  
  // These utility functions now return class names instead of Tailwind classes
  const getCategoryClassName = (category) => {
      const map = {
          savings: "category-savings",
          emergency: "category-emergency",
          "major-purchase": "category-major-purchase",
          vacation: "category-vacation",
          retirement: "category-retirement",
          education: "category-education",
      };
      return map[category] || "category-other";
  };
  
  const getStatusClassName = (status) => {
      const map = {
          "on-track": "status-on-track",
          behind: "status-behind",
          overdue: "status-overdue",
          "no-deadline": "status-no-deadline",
      };
      return map[status] || "status-no-deadline";
  };
  
  // Your calculation logic remains the same
  const getDeadlineInfo = (goal) => {
      if (!goal.deadline) return { status: "no-deadline", message: "No deadline set" };
      const now = new Date();
      const deadlineDate = new Date(goal.deadline);
      if (deadlineDate <= now) return { status: "overdue", message: "Deadline has passed" };
      if (goal.saved >= goal.target) return { status: "on-track", message: "Goal achieved! 🎉" };
      const msRemaining = deadlineDate - now;
      const monthsRemaining = Math.max(1, msRemaining / (1000 * 60 * 60 * 24 * 30.44));
      const remainingAmount = goal.target - goal.saved;
      const requiredMonthly = remainingAmount / monthsRemaining;
      const difference = (goal.monthlyContribution || 0) - requiredMonthly;
      if (difference >= 0) return { status: "on-track", message: `On track to meet deadline.` };
      else return { status: "behind", message: `Needs ₹${Math.abs(difference).toFixed(0)} more per month.` };
  };

  const totalTargets = goals.reduce((sum, g) => sum + Number(g.target), 0);
  const totalSaved = goals.reduce((sum, g) => sum + Number(g.saved), 0);
  const overallProgress = totalTargets > 0 ? (totalSaved / totalTargets) * 100 : 0;

  if (loading) {
    return (
      <div className="loading-container">
        <Loader2 className="spinner" />
        <p>Loading Your Goals...</p>
      </div>
    );
  }

  return (
    <div className="goals-container">
      {/* --- Header Cards --- */}
      <div className="summary-grid">
        <div className="summary-card">
          <div>
            <p className="summary-card-title">Total Goals</p>
            <h3 className="summary-card-value">{goals.length}</h3>
          </div>
          <Target className="summary-card-icon icon-indigo" />
        </div>
        <div className="summary-card">
          <div>
            <p className="summary-card-title">Total Saved</p>
            <h3 className="summary-card-value icon-green">₹{totalSaved.toLocaleString()}</h3>
          </div>
          <PiggyBank className="summary-card-icon icon-green" />
        </div>
        <div className="summary-card">
          <div>
            <p className="summary-card-title">Overall Progress</p>
            <h3 className="summary-card-value icon-blue">{overallProgress.toFixed(1)}%</h3>
          </div>
          <TrendingUp className="summary-card-icon icon-blue" />
        </div>
      </div>

      {/* --- Add Goal Button --- */}
      <div className="page-header">
        <h1 className="page-title">
          <Target className="icon-indigo" /> Financial Goals
        </h1>
        <button onClick={() => setShowAddForm(!showAddForm)} className="btn btn-primary">
          <Plus /> {showAddForm ? 'Close Form' : 'Add New Goal'}
        </button>
      </div>

      {/* --- Add Goal Form --- */}
      {showAddForm && (
        <div className="form-card add-form-card">
          <h2 className="form-title">Create New Goal</h2>
          <div className="form-grid">
            <input type="text" placeholder="Goal Name *" value={newGoal.name} onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })}/>
            <select value={newGoal.category} onChange={(e) => setNewGoal({ ...newGoal, category: e.target.value })}>
              <option value="savings">Savings</option>
              <option value="emergency">Emergency Fund</option>
              <option value="major-purchase">Major Purchase</option>
              <option value="vacation">Vacation</option>
              <option value="retirement">Retirement</option>
              <option value="education">Education</option>
              <option value="other">Other</option>
            </select>
            <input type="number" placeholder="Target Amount ₹ *" value={newGoal.target} onChange={(e) => setNewGoal({ ...newGoal, target: e.target.value })}/>
            <input type="number" placeholder="Current Savings ₹" value={newGoal.saved} onChange={(e) => setNewGoal({ ...newGoal, saved: e.target.value })}/>
            <input type="number" placeholder="Monthly Contribution ₹" value={newGoal.monthlyContribution} onChange={(e) => setNewGoal({ ...newGoal, monthlyContribution: e.target.value })}/>
            <input type="date" value={newGoal.deadline} onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}/>
          </div>
          <div className="form-actions">
            <button onClick={handleAddGoal} className="btn btn-primary">Create Goal</button>
            <button onClick={() => setShowAddForm(false)} className="btn btn-secondary">Cancel</button>
          </div>
        </div>
      )}

      {/* --- Goals List --- */}
      <div className="goals-grid">
        {goals.length === 0 && !loading ? (
          <div className="empty-state">
            <AlertCircle />
            <h3>No Goals Yet</h3>
            <p>Ready to achieve your dreams? Add your first goal to get started!</p>
          </div>
        ) : (
          goals.map((goal) => {
            const progress = goal.target > 0 ? Math.min((goal.saved / goal.target) * 100, 100) : 0;
            const deadlineInfo = getDeadlineInfo(goal);

            return (
              <div key={goal.id} className="goal-card">
                {editingGoal && editingGoal.id === goal.id ? (
                    // --- Edit Form ---
                    <div className="edit-form-content">
                        <h2 className="form-title">Edit: {goal.name}</h2>
                        <div className="form-grid">
                            <input type="text" value={editingGoal.name} onChange={(e) => setEditingGoal({ ...editingGoal, name: e.target.value })} />
                            <select value={editingGoal.category} onChange={(e) => setEditingGoal({ ...editingGoal, category: e.target.value })}>
                                <option value="savings">Savings</option>
                                <option value="emergency">Emergency Fund</option>
                                <option value="major-purchase">Major Purchase</option>
                                <option value="vacation">Vacation</option>
                                <option value="retirement">Retirement</option>
                                <option value="education">Education</option>
                                <option value="other">Other</option>
                            </select>
                            <input type="number" value={editingGoal.target} onChange={(e) => setEditingGoal({ ...editingGoal, target: e.target.value })}/>
                            <input type="number" placeholder="Add Savings ₹" value={addSavingsValue} onChange={(e) => setAddSavingsValue(e.target.value)} />
                            <input type="number" value={editingGoal.monthlyContribution} onChange={(e) => setEditingGoal({ ...editingGoal, monthlyContribution: e.target.value })} />
                            <input type="date" value={editingGoal.deadline} onChange={(e) => setEditingGoal({ ...editingGoal, deadline: e.target.value })} />
                        </div>
                        <p className="edit-form-note">Current Savings: ₹{editingGoal.saved.toLocaleString()}</p>
                        <div className="form-actions">
                            <button onClick={() => handleUpdateGoal(goal.id, editingGoal, addSavingsValue)} className="btn btn-primary">Update Goal</button>
                            <button onClick={() => setEditingGoal(null)} className="btn btn-secondary">Cancel</button>
                        </div>
                    </div>
                ) : (
                    // --- Display Goal ---
                    <>
                        <div className="goal-card-header">
                            <div>
                                <span className={`category-badge ${getCategoryClassName(goal.category)}`}>
                                {goal.category.replace("-", " ")}
                                </span>
                                <h2 className="goal-card-title">{goal.name}</h2>
                            </div>
                            <div className="goal-card-actions">
                                <button onClick={() => setEditingGoal(goal)} className="icon-btn"> <Edit3 /> </button>
                                <button onClick={() => handleDeleteGoal(goal.id)} className="icon-btn icon-btn-danger"> <Trash2 /> </button>
                            </div>
                        </div>
                        <div className="goal-card-body">
                            <div className="progress-info">
                                <span>₹{goal.saved.toLocaleString()}</span>
                                <span>₹{goal.target.toLocaleString()}</span>
                            </div>
                            <div className="progress-bar-container">
                                <div className="progress-bar" style={{ width: `${progress}%` }}></div>
                            </div>
                           <p className="progress-percent">{progress.toFixed(1)}% Complete</p>
</div>

{/* --- Deadline Section --- */}
<div className="goal-deadline">
  <span className="deadline-label">Deadline:</span>{" "}
  <span className="deadline-date">
    {goal.deadline
      ? new Date(goal.deadline).toLocaleDateString("en-IN", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "Not set"}
  </span>
</div>

{/* --- Status / Deadline Message Section --- */}
<div className={`goal-card-footer ${getStatusClassName(deadlineInfo.status)}`}>
  <AlertCircle />
  <p>{deadlineInfo.message}</p>
</div>

                    </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default GoalsPlanning;