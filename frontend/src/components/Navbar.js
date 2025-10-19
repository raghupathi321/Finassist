import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export default function Navbar() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    const token = localStorage.getItem("token"); // Checks login status

    const navItems = [
        { name: "Home", path: "/", protected: false },
        { name: "Dashboard", path: "/dashboard", protected: true },
        { name: "Goals & Planning", path: "/goals", protected: true },
        { name: "Chat", path: "/chat", protected: true },
    ];

    // Navigation handler
    const handleNavigation = (path, isProtected) => {
        if (isProtected && !token) {
            navigate("/auth"); // Redirect to login if not authenticated
        } else {
            navigate(path);
        }
        setMobileMenuOpen(false); // Close mobile menu on navigation
    };

    // Logout handler
    const handleLogout = () => {
        localStorage.removeItem("token");
        navigate("/");
        window.location.reload();
    };

    return (
        // --- CHANGE: Updated background to a richer slate color for a more professional feel ---
        <nav className="bg-slate-900/90 backdrop-blur-sm text-white shadow-lg border-b border-slate-700/50 sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">

                    {/* Brand */}
                    <div
                        className="flex-shrink-0 cursor-pointer"
                        onClick={() => navigate("/")}
                    >
                        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 bg-clip-text text-transparent drop-shadow-sm">
                            FinAssist
                        </h2>
                    </div>

                    {/* Desktop Menu */}
                    <div className="hidden md:flex items-center space-x-2">
                        {navItems.map((item) => (
                            <button
                                key={item.name}
                                onClick={() => handleNavigation(item.path, item.protected)}
                                className={`relative px-4 py-2 rounded-lg font-medium transition-all duration-300 ease-in-out ${
                                    location.pathname === item.path
                                        ? "text-white bg-blue-600" // Active link remains a vibrant blue
                                        // --- CHANGE: Updated hover color to match the new slate theme ---
                                        : "text-gray-300 hover:bg-slate-800/60 hover:text-white"
                                }`}
                            >
                                {item.name}
                            </button>
                        ))}

                        {/* Logout Button (Only if logged in) */}
                        {token && (
                            <button
                                onClick={handleLogout}
                                className="ml-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold transition-all duration-300"
                            >
                                Logout
                            </button>
                        )}
                    </div>

                    {/* Mobile Menu Toggle */}
                    <div className="md:hidden">
                        <button
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            // --- CHANGE: Updated focus ring offset color to match the new slate background ---
                            className="p-2 rounded-md text-gray-300 hover:text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-blue-500 transition-transform duration-300"
                            aria-label="Toggle menu"
                        >
                            <svg
                                className={`h-6 w-6 transform transition-transform duration-300 ${
                                    mobileMenuOpen ? "rotate-180" : "rotate-0"
                                }`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                {mobileMenuOpen ? (
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M6 18L18 6M6 6l12 12"
                                    />
                                ) : (
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4 6h16M4 12h16M4 18h16"
                                    />
                                )}
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            <div
                className={`md:hidden bg-slate-900/95 transition-all duration-300 ease-in-out overflow-hidden ${
                    mobileMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                }`}
            >
                <div className="px-2 pt-2 pb-3 space-y-1">
                    {navItems.map((item) => (
                        <button
                            key={item.name}
                            onClick={() => handleNavigation(item.path, item.protected)}
                            className={`block w-full text-left px-3 py-3 rounded-md text-base font-medium transition-colors duration-200 ${
                                location.pathname === item.path
                                    ? "bg-blue-600 text-white"
                                    // --- CHANGE: Updated hover color to match the new slate theme ---
                                    : "text-gray-300 hover:bg-slate-700/50 hover:text-white"
                            }`}
                        >
                            {item.name}
                        </button>
                    ))}

                    {/* Logout for Mobile Menu */}
                    {token && (
                        <button
                            onClick={() => {
                                setMobileMenuOpen(false);
                                handleLogout();
                            }}
                            className="block w-full text-left px-3 py-3 rounded-md text-base font-medium bg-red-600 hover:bg-red-700 text-white transition-colors duration-200"
                        >
                            Logout
                        </button>
                    )}
                </div>
            </div>
        </nav>
    );
}