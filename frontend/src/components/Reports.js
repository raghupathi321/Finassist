import { Link } from "react-router-dom";


function Reports({ data }) {
  if (!data || !data.assets) {
    return (
      <div className="p-6 text-gray-600">
        Please connect your accounts to view reports.
        <Link to="/connect" className="ml-2 text-blue-500 underline">
          Connect Now
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Render your reports UI */}
    </div>
  );
}

export default Reports;

