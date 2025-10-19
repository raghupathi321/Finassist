import React, { useState, useEffect } from "react";
import {
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    Legend,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// --- HELPER COMPONENTS ---

const CustomBarTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        const value = payload[0].value;
        const color = value >= 0 ? "text-green-600" : "text-red-600";
        return (
            <div className="p-3 bg-white border border-gray-300 rounded shadow-lg text-sm">
                <p className="font-bold">{`Asset Type: ${label}`}</p>
                <p className={color}>
                    {`Profit/Loss: ₹${value.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                    })}`}
                </p>
            </div>
        );
    }
    return null;
};

const RADIAN = Math.PI / 180;
const renderCustomizedLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
}) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
        <text
            x={x}
            y={y}
            fill="white"
            textAnchor={x > cx ? "start" : "end"}
            dominantBaseline="central"
            fontSize={12}
            fontWeight="bold"
        >
            {`${(percent * 100).toFixed(0)}%`}
        </text>
    );
};

const PerformanceTable = ({ title, data, positive = true }) => (
    <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="font-semibold text-gray-700 mb-4">{title}</h3>
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead>
                    <tr className="border-b bg-gray-50">
                        <th className="py-2 px-4 text-xs font-medium text-gray-600">
                            Name
                        </th>
                        <th className="py-2 px-4 text-xs font-medium text-gray-600">
                            Profit/Loss
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((asset, i) => (
                        <tr key={i} className="border-b hover:bg-gray-50">
                            <td className="py-2 px-4 text-sm text-gray-700">
                                {asset.asset_name}
                            </td>
                            <td
                                className={`py-2 px-4 text-sm font-semibold ${
                                    positive ? "text-green-600" : "text-red-600"
                                }`}
                            >
                                ₹{asset.profitLoss.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
);

function Dashboard({ data = {} }) {
    const [assetsByType, setAssetsByType] = useState([]);
    const [profitLossByType, setProfitLossByType] = useState([]);
    const [totalNetWorth, setTotalNetWorth] = useState(0);
    const [totalProfitLoss, setTotalProfitLoss] = useState(0);
    const [totalAssetValue, setTotalAssetValue] = useState(0);
    const [assetLiabilityData, setAssetLiabilityData] = useState([]);
    const [topPerformingAssets, setTopPerformingAssets] = useState([]);
    const [bottomPerformingAssets, setBottomPerformingAssets] = useState([]);

    useEffect(() => {
        if (!data || !data.assets || data.assets.length === 0) return;

        let maxValue = 0;
        data.assets.forEach((a) => {
            maxValue = Math.max(
                maxValue,
                Number(a.current_value || 0),
                Number(a.purchase_value || 0)
            );
        });
        (data["credit-cards"] || []).forEach((c) => {
            maxValue = Math.max(maxValue, Number(c.amount || 0));
        });

        const targetMax = 9000000;
        const scalingFactor = maxValue > targetMax ? targetMax / maxValue : 1;

        const scaledData = {
            assets: data.assets.map((asset) => ({
                ...asset,
                current_value: Number(asset.current_value || 0) * scalingFactor,
                purchase_value: Number(asset.purchase_value || 0) * scalingFactor,
            })),
            "credit-cards": (data["credit-cards"] || []).map((card) => ({
                ...card,
                amount: Number(card.amount || 0) * scalingFactor,
            })),
        };

        let totalAssetsValueCalc = 0;
        let totalProfitLossCalc = 0;
        const categories = {};
        const profitLossMap = {};

        scaledData.assets.forEach((a) => {
            const currentValue = Number(a.current_value || 0);
            const purchaseValue = Number(a.purchase_value || 0);
            const profitLoss = currentValue - purchaseValue;
            const assetType = a.asset_type;

            totalAssetsValueCalc += currentValue;
            totalProfitLossCalc += profitLoss;
            categories[assetType] = (categories[assetType] || 0) + currentValue;
            profitLossMap[assetType] = (profitLossMap[assetType] || 0) + profitLoss;
        });

        const liabilities = (scaledData["credit-cards"] || []).reduce(
            (sum, card) => sum + Number(card.amount || 0),
            0
        );

        setTotalAssetValue(totalAssetsValueCalc);
        setTotalNetWorth(totalAssetsValueCalc - liabilities);
        setTotalProfitLoss(totalProfitLossCalc);

        setAssetsByType(
            Object.entries(categories).map(([name, value], i) => ({
                name,
                value,
                color: [
                    "#3b82f6",
                    "#10b981",
                    "#f59e0b",
                    "#ef4444",
                    "#8b5cf6",
                    "#ec4899",
                    "#6b7280",
                ][i % 7],
            }))
        );

        setProfitLossByType(
            Object.entries(profitLossMap)
                .map(([name, profitLoss]) => ({
                    name,
                    "Profit/Loss": profitLoss,
                }))
                .sort((a, b) => b["Profit/Loss"] - a["Profit/Loss"])
        );

        setAssetLiabilityData([
            { name: "Assets", value: totalAssetsValueCalc, color: "#10b981" },
            { name: "Liabilities", value: liabilities, color: "#ef4444" },
        ]);

        const individualAssetsPerformance = scaledData.assets
            .map((asset) => ({
                ...asset,
                profitLoss: asset.current_value - asset.purchase_value,
            }))
            .sort((a, b) => b.profitLoss - a.profitLoss);

        setTopPerformingAssets(individualAssetsPerformance.slice(0, 5));
        setBottomPerformingAssets(individualAssetsPerformance.slice(-5).reverse());
    }, [JSON.stringify(data)]);

    // --- REPORT GENERATION ---
    const generateReport = () => {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text("Financial Dashboard Report", 14, 22);
        doc.setFontSize(12);
        doc.text(`Total Net Worth: ₹${totalNetWorth.toLocaleString()}`, 14, 32);
        doc.text(`Total Asset Value: ₹${totalAssetValue.toLocaleString()}`, 14, 40);
        doc.text(`Total Portfolio P/L: ₹${totalProfitLoss.toLocaleString()}`, 14, 48);

        doc.text("Top 5 Performing Assets", 14, 58);
        autoTable(doc, {
            startY: 65,
            head: [["Name", "Profit/Loss"]],
            body: topPerformingAssets.map((a) => [a.asset_name, `₹${a.profitLoss.toLocaleString()}`]),
        });

        const nextY = doc.lastAutoTable.finalY + 10 || 100;

        doc.text("Bottom 5 Performing Assets", 14, nextY);
        autoTable(doc, {
            startY: nextY + 5,
            head: [["Name", "Profit/Loss"]],
            body: bottomPerformingAssets.map((a) => [a.asset_name, `₹${a.profitLoss.toLocaleString()}`]),
        });

        doc.save("Financial_Report.pdf");
    };

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <h2 className="text-3xl font-bold mb-4 text-gray-800">
                Financial Dashboard
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-blue-500">
                    <p className="text-sm font-medium text-gray-500">Total Net Worth</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                        ₹{totalNetWorth.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                    </p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-green-500">
                    <p className="text-sm font-medium text-gray-500">Total Asset Value</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">
                        ₹{totalAssetValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                    </p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-yellow-500">
                    <p className="text-sm font-medium text-gray-500">
                        Total Portfolio P/L
                    </p>
                    <p
                        className={`text-2xl font-bold mt-1 ${
                            totalProfitLoss >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                    >
                        ₹{totalProfitLoss.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                    </p>
                </div>
            </div>

            {/* Report Button */}
            <div className="mb-6">
                <button
                    onClick={generateReport}
                    className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700 transition"
                >
                    Download Report
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
                <div className="bg-white p-6 rounded-xl shadow-md lg:col-span-3">
                    <h3 className="font-semibold text-gray-700 mb-4">
                        Profit/Loss by Asset Type
                    </h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart
                            data={profitLossByType}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis
                                dataKey="name"
                                angle={-15}
                                textAnchor="end"
                                height={50}
                                tick={{ fontSize: 10 }}
                            />
                            <YAxis
                                tickFormatter={(value) =>
                                    `₹${(value / 100000).toFixed(1)}L`
                                }
                            />
                            <Tooltip content={<CustomBarTooltip />} />
                            <Bar dataKey="Profit/Loss" name="P/L">
                                {profitLossByType.map((entry, index) => (
                                    <Cell
                                        key={`cell-${index}`}
                                        fill={entry["Profit/Loss"] >= 0 ? "#10b981" : "#ef4444"}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-md lg:col-span-2">
                    <h3 className="font-semibold text-gray-700 mb-4">Asset Allocation</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={assetsByType}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={80}
                                label={renderCustomizedLabel}
                                labelLine={false}
                            >
                                {assetsByType.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                formatter={(value) =>
                                    `₹${value.toLocaleString("en-IN", {
                                        maximumFractionDigits: 0,
                                    })}`
                                }
                            />
                            <Legend
                                layout="vertical"
                                align="right"
                                verticalAlign="middle"
                                wrapperStyle={{ paddingLeft: "20px" }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-md lg:col-span-2">
                    <h3 className="font-semibold text-gray-700 mb-4">
                        Assets vs. Liabilities
                    </h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={assetLiabilityData}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                            >
                                {assetLiabilityData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                formatter={(value) =>
                                    `₹${value.toLocaleString("en-IN", {
                                        maximumFractionDigits: 0,
                                    })}`
                                }
                            />
                            <Legend iconType="circle" />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <PerformanceTable
                        title="Top 5 Performing Assets"
                        data={topPerformingAssets}
                        positive={true}
                    />
                    <PerformanceTable
                        title="Bottom 5 Performing Assets"
                        data={bottomPerformingAssets}
                        positive={false}
                    />
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
