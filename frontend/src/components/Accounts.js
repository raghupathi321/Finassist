import React from 'react';
 // 1. Import the Sidebar

export default function Accounts() {
  return (
    // 2. Wrap everything in a flex container
    <div className="min-h-screen flex bg-gray-100">
        {/* 3. Add the Sidebar here */}

        {/* 4. This main section holds your page-specific content */}
        <main className="flex-1 p-6 overflow-y-auto">
            <h2 className="text-3xl font-bold mb-4 text-gray-800">Accounts</h2>
            <div className="bg-white p-6 rounded-xl shadow-md">
                <p className="text-gray-600">This is the Accounts page. The sidebar will stay here as you navigate.</p>
                {/* You can add your detailed accounts list and charts here */}
            </div>
        </main>
    </div>
  );
};