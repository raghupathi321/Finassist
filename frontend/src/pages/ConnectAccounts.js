import React, { useState } from "react";
import ConnectSources from "../components/ConnectSources";
import Dashboard from "../components/Dashboard";

function ConnectAccounts() {
    const [data, setData] = useState(null);

    // Callback function to receive data from ConnectSources
    const handleDataFetched = (fetchedData) => {
        setData(fetchedData);
    };

    return (
        <div>
            {!data ? (
                // Pass the callback as a prop here!
                <ConnectSources onDataFetched={handleDataFetched} />
            ) : (
                <Dashboard data={data} />
            )}
        </div>
    );
}

export default ConnectAccounts;