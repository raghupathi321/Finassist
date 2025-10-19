import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import ConnectAccounts from "./pages/ConnectAccounts";
import Dashboard from "./pages/Dashboard";
import ChatBotPage from "./pages/ChatBotPage";
import AuthPage from "./pages/Login";
import GoalsPlanning from "./pages/GoalsPlanning";
import Accounts from "./components/Accounts";   // ✅ Updated import
import Reports from "./components/Reports";     // ✅ Updated import
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  const [financialData, setFinancialData] = useState(null);

  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />

        <Route
          path="/connect"
          element={<ConnectAccounts onDataFetched={setFinancialData} />}
        />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              {financialData ? <Dashboard data={financialData} /> : <Navigate to="/connect" replace />}
            </ProtectedRoute>
          }
        />

        <Route
          path="/goals"
          element={
            <ProtectedRoute>
              <GoalsPlanning />
            </ProtectedRoute>
          }
        />

        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <ChatBotPage />
            </ProtectedRoute>
          }
        />

        {/* New Protected Pages */}
       <Route
  path="/accounts"
  element={
    <ProtectedRoute>
      <Accounts data={financialData} />
    </ProtectedRoute>
  }
/>
<Route
  path="/reports"
  element={
    <ProtectedRoute>
      <Reports data={financialData} />
    </ProtectedRoute>
  }
/>



        {/* Auth Page */}
        <Route path="/auth" element={<AuthPage />} />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
