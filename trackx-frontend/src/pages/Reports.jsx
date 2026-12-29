import { useEffect, useState } from "react";

import {
    Package,
    PackageCheck,
    Truck,
    Clock,
    CheckCircle,
    TrendingUp,
    Weight,
    AlertTriangle,
    RefreshCw,
    Download,
    FileText,
    CalendarDays,
    BarChart3,
    Loader2
} from "lucide-react";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell
} from "recharts";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import { getReports } from "../reportApi";

// ==========================================
// STATUS CONFIGURATION
// ==========================================

const STATUS_CONFIG = {
    PENDING: {
        label: "Pending",
        color: "#eab308"
    },
    CONFIRMED: {
        label: "Confirmed",
        color: "#06b6d4"
    },
    PICKED_UP: {
        label: "Picked Up",
        color: "#8b5cf6"
    },
    IN_TRANSIT: {
        label: "In Transit",
        color: "#2563eb"
    },
    OUT_FOR_DELIVERY: {
        label: "Out for Delivery",
        color: "#f97316"
    },
    DELIVERED: {
        label: "Delivered",
        color: "#16a34a"
    },
    CANCELLED: {
        label: "Cancelled",
        color: "#dc2626"
    }
};

// ==========================================
// DATE UTILITIES
// ==========================================

function formatDate(date) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getDefaultStartDate() {

    const today = new Date();

    return formatDate(
        new Date(
            today.getFullYear(),
            today.getMonth() - 5,
            1
        )
    );
}

function getToday() {
    return formatDate(new Date());
}

function formatNumber(value) {

    return Number(value ?? 0)
        .toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });
}

// ==========================================
// STAT CARD
// ==========================================

function ReportStatCard({
                            title,
                            value,
                            icon: Icon,
                            color,
                            description
                        }) {

    return (
        <div className="stat-card">

            <div className="stat-card-header">

                <span className="stat-title">
                    {title}
                </span>

                <div className={`stat-icon ${color}`}>
                    <Icon size={23} />
                </div>

            </div>

            <strong className="stat-value">
                {value}
            </strong>

            <p className="stat-description">
                {description}
            </p>

        </div>
    );
}

// ==========================================
// CSV CELL FORMATTING
// ==========================================

function csvCell(value) {

    let text = String(value ?? "");

    // Prevent spreadsheet formula injection.

    if (/^[\s]*[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

// ==========================================
// REPORTS PAGE
// ==========================================

export default function Reports() {

    const [report, setReport] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [startDate, setStartDate] = useState(
        getDefaultStartDate
    );

    const [endDate, setEndDate] = useState(
        getToday
    );

    const [appliedDates, setAppliedDates] =
        useState(() => ({
            startDate: getDefaultStartDate(),
            endDate: getToday()
        }));

    const [refreshKey, setRefreshKey] =
        useState(0);

    const [lastUpdated, setLastUpdated] =
        useState(null);

    // ======================================
    // LOAD REPORTS
    // ======================================

    useEffect(() => {

        const controller = new AbortController();

        async function loadReports() {

            setLoading(true);
            setError("");
            setReport(null);

            try {

                const data = await getReports(
                    appliedDates.startDate,
                    appliedDates.endDate,
                    controller.signal
                );

                if (!controller.signal.aborted) {

                    setReport(data);
                    setLastUpdated(new Date());
                }

            } catch (err) {

                if (
                    !controller.signal.aborted &&
                    err.name !== "AbortError"
                ) {
                    setError(
                        err.message ||
                        "Unable to load reports."
                    );
                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadReports();

        return () => controller.abort();

    }, [appliedDates, refreshKey]);

    // ======================================
    // APPLY DATE FILTER
    // ======================================

    function handleApplyFilter(event) {

        event.preventDefault();

        if (!startDate || !endDate) {

            setError(
                "Please select both dates."
            );

            return;
        }

        if (startDate > endDate) {

            setError(
                "Start date cannot be after end date."
            );

            return;
        }

        setError("");

        setAppliedDates({
            startDate,
            endDate
        });
    }

    // ======================================
    // RESET FILTER
    // ======================================

    function handleReset() {

        const start = getDefaultStartDate();
        const end = getToday();

        setStartDate(start);
        setEndDate(end);
        setError("");

        setAppliedDates({
            startDate: start,
            endDate: end
        });
    }

    // ======================================
    // REFRESH REPORT
    // ======================================

    function handleRefresh() {

        setRefreshKey(previous => previous + 1);
    }

    // ======================================
    // PREPARE CHART DATA
    // ======================================

    const statusData = Object.entries(
        report?.statusDistribution || {}
    ).map(([status, count]) => ({

        name:
            STATUS_CONFIG[status]?.label ||
            status.replaceAll("_", " "),

        value: Number(count),

        color:
            STATUS_CONFIG[status]?.color ||
            "#64748b"

    }));

    const pieData = statusData.filter(
        item => item.value > 0
    );

    const monthlyData =
        report?.monthlyReports || [];

    const destinationData =
        report?.destinationReports || [];

    // The backend currently returns zero when
    // no valid delivery duration is available.

    const averageDelivery =
        Number(report?.averageDeliveryHours) > 0
            ? `${formatNumber(
                report.averageDeliveryHours
            )} hrs`
            : "N/A";

    const completionRate =
        report?.totalShipments > 0
            ? `${formatNumber(
                report.deliverySuccessRate
            )}%`
            : "N/A";

    const onTimeRate =
        report?.deliveredShipments > 0
            ? `${formatNumber(
                report.onTimeDeliveryRate
            )}%`
            : "N/A";

    // ======================================
    // REPORT SUMMARY
    // ======================================

    function getSummaryRows() {

        if (!report) return [];

        return [
            ["Total Shipments", report.totalShipments],
            ["Pending", report.pendingShipments],
            ["Confirmed", report.confirmedShipments],
            ["Picked Up", report.pickedUpShipments],
            ["In Transit", report.inTransitShipments],
            [
                "Out for Delivery",
                report.outForDeliveryShipments
            ],
            ["Delivered", report.deliveredShipments],
            ["Delayed", report.delayedShipments],
            ["Completion Rate", completionRate],
            ["On-Time Delivery Rate", onTimeRate],
            ["Average Delivery Time", averageDelivery],
            [
                "Total Package Weight",
                `${report.totalPackageWeight} kg`
            ]
        ];
    }

    // ======================================
    // DOWNLOAD CSV
    // ======================================

    function downloadCSV() {

        if (!report) return;

        const rows = [

            ["TrackX Shipment Report"],

            [
                "Report Period",
                appliedDates.startDate,
                appliedDates.endDate
            ],

            [
                "Note",
                "Includes simulated shipment statuses."
            ],

            [],

            ["Metric", "Value"],

            ...getSummaryRows(),

            [],

            ["Shipment Status", "Count"],

            ...statusData.map(item => [
                item.name,
                item.value
            ]),

            [],

            ["Month", "Booked", "Delivered"],

            ...monthlyData.map(item => [
                item.month,
                item.booked,
                item.delivered
            ]),

            [],

            [
                "Destination",
                "Total Shipments",
                "Delivered Shipments"
            ],

            ...destinationData.map(item => [
                item.destination,
                item.totalShipments,
                item.deliveredShipments
            ])
        ];

        const csvContent = rows
            .map(row => row.map(csvCell).join(","))
            .join("\r\n");

        const blob = new Blob(
            ["\uFEFF", csvContent],
            {
                type: "text/csv;charset=utf-8;"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            `TrackX_Report_${appliedDates.startDate}_${appliedDates.endDate}.csv`;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(
            () => URL.revokeObjectURL(url),
            1000
        );
    }

    // ======================================
    // DOWNLOAD PDF
    // ======================================

    function downloadPDF() {

        if (!report) return;

        const doc = new jsPDF();

        const pageWidth =
            doc.internal.pageSize.getWidth();

        // Report header

        doc.setFillColor(15, 23, 42);

        doc.rect(
            0,
            0,
            pageWidth,
            38,
            "F"
        );

        doc.setTextColor(255, 255, 255);

        doc.setFontSize(24);

        doc.text("TrackX", 14, 16);

        doc.setFontSize(12);

        doc.text(
            "Shipment Reports & Analytics",
            14,
            27
        );

        doc.setTextColor(51, 65, 85);

        doc.setFontSize(10);

        doc.text(
            `Report Period: ${appliedDates.startDate} to ${appliedDates.endDate}`,
            14,
            48
        );

        doc.text(
            `Generated: ${new Date().toLocaleString("en-IN")}`,
            14,
            55
        );

        doc.text(
            "Includes simulated shipment statuses.",
            14,
            62
        );

        // Summary table

        autoTable(doc, {

            startY: 69,

            head: [
                ["Metric", "Value"]
            ],

            body: getSummaryRows(),

            theme: "striped",

            headStyles: {
                fillColor: [37, 99, 235]
            },

            styles: {
                fontSize: 10,
                cellPadding: 3
            }
        });

        // Shipment status table

        autoTable(doc, {

            startY:
                doc.lastAutoTable.finalY + 12,

            head: [
                ["Shipment Status", "Count"]
            ],

            body: statusData.map(item => [
                item.name,
                item.value
            ]),

            theme: "grid",

            headStyles: {
                fillColor: [37, 99, 235]
            }
        });

        // Monthly report table

        autoTable(doc, {

            startY:
                doc.lastAutoTable.finalY + 12,

            head: [
                ["Month", "Booked", "Delivered"]
            ],

            body: monthlyData.map(item => [
                item.month,
                item.booked,
                item.delivered
            ]),

            theme: "striped",

            headStyles: {
                fillColor: [37, 99, 235]
            }
        });

        // Destination report table

        autoTable(doc, {

            startY:
                doc.lastAutoTable.finalY + 12,

            head: [
                [
                    "Destination",
                    "Total Shipments",
                    "Delivered"
                ]
            ],

            body: destinationData.map(item => [
                item.destination,
                item.totalShipments,
                item.deliveredShipments
            ]),

            theme: "striped",

            headStyles: {
                fillColor: [37, 99, 235]
            }
        });

        // Page numbers

        const pageCount =
            doc.getNumberOfPages();

        for (
            let page = 1;
            page <= pageCount;
            page++
        ) {

            doc.setPage(page);

            doc.setFontSize(9);

            doc.setTextColor(100, 116, 139);

            const pageHeight =
                doc.internal.pageSize.getHeight();

            doc.text(
                "TrackX | Shipment Analytics",
                14,
                pageHeight - 8
            );

            doc.text(
                `Page ${page} of ${pageCount}`,
                pageWidth - 14,
                pageHeight - 8,
                {
                    align: "right"
                }
            );
        }

        doc.save(
            `TrackX_Report_${appliedDates.startDate}_${appliedDates.endDate}.pdf`
        );
    }

    // ======================================
    // PAGE UI
    // ======================================

    return (

        <div className="dashboard-page reports-page">

            {/* PAGE HEADER */}

            <div className="page-heading">

                <div>

                    <h1>
                        Reports & Analytics
                    </h1>

                    <p>
                        Monitor shipment performance,
                        delivery statistics and
                        operational insights.
                    </p>

                </div>

                <div
                    style={{
                        display: "flex",
                        gap: "10px",
                        flexWrap: "wrap"
                    }}
                >

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleRefresh}
                        disabled={loading}
                    >

                        <RefreshCw
                            size={17}
                            className={
                                loading ? "spinning" : ""
                            }
                        />

                        Refresh

                    </button>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={downloadCSV}
                        disabled={!report || loading}
                    >

                        <Download size={17} />

                        Export CSV

                    </button>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={downloadPDF}
                        disabled={!report || loading}
                    >

                        <FileText size={17} />

                        Export PDF

                    </button>

                </div>

            </div>

            {/* DATE FILTER */}

            <div className="dashboard-card">

                <div className="card-header">

                    <h3
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px"
                        }}
                    >

                        <CalendarDays
                            size={21}
                            color="#2563eb"
                        />

                        Report Filters

                    </h3>

                </div>

                <form onSubmit={handleApplyFilter}>

                    <div className="form-grid">

                        <div className="form-group">

                            <label htmlFor="report-start">
                                Start Date
                            </label>

                            <input
                                id="report-start"
                                type="date"
                                value={startDate}
                                onChange={event =>
                                    setStartDate(
                                        event.target.value
                                    )
                                }
                                required
                            />

                        </div>

                        <div className="form-group">

                            <label htmlFor="report-end">
                                End Date
                            </label>

                            <input
                                id="report-end"
                                type="date"
                                value={endDate}
                                onChange={event =>
                                    setEndDate(
                                        event.target.value
                                    )
                                }
                                required
                            />

                        </div>

                    </div>

                    <div className="form-actions">

                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={handleReset}
                        >
                            Reset
                        </button>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >

                            <BarChart3 size={17} />

                            Generate Report

                        </button>

                    </div>

                </form>

            </div>

            {/* ERROR MESSAGE */}

            {error && (

                <div
                    className="alert alert-error"
                    role="alert"
                >

                    <AlertTriangle size={20} />

                    <span>{error}</span>

                </div>

            )}

            {/* LOADING STATE */}

            {loading && (

                <div
                    className="dashboard-card loading-state"
                    role="status"
                >

                    <Loader2
                        size={35}
                        className="spinning"
                        color="#2563eb"
                    />

                    <p style={{ marginTop: "12px" }}>
                        Generating shipment reports...
                    </p>

                </div>

            )}

            {/* REPORT CONTENT */}

            {!loading && report && (

                <>

                    {/* REPORT INFORMATION */}

                    <div className="alert alert-info">

                        <CalendarDays size={19} />

                        <div>

                            <strong>
                                Report Period:
                            </strong>

                            {" "}
                            {appliedDates.startDate}
                            {" to "}
                            {appliedDates.endDate}

                            <p>

                                Last refreshed:{" "}

                                {lastUpdated?.toLocaleString(
                                    "en-IN"
                                )}

                            </p>

                        </div>

                    </div>

                    {/* ANALYTICS CARDS */}

                    <div className="stats-grid">

                        <ReportStatCard
                            title="Total Shipments"
                            value={formatNumber(
                                report.totalShipments
                            )}
                            icon={Package}
                            color="blue"
                            description="All shipments in selected period"
                        />

                        <ReportStatCard
                            title="Delivered"
                            value={formatNumber(
                                report.deliveredShipments
                            )}
                            icon={PackageCheck}
                            color="green"
                            description="Marked as delivered"
                        />

                        <ReportStatCard
                            title="In Transit"
                            value={formatNumber(
                                report.inTransitShipments
                            )}
                            icon={Truck}
                            color="blue"
                            description="Shipments currently in transit"
                        />

                        <ReportStatCard
                            title="Delayed Shipments"
                            value={formatNumber(
                                report.delayedShipments
                            )}
                            icon={AlertTriangle}
                            color="orange"
                            description="Past expected delivery date"
                        />

                        <ReportStatCard
                            title="Completion Rate"
                            value={completionRate}
                            icon={TrendingUp}
                            color="green"
                            description="Delivered out of total shipments"
                        />

                        <ReportStatCard
                            title="On-Time Delivery"
                            value={onTimeRate}
                            icon={CheckCircle}
                            color="green"
                            description="Based on recorded delivery dates"
                        />

                        <ReportStatCard
                            title="Average Delivery Time"
                            value={averageDelivery}
                            icon={Clock}
                            color="purple"
                            description="Booking to delivery duration"
                        />

                        <ReportStatCard
                            title="Total Package Weight"
                            value={`${formatNumber(
                                report.totalPackageWeight
                            )} kg`}
                            icon={Weight}
                            color="orange"
                            description="Combined shipment weight"
                        />

                    </div>

                    {/* CHARTS */}

                    <div className="charts-grid">

                        {/* MONTHLY BAR CHART */}

                        <div className="chart-card">

                            <h3>
                                Monthly Shipment Performance
                            </h3>

                            <p
                                style={{
                                    color: "#64748b",
                                    fontSize: "12px",
                                    marginBottom: "15px"
                                }}
                            >
                                Booked and delivered shipments,
                                grouped by shipment month.
                            </p>

                            <div className="chart-container">

                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >

                                    <BarChart
                                        data={monthlyData}
                                        margin={{
                                            top: 10,
                                            right: 10,
                                            left: -15,
                                            bottom: 5
                                        }}
                                    >

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="#e2e8f0"
                                        />

                                        <XAxis
                                            dataKey="month"
                                            tick={{
                                                fontSize: 11
                                            }}
                                        />

                                        <YAxis
                                            allowDecimals={false}
                                            tick={{
                                                fontSize: 12
                                            }}
                                        />

                                        <Tooltip />

                                        <Legend />

                                        <Bar
                                            dataKey="booked"
                                            name="Booked"
                                            fill="#2563eb"
                                            radius={[5, 5, 0, 0]}
                                        />

                                        <Bar
                                            dataKey="delivered"
                                            name="Delivered"
                                            fill="#16a34a"
                                            radius={[5, 5, 0, 0]}
                                        />

                                    </BarChart>

                                </ResponsiveContainer>

                            </div>

                        </div>

                        {/* STATUS PIE CHART */}

                        <div className="chart-card">

                            <h3>
                                Shipment Status Distribution
                            </h3>

                            {pieData.length > 0 ? (

                                <div className="chart-container">

                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                    >

                                        <PieChart>

                                            <Pie
                                                data={pieData}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="45%"
                                                innerRadius={55}
                                                outerRadius={90}
                                                paddingAngle={3}
                                            >

                                                {pieData.map(
                                                    (item, index) => (

                                                        <Cell
                                                            key={index}
                                                            fill={item.color}
                                                        />

                                                    )
                                                )}

                                            </Pie>

                                            <Tooltip />

                                            <Legend />

                                        </PieChart>

                                    </ResponsiveContainer>

                                </div>

                            ) : (

                                <div className="empty-state">

                                    <Package
                                        size={35}
                                        color="#94a3b8"
                                    />

                                    <p>
                                        No shipments available
                                        for this period.
                                    </p>

                                </div>

                            )}

                        </div>

                    </div>

                    {/* STATUS BREAKDOWN */}

                    <div className="dashboard-card">

                        <h3>
                            Shipment Status Breakdown
                        </h3>

                        <div className="table-responsive">

                            <table>

                                <thead>

                                <tr>

                                    <th>Status</th>

                                    <th>Shipments</th>

                                    <th>Percentage</th>

                                    <th>Distribution</th>

                                </tr>

                                </thead>

                                <tbody>

                                {statusData.map(item => {

                                    const percentage =
                                        report.totalShipments > 0
                                            ? (
                                            item.value /
                                            report.totalShipments
                                        ) * 100
                                            : 0;

                                    return (

                                        <tr key={item.name}>

                                            <td>

                                                    <span
                                                        style={{
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "8px",
                                                            fontWeight: 600
                                                        }}
                                                    >

                                                        <span
                                                            style={{
                                                                width: "10px",
                                                                height: "10px",
                                                                borderRadius: "50%",
                                                                background: item.color
                                                            }}
                                                        />

                                                        {item.name}

                                                    </span>

                                            </td>

                                            <td>
                                                {item.value}
                                            </td>

                                            <td>
                                                {percentage.toFixed(2)}%
                                            </td>

                                            <td
                                                style={{
                                                    minWidth: "130px"
                                                }}
                                            >

                                                <div className="progress-bar">

                                                    <div
                                                        className="progress-fill"
                                                        style={{
                                                            width: `${percentage}%`,
                                                            background: item.color
                                                        }}
                                                    />

                                                </div>

                                            </td>

                                        </tr>

                                    );
                                })}

                                </tbody>

                            </table>

                        </div>

                    </div>

                    {/* DESTINATION ANALYTICS */}

                    <div className="dashboard-card">

                        <h3>
                            Destination-wise Performance
                        </h3>

                        <div className="table-responsive">

                            <table>

                                <thead>

                                <tr>

                                    <th>Sr. No.</th>

                                    <th>Destination</th>

                                    <th>Total Shipments</th>

                                    <th>Delivered</th>

                                    <th>Not Delivered</th>

                                    <th>Completion Rate</th>

                                </tr>

                                </thead>

                                <tbody>

                                {destinationData.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan={6}
                                            className="table-empty"
                                        >
                                            No destination data found.
                                        </td>

                                    </tr>

                                ) : (

                                    destinationData.map(
                                        (item, index) => {

                                            const rate =
                                                item.totalShipments > 0
                                                    ? (
                                                    item.deliveredShipments /
                                                    item.totalShipments
                                                ) * 100
                                                    : 0;

                                            return (

                                                <tr
                                                    key={item.destination}
                                                >

                                                    <td>
                                                        {index + 1}
                                                    </td>

                                                    <td
                                                        style={{
                                                            fontWeight: 600
                                                        }}
                                                    >
                                                        {item.destination}
                                                    </td>

                                                    <td>
                                                        {item.totalShipments}
                                                    </td>

                                                    <td
                                                        style={{
                                                            color: "#16a34a",
                                                            fontWeight: 600
                                                        }}
                                                    >
                                                        {item.deliveredShipments}
                                                    </td>

                                                    <td>
                                                        {
                                                            item.totalShipments -
                                                            item.deliveredShipments
                                                        }
                                                    </td>

                                                    <td>
                                                        {rate.toFixed(2)}%
                                                    </td>

                                                </tr>

                                            );
                                        }
                                    )

                                )}

                                </tbody>

                            </table>

                        </div>

                    </div>

                    {/* MONTHLY REPORT TABLE */}

                    <div className="dashboard-card">

                        <h3>
                            Monthly Shipment Summary
                        </h3>

                        <div className="table-responsive">

                            <table>

                                <thead>

                                <tr>

                                    <th>Month</th>

                                    <th>Booked</th>

                                    <th>Delivered</th>

                                    <th>Not Delivered</th>

                                    <th>Completion Rate</th>

                                </tr>

                                </thead>

                                <tbody>

                                {monthlyData.map(item => (

                                    <tr key={item.month}>

                                        <td
                                            style={{
                                                fontWeight: 600
                                            }}
                                        >
                                            {item.month}
                                        </td>

                                        <td>
                                            {item.booked}
                                        </td>

                                        <td>
                                            {item.delivered}
                                        </td>

                                        <td>
                                            {
                                                item.booked -
                                                item.delivered
                                            }
                                        </td>

                                        <td>

                                            {item.booked > 0
                                                ? (
                                                (
                                                    item.delivered /
                                                    item.booked
                                                ) * 100
                                            ).toFixed(2) + "%"
                                                : "N/A"
                                            }

                                        </td>

                                    </tr>

                                ))}

                                </tbody>

                            </table>

                        </div>

                    </div>

                    {/* REPORT FOOTER */}

                    <div
                        style={{
                            textAlign: "center",
                            padding: "15px",
                            color: "#64748b",
                            fontSize: "12px"
                        }}
                    >

                        <p>
                            Reports generated using TrackX
                            shipment database.
                        </p>

                        <p>
                            Statistics may include simulated
                            shipment statuses and are not
                            independently verified deliveries.
                        </p>

                    </div>

                </>

            )}

        </div>

    );
}