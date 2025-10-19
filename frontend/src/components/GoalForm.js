import React, { useState, useEffect } from "react";

function GoalForm({ onSave, initialData, onCancel }) {
  const isEditing = !!initialData;

  const [goal, setGoal] = useState({
    name: "",
    target: "",
    saved: "",
    deadline: "",
    category: "savings",
    monthlyContribution: "",
  });

  useEffect(() => {
    if (isEditing) {
      // Format the deadline correctly for the input[type=date]
      const deadlineDate = initialData.deadline ? new Date(initialData.deadline).toISOString().split('T')[0] : "";
      setGoal({ ...initialData, deadline: deadlineDate });
    }
  }, [initialData, isEditing]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setGoal({ ...goal, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!goal.name || !goal.target) {
      alert("Please provide a name and target amount for your goal.");
      return;
    }
    
    // Convert numeric fields to numbers before saving
    const dataToSave = {
        ...goal,
        target: Number(goal.target),
        saved: Number(goal.saved || 0),
        monthlyContribution: Number(goal.monthlyContribution || 0),
    };

    onSave(dataToSave, !isEditing);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Goal Name */}
        <div>
          <label className="text-sm font-medium text-slate-600">Goal Name *</label>
          <input
            type="text"
            name="name"
            value={goal.name}
            onChange={handleChange}
            className="w-full border border-slate-300 rounded-md p-2 mt-1 text-sm"
          />
        </div>

        {/* Category */}
        <div>
          <label className="text-sm font-medium text-slate-600">Category</label>
          <select
            name="category"
            value={goal.category}
            onChange={handleChange}
            className="w-full border border-slate-300 rounded-md p-2 mt-1 text-sm"
          >
            <option value="savings">Savings</option>
            <option value="emergency">Emergency Fund</option>
            <option value="major-purchase">Major Purchase</option>
            <option value="vacation">Vacation</option>
            <option value="retirement">Retirement</option>
            <option value="education">Education</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Target Amount */}
        <div>
          <label className="text-sm font-medium text-slate-600">Target Amount ₹ *</label>
          <input
            type="number"
            name="target"
            value={goal.target}
            onChange={handleChange}
            className="w-full border border-slate-300 rounded-md p-2 mt-1 text-sm"
          />
        </div>

        {/* Current Savings */}
        <div>
          <label className="text-sm font-medium text-slate-600">Current Savings ₹</label>
          <input
            type="number"
            name="saved"
            value={goal.saved}
            onChange={handleChange}
            className="w-full border border-slate-300 rounded-md p-2 mt-1 text-sm"
            disabled={isEditing} // Often better to adjust savings via transactions, not direct edit
          />
        </div>
        
        {/* Monthly Contribution */}
        <div>
          <label className="text-sm font-medium text-slate-600">Monthly Contribution ₹</label>
           <input
            type="number"
            name="monthlyContribution"
            value={goal.monthlyContribution}
            onChange={handleChange}
            className="w-full border border-slate-300 rounded-md p-2 mt-1 text-sm"
          />
        </div>

        {/* Deadline */}
        <div>
          <label className="text-sm font-medium text-slate-600">Deadline</label>
          <input
            type="date"
            name="deadline"
            value={goal.deadline}
            onChange={handleChange}
            className="w-full border border-slate-300 rounded-md p-2 mt-1 text-sm"
          />
        </div>
      </div>
      
      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 font-medium"
        >
          {isEditing ? "Update Goal" : "Create Goal"}
        </button>
        {onCancel && (
            <button
                type="button"
                onClick={onCancel}
                className="bg-slate-200 text-slate-700 px-6 py-2 rounded-md hover:bg-slate-300 font-medium"
            >
                Cancel
            </button>
        )}
      </div>
    </form>
  );
}

export default GoalForm;