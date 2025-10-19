import React, { useState } from "react";

function ConnectSources({ onDataFetched }) {
    const [connecting, setConnecting] = useState(false);

    const handleConnect = async () => {
        if (typeof onDataFetched !== "function") {
            console.error("onDataFetched prop is not a function");
            return;
        }

        setConnecting(true);
        try {
            const sources = ["assets", "credit-cards", "bank", "stocks", "loans", "mutual-funds"];
            const data = {};

            for (const source of sources) {
                const res = await fetch(`http://localhost:5000/api/data/${source}`);
                if (!res.ok) throw new Error(`Failed to fetch ${source}`);
                data[source] = await res.json();
            }

            onDataFetched(data); // pass fetched data to parent
        } catch (err) {
            console.error(err);
            alert("Failed to fetch financial data. Is your backend running?");
        } finally {
            setConnecting(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
            <h2 className="text-3xl font-bold mb-4">Connect Your Financial Sources</h2>
            <p className="text-gray-600 mb-6">Click below to load your financial accounts.</p>
            <button
                onClick={handleConnect}
                disabled={connecting}
                className={`px-6 py-3 rounded-lg text-white font-semibold ${connecting ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"
                    }`}
            >
                {connecting ? "Connecting..." : "Connect Now"}
            </button>
        </div>
    );
}

export default ConnectSources; 