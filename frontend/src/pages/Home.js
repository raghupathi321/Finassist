
import React, { useState, useEffect } from "react";

import { useNavigate } from "react-router-dom";

// --- Section 1: Hero Section ---
const HeroSection = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token"); // ✅ Check login status

  return (
    <div className="container mx-auto px-6 py-20 lg:py-32">
      <div className="flex flex-col lg:flex-row items-center justify-between">
        {/* Left Side: Text Content */}
        <div className="lg:w-1/2 mb-10 lg:mb-0">
          <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
            Unlock Your Financial Future. <br /> All in One Place.
          </h1>
          <p className="text-lg md:text-xl text-gray-600 mb-8">
            Aggregate your accounts, visualize your net worth, and get AI-powered insights to achieve your goals faster.
          </p> 

          {/* ✅ Show button only if NOT logged in */}
          {!token && (
            <button
              onClick={() => navigate("/auth")}
              className="bg-blue-600 text-white font-bold py-3 px-8 rounded-lg hover:bg-blue-700 transition duration-300"
            >
              Get Started for Free
            </button>
          )}
        </div>

        {/* Right Side: Image Placeholder */}
        {/* Right Side: Image */}
<div className="lg:w-1/2">
  <div
    className="rounded-lg shadow-xl w-full h-80 bg-cover bg-center"
    style={{ backgroundImage: "url('/background.png')" }}
  ></div>
</div>

      </div>
    </div>
  );
};

// --- New, Visually Appealing Dual-Tone Icons ---

// For "Connect Everything" - A more abstract 'hub' or 'network' icon
const IconConnect = ({ className = "w-8 h-8" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Semi-transparent background fill */}
    <path d="M12 5V3" fill="currentColor" opacity="0.2" />
    <path d="M12 21v-2" fill="currentColor" opacity="0.2" />
    <path d="M5 12H3" fill="currentColor" opacity="0.2" />
    <path d="M21 12h-2" fill="currentColor" opacity="0.2" />
    <path d="m16.2 7.8-.1-.1" fill="currentColor" opacity="0.2" />
    <path d="m7.9 16.1.1.1" fill="currentColor" opacity="0.2" />
    <path d="m16.1 16.1-.1.1" fill="currentColor" opacity="0.2" />
    <path d="m7.8 7.8.1-.1" fill="currentColor" opacity="0.2" />
    {/* Main outline */}
    <circle cx="12" cy="12" r="4" />
    <path d="M12 5V3" />
    <path d="M12 21v-2" />
    <path d="M5 12H3" />
    <path d="M21 12h-2" />
    <path d="m16.2 7.8-.1-.1" />
    <path d="m7.9 16.1.1.1" />
    <path d="m16.1 16.1-.1.1" />
    <path d="m7.8 7.8.1-.1" />
  </svg>
);

// For "Visualize Your Wealth" - A dynamic line chart showing growth
const IconVisualize = ({ className = "w-8 h-8" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Semi-transparent background fill */}
    <path d="M3 3v18h18" fill="currentColor" opacity="0.2" />
    <path d="M7 12l5-5 5 5-5 5Z" fill="currentColor" opacity="0.2" />
    {/* Main outline */}
    <path d="M3 3v18h18" />
    <path d="m19 9-5 5-4-4-3 3" />
  </svg>
);


// For "AI-Powered Insights" - An abstract brain/neural network icon
const IconAI = ({ className = "w-8 h-8" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Semi-transparent background fill */}
    <path d="M12 2a10 10 0 0 0-10 10c0 4.42 2.87 8.17 6.84 9.5" fill="currentColor" opacity="0.2" />
    <path d="M12 12a2.5 2.5 0 0 0-2.5 2.5c0 1.54.64 2.91 1.68 3.82" fill="currentColor" opacity="0.2" />
    <path d="M12 12a2.5 2.5 0 0 1 2.5 2.5c0 .73-.22 1.4-.6 1.96" fill="currentColor" opacity="0.2" />
    {/* Main outline */}
    <path d="M12 2a10 10 0 0 0-10 10c0 4.42 2.87 8.17 6.84 9.5" />
    <path d="M22 12a10 10 0 0 0-10-10" />
    <path d="M12 12a2.5 2.5 0 0 0-2.5 2.5c0 1.54.64 2.91 1.68 3.82" />
    <path d="M12 12a2.5 2.5 0 0 1 2.5 2.5c0 .73-.22 1.4-.6 1.96" />
    <path d="M15.16 21.5A10 10 0 0 0 22 12" />
    <path d="M12 12h.01" />
  </svg>
);

// For "Bank-Grade Security" - A shield with a keyhole for a modern security feel
const IconSecurity = ({ className = "w-8 h-8" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Semi-transparent background fill */}
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="currentColor" opacity="0.2" />
    {/* Main outline */}
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m12 14.5-1 1-2 2" />
    <circle cx="12" cy="11.5" r="2.5" />
  </svg>
);
// --- Section 2: Features Section ---
const FeaturesSection = () => {
  const IconPlaceholder = ({ icon }) => (
    <div className="bg-blue-100 text-blue-600 rounded-full h-12 w-12 flex items-center justify-center mb-4 text-xl">
      {icon}
    </div>
  );

 // 2. Update your features array to use the icon components

const features = [
  {
    title: "Connect Everything",
    description:
      "Link your bank accounts, stocks, mutual funds, and more in one secure, centralized dashboard.",
    icon: <IconConnect />,
  },
  {
    title: "Visualize Your Wealth",
    description:
      "Dynamic charts show your asset allocation, net worth over time, and monthly cash flow at a glance.",
    icon: <IconVisualize />,
  },
  {
    title: "AI-Powered Insights",
    description:
      "Ask our ChatBot questions about your finances and get personalized recommendations and forecasts.",
    icon: <IconAI />,
  },
  {
    title: "Bank-Grade Security",
    description:
      "Your data is protected with AES-256 encryption and robust privacy controls you can trust.",
    icon: <IconSecurity />,
  },
];


  return (
    <div className="bg-white py-20">
      <div className="container mx-auto px-6">
        <h2 className="text-3xl font-bold text-center mb-4">
          A Smarter Way to Manage Your Money
        </h2>
        <p className="text-center text-gray-600 mb-12">
          Our platform gives you the tools you need for a complete financial overview.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="bg-gray-50 p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow"
            >
              <IconPlaceholder icon={feature.icon} />
              <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
              <p className="text-gray-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- Section 3: Call-to-Action (CTA) Section ---
const CtaSection = () => {
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [visible, setVisible] = useState(!token);

  // Watch for token changes in localStorage
  useEffect(() => {
    const interval = setInterval(() => {
      const currentToken = localStorage.getItem("token");
      setToken(currentToken);
      if (currentToken) setVisible(false); // Trigger fade-out
    }, 500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className={`bg-blue-600 text-white transition-all duration-700 ease-in-out ${
        visible ? "opacity-100 max-h-screen py-16" : "opacity-0 max-h-0 py-0 overflow-hidden"
      }`}
    >
      <div className="container mx-auto px-6 text-center">
        <h2 className="text-3xl font-bold mb-4">
          Ready to Take Control of Your Finances?
        </h2>
        <p className="mb-8">
          Join now and start building your financial future today.
        </p>
        <button
          onClick={() => navigate("/auth")}
          className="bg-white text-blue-600 font-bold py-3 px-8 rounded-lg hover:bg-gray-100 transition duration-300"
        >
          Sign Up Now
        </button>
      </div>
    </div>
  );
};


// --- Section 4: Footer ---
const Footer = () => {
  return (
    <div className="bg-gray-800 text-gray-400">
      <div className="container mx-auto px-6 py-8 flex justify-between items-center">
        <p>&copy; 2025 Your Financial Assistant. All rights reserved.</p>
        <div className="flex space-x-6">
          <a href="#" className="hover:text-white">Privacy</a>
          <a href="#" className="hover:text-white">Terms</a>
          <a href="#" className="hover:text-white">Contact</a>
        </div>
      </div>
    </div>
  );
};

// --- Main Home Component ---
function Home() {
  return (
    <div className="bg-gray-50 text-gray-800">
      <HeroSection />
      <FeaturesSection />
      <CtaSection />
      <Footer />
    </div>
  );
}

export default Home;
