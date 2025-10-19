// src/components/ui/progress.js
import React from "react";

export const Progress = ({ value = 0, max = 100, className = "" }) => {
    const percentage = Math.min((value / max) * 100, 100);

    return (
        <div className={`w-full bg-gray-200 rounded-full h-2 ${className}`}>
            <div
                className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${percentage}%` }}
            ></div>
        </div>
    );
};