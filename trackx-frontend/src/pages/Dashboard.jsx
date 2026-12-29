import { useEffect, useState } from "react";

import {
    Package,
    Clock,
    Truck,
    CheckCircle,
    RefreshCw,
    ArrowRight,
    AlertCircle
} from "lucide-react";

import {
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from "recharts";

import { Link } from "react-router-dom";

import { getPaginatedShipments } from "../api";
import { useAuth } from "../context/AuthContext";
import StatCard from "../components/StatCard";

const COLORS = [
    "#f59e0b",
    "#8b5cf6",
    "#2563eb",
    "#06b6d4",
    "#16a34a"
];

const STATUS_CLASSES = {
    PENDING: "status-pending",
    PICKED_UP: "status-in-transit",
    IN_TRANSIT: "status-in-transit",
    OUT_FOR_DELIVERY: "status-in-transit",
    DELIVERED: "status-delivered"
};

const STATUS_LABELS = {
    PENDING: "Pending",
    PICKED_UP: "Picked Up",
    IN_TRANSIT: "In Transit",
    OUT_FOR_DELIVERY: "Out for Delivery",
    DELIVERED: "Delivered"
};

function formatDate(value) {

    if (!value) return "—";

    const date = new Date(`${value.slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function Dashboard() {

    const { isAdmin } = useAuth();

    const [stats, setStats] = useState({
        total: 0,
        pending: 0,
        pickedUp: 0,
        inTransit: 0,
        outForDelivery: 0,
        delivered: 0
    });

    const [recentShipments, setRecentShipments] =
        useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    // Load dashboard data
    useEffect(() => {

        const controller = new AbortController();

        async function loadDashboard() {

            try {

                setLoading(true);
                setError("");

                const [
                    all,
                    pending,
                    pickedUp,
                    inTransit,
                    outForDelivery,
                    delivered
                ] = await Promise.all([

                    getPaginatedShipments(
                        0, 5, "", "ALL",
                        "id", "desc", controller.signal
                    ),

                    getPaginatedShipments(
                        0, 1, "", "PENDING",
                        "id", "desc", controller.signal
                    ),

                    getPaginatedShipments(
                        0, 1, "", "PICKED_UP",
                        "id", "desc", controller.signal
                    ),

                    getPaginatedShipments(
                        0, 1, "", "IN_TRANSIT",
                        "id", "desc", controller.signal
                    ),

                    getPaginatedShipments(
                        0, 1, "", "OUT_FOR_DELIVERY",
                        "id", "desc", controller.signal
                    ),

                    getPaginatedShipments(
                        0, 1, "", "DELIVERED",
                        "id", "desc", controller.signal
                    )
                ]);

                if (controller.signal.aborted) return;

                setStats({
                    total: all.totalElements ?? 0,
                    pending: pending.totalElements ?? 0,
                    pickedUp: pickedUp.totalElements ?? 0,
                    inTransit: inTransit.totalElements ?? 0,
                    outForDelivery:
                        outForDelivery.totalElements ?? 0,
                    delivered: delivered.totalElements ?? 0
                });

                setRecentShipments(all.content ?? []);

            } catch (err) {

                if (!controller.signal.aborted) {

                    setError(
                        err.message ||
                        "Unable to load dashboard."
                    );
                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadDashboard();

        return () => controller.abort();

    }, [refreshKey, isAdmin]);

    // Refresh dashboard
    function handleRefresh() {

        setRefreshKey(value => value + 1);
    }

    // Total active shipments
    const onTheWay =
        stats.pickedUp +
        stats.inTransit +
        stats.outForDelivery;

    // Chart data
    const chartData = [
        {
            name: "Pending",
            value: stats.pending
        },
        {
            name: "Picked Up",
            value: stats.pickedUp
        },
        {
            name: "In Transit",
            value: stats.inTransit
        },
        {
            name: "Out for Delivery",
            value: stats.outForDelivery
        },
        {
            name: "Delivered",
            value: stats.delivered
        }
    ];

    // Delivery completion percentage
    const deliveryRate = stats.total === 0
        ? 0
        : Math.round(
            (stats.delivered / stats.total) * 100
        );

    // Loading state
    if (loading) {

        return (

            <div
                className="dashboard-card"
                style={{
                    textAlign: "center",
                    padding: "60px 20px"
                }}
                role="status"
            >

                <RefreshCw
                    size={32}
                    className="spinning"
                    style={{
                        color: "#2563eb",
                        marginBottom: "15px"
                    }}
                />

                <h3>Loading dashboard...</h3>

                <p style={{ color: "#64748b" }}>
                    Please wait while we retrieve shipment data.
                </p>

            </div>
        );
    }

    // Error state
    if (error) {

        return (

            <div className="dashboard-card">

                <div
                    className="alert alert-error"
                    role="alert"
                >

                    <AlertCircle size={20} />

                    <span>{error}</span>

                </div>

                <button
                    className="btn btn-primary"
                    onClick={handleRefresh}
                    style={{ marginTop: "16px" }}
                >

                    <RefreshCw size={16} />

                    Try Again

                </button>

            </div>
        );
    }

    return (

        <div className="dashboard">

            {/* Dashboard Heading */}

            <div
                className="dashboard-header"
                style={{ marginBottom: 0 }}
            >

                <div>

                    <h2>
                        {isAdmin
                            ? "Shipment Overview"
                            : "My Shipment Overview"}
                    </h2>

                    <p>
                        {isAdmin
                            ? "Monitor and manage your logistics operations."
                            : "Track your shipments and delivery updates."}
                    </p>

                </div>

                <button
                    className="btn btn-secondary"
                    onClick={handleRefresh}
                >

                    <RefreshCw size={17} />

                    Refresh

                </button>

            </div>

            {/* Statistics Cards */}

            <div className="stats-grid">

                <StatCard
                    title="Total Shipments"
                    value={stats.total}
                    icon={Package}
                    color="blue"
                    description={
                        isAdmin
                            ? "All registered shipments"
                            : "Your registered shipments"
                    }
                />

                <StatCard
                    title="Pending"
                    value={stats.pending}
                    icon={Clock}
                    color="orange"
                    description="Awaiting pickup"
                />

                <StatCard
                    title="On the Way"
                    value={onTheWay}
                    icon={Truck}
                    color="purple"
                    description="Active shipment deliveries"
                />

                <StatCard
                    title="Delivered"
                    value={stats.delivered}
                    icon={CheckCircle}
                    color="green"
                    description="Successfully delivered"
                />

            </div>

            {/* Charts Section */}

            <div className="charts-grid">

                {/* Shipment Distribution */}

                <div className="chart-card">

                    <div className="card-header">

                        <div>

                            <h3>Shipment Distribution</h3>

                            <p style={{
                                color: "#64748b",
                                fontSize: "13px",
                                marginTop: "5px"
                            }}>

                                Breakdown by shipment status

                            </p>

                        </div>

                    </div>

                    <div className="chart-container">

                        {chartData.every(
                            item => item.value === 0
                        ) ? (

                            <div style={{
                                height: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#64748b"
                            }}>

                                No shipment data available.

                            </div>

                        ) : (

                            <ResponsiveContainer
                                width="100%"
                                height="100%"
                            >

                                <PieChart>

                                    <Pie
                                        data={chartData}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius="45%"
                                        outerRadius="70%"
                                        paddingAngle={3}
                                    >

                                        {chartData.map(
                                            (item, index) => (

                                                <Cell
                                                    key={item.name}
                                                    fill={COLORS[index]}
                                                />

                                            )
                                        )}

                                    </Pie>

                                    <Tooltip />

                                    <Legend
                                        verticalAlign="bottom"
                                        wrapperStyle={{
                                            fontSize: "11px"
                                        }}
                                    />

                                </PieChart>

                            </ResponsiveContainer>

                        )}

                    </div>

                </div>

                {/* Shipment Status Summary */}

                <div className="chart-card">

                    <div className="card-header">

                        <div>

                            <h3>Shipment Status Summary</h3>

                            <p style={{
                                color: "#64748b",
                                fontSize: "13px",
                                marginTop: "5px"
                            }}>

                                Shipments in each delivery stage

                            </p>

                        </div>

                    </div>

                    <div className="chart-container">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >

                            <BarChart
                                data={chartData}
                                margin={{
                                    top: 15,
                                    right: 10,
                                    left: 0,
                                    bottom: 35
                                }}
                            >

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#e2e8f0"
                                />

                                <XAxis
                                    dataKey="name"
                                    axisLine={false}
                                    tickLine={false}
                                    interval={0}
                                    angle={-25}
                                    textAnchor="end"
                                    height={65}
                                    tick={{
                                        fontSize: 10,
                                        fill: "#64748b"
                                    }}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    axisLine={false}
                                    tickLine={false}
                                    width={32}
                                    tick={{
                                        fontSize: 12,
                                        fill: "#64748b"
                                    }}
                                />

                                <Tooltip />

                                <Bar
                                    dataKey="value"
                                    name="Shipments"
                                    radius={[6, 6, 0, 0]}
                                    maxBarSize={65}
                                >

                                    {chartData.map(
                                        (item, index) => (

                                            <Cell
                                                key={item.name}
                                                fill={COLORS[index]}
                                            />

                                        )
                                    )}

                                </Bar>

                            </BarChart>

                        </ResponsiveContainer>

                    </div>

                </div>

            </div>

            {/* Delivery Performance */}

            <div className="delivery-rate-card">

                <div className="card-header">

                    <div>

                        <h3>Delivery Performance</h3>

                        <p style={{
                            color: "#64748b",
                            fontSize: "13px",
                            marginTop: "5px"
                        }}>

                            Percentage of shipments delivered

                        </p>

                    </div>

                    <strong style={{
                        color: "#16a34a",
                        fontSize: "30px",
                        fontWeight: 750
                    }}>

                        {deliveryRate}%

                    </strong>

                </div>

                <div
                    className="progress-bar"
                    role="progressbar"
                    aria-label="Delivery completion"
                    aria-valuenow={deliveryRate}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >

                    <div
                        className="progress-fill"
                        style={{
                            width: `${deliveryRate}%`
                        }}
                    />

                </div>

                <p style={{
                    color: "#64748b",
                    fontSize: "13px"
                }}>

                    {stats.delivered} of {stats.total}
                    {" "}shipments delivered

                </p>

            </div>

            {/* Recent Shipments */}

            <div className="recent-shipments-card">

                <div
                    className="card-header"
                    style={{ flexWrap: "wrap" }}
                >

                    <div>

                        <h3>Recent Shipments</h3>

                        <p style={{
                            color: "#64748b",
                            fontSize: "13px",
                            marginTop: "5px"
                        }}>

                            Latest shipment and delivery records

                        </p>

                    </div>

                    <Link
                        to="/shipments"
                        className="btn btn-secondary"
                    >

                        View All

                        <ArrowRight size={16} />

                    </Link>

                </div>

                <div className="table-responsive">

                    <table className="recent-table">

                        <thead>

                        <tr>

                            <th>ID</th>

                            <th>Tracking Number</th>

                            <th>Customer Name</th>

                            <th>Source</th>

                            <th>Destination</th>

                            <th>Current Location</th>

                            <th>Expected Delivery</th>

                            <th>Actual Delivery</th>

                            <th>Status</th>

                        </tr>

                        </thead>

                        <tbody>

                        {recentShipments.length === 0 ? (

                            <tr>

                                <td
                                    colSpan={9}
                                    className="table-empty"
                                >

                                    <Package size={36} />

                                    {isAdmin
                                        ? "No shipments found."
                                        : "No shipments assigned to your account."}

                                </td>

                            </tr>

                        ) : (

                            recentShipments.map(shipment => (

                                <tr key={shipment.id}>

                                    <td>

                                        <strong>
                                            #{shipment.id}
                                        </strong>

                                    </td>

                                    <td>

                                            <span
                                                title={
                                                    shipment.trackingNumber ||
                                                    ""
                                                }
                                                style={{
                                                    color: "#2563eb",
                                                    fontWeight: 600,
                                                    fontSize: "12px"
                                                }}
                                            >

                                                {shipment.trackingNumber
                                                    ? shipment.trackingNumber
                                                    .slice(0, 16) + "..."
                                                    : "—"}

                                            </span>

                                    </td>

                                    <td>
                                        {shipment.customerName || "—"}
                                    </td>

                                    <td>
                                        {shipment.sourceLocation || "—"}
                                    </td>

                                    <td>
                                        {shipment.destination || "—"}
                                    </td>

                                    <td>
                                        {shipment.currentLocation || "—"}
                                    </td>

                                    <td>

                                        {formatDate(
                                            shipment.expectedDeliveryDate
                                        )}

                                    </td>

                                    <td>

                                        {shipment.actualDeliveryDate
                                            ? formatDate(
                                                shipment.actualDeliveryDate
                                            )
                                            : "Not delivered"}

                                    </td>

                                    <td>

                                            <span
                                                className={`status-badge ${
                                                    STATUS_CLASSES[
                                                        shipment.status
                                                        ] || ""
                                                }`}
                                            >

                                                {STATUS_LABELS[
                                                    shipment.status
                                                    ] || shipment.status}

                                            </span>

                                    </td>

                                </tr>

                            ))

                        )}

                        </tbody>

                    </table>

                </div>

            </div>

        </div>
    );
}

export default Dashboard;