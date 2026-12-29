import {
    useState,
    useEffect,
    useCallback,
    useRef
} from "react";

import {
    Search,
    Truck,
    Package,
    PackageCheck,
    MapPin,
    Clock,
    Calendar,
    CheckCircle,
    RefreshCw,
    Copy,
    Check,
    Navigation,
    History,
    AlertCircle,
    ClipboardList,
    User,
    Phone,
    Weight,
    ArrowRight,
    Wifi,
    WifiOff
} from "lucide-react";

import {
    trackShipment,
    getTrackingHistory
} from "../api";

import {
    connectShipmentWebSocket
} from "../websocket";

import LiveMap from "../components/LiveMap";

// ==========================================
// SHIPMENT STAGES
// ==========================================

const STAGES = [

    {
        status: "PENDING",
        label: "Booked",
        description: "Shipment booking received",
        dateField: "bookedAt",
        icon: ClipboardList
    },

    {
        status: "PICKED_UP",
        label: "Picked Up",
        description: "Package collected from pickup location",
        dateField: "pickedUpAt",
        icon: Package
    },

    {
        status: "IN_TRANSIT",
        label: "In Transit",
        description: "Shipment is moving towards destination",
        dateField: "inTransitAt",
        icon: Truck
    },

    {
        status: "OUT_FOR_DELIVERY",
        label: "Out for Delivery",
        description: "Shipment is on its final delivery journey",
        dateField: "outForDeliveryAt",
        icon: Navigation
    },

    {
        status: "DELIVERED",
        label: "Delivered",
        description: "Shipment successfully delivered",
        dateField: "deliveredAt",
        icon: PackageCheck
    }
];

// ==========================================
// STATUS LABELS
// ==========================================

const STATUS_LABELS = {

    PENDING: "Pending",

    PICKED_UP: "Picked Up",

    IN_TRANSIT: "In Transit",

    OUT_FOR_DELIVERY: "Out for Delivery",

    DELIVERED: "Delivered"
};

// ==========================================
// HISTORY EVENT LABELS
// ==========================================

const EVENT_LABELS = {

    BOOKED: "Shipment Booked",

    STATUS_UPDATED: "Status Updated",

    LOCATION_UPDATED: "Location Updated",

    GPS_UPDATED: "GPS Location Updated",

    EXPECTED_DELIVERY_UPDATED:
        "Expected Delivery Date Updated",

    ACTUAL_DELIVERY_UPDATED:
        "Actual Delivery Date Updated",

    DETAILS_UPDATED: "Shipment Details Updated"
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function normalizeStatus(status) {

    return String(status || "PENDING")
        .trim()
        .toUpperCase()
        .replaceAll(" ", "_")
        .replaceAll("-", "_");
}

function formatStatus(status) {

    return STATUS_LABELS[
        normalizeStatus(status)
        ] || status || "Pending";
}

function getStatusClass(status) {

    return normalizeStatus(status)
        .toLowerCase()
        .replaceAll("_", "-");
}

function formatDate(value) {

    if (!value) {

        return "Not available";
    }

    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)

        ? new Date(`${value}T00:00:00`)

        : new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "Not available";
    }

    return date.toLocaleDateString("en-IN", {

        day: "2-digit",

        month: "short",

        year: "numeric"
    });
}

function formatDateTime(value) {

    if (!value) {

        return "Not recorded";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "Not recorded";
    }

    return date.toLocaleString("en-IN", {

        day: "2-digit",

        month: "short",

        year: "numeric",

        hour: "2-digit",

        minute: "2-digit",

        second: "2-digit",

        hour12: true
    });
}

function getEventIcon(eventType) {

    switch (eventType) {

        case "BOOKED":

            return ClipboardList;

        case "STATUS_UPDATED":

            return Truck;

        case "LOCATION_UPDATED":

            return MapPin;

        case "GPS_UPDATED":

            return Navigation;

        case "EXPECTED_DELIVERY_UPDATED":

        case "ACTUAL_DELIVERY_UPDATED":

            return Calendar;

        default:

            return History;
    }
}

// ==========================================
// REUSABLE DETAIL COMPONENT
// ==========================================

function DetailItem({
                        icon: Icon,
                        label,
                        value
                    }) {

    return (

        <div className="tracking-detail-item">

            <div className="tracking-detail-icon">

                <Icon size={20} />

            </div>

            <div>

                <span>{label}</span>

                <strong>

                    {value ?? "Not available"}

                </strong>

            </div>

        </div>
    );
}

// ==========================================
// MAIN TRACKING COMPONENT
// ==========================================

export default function Tracking() {

    // ======================================
    // SEARCH STATE
    // ======================================

    const [trackingNumber, setTrackingNumber] =
        useState("");

    const [activeTrackingNumber, setActiveTrackingNumber] =
        useState("");

    // ======================================
    // SHIPMENT STATE
    // ======================================

    const [shipment, setShipment] =
        useState(null);

    const [history, setHistory] =
        useState([]);

    // ======================================
    // UI STATE
    // ======================================

    const [loading, setLoading] =
        useState(false);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState("");

    const [copied, setCopied] =
        useState(false);

    const [connected, setConnected] =
        useState(false);

    const [lastRefreshed, setLastRefreshed] =
        useState(null);

    // ======================================
    // REQUEST MANAGEMENT
    // ======================================

    const requestRef = useRef(null);

    const activeTrackingRef = useRef("");

    const refreshTimerRef = useRef(null);

    const copyTimerRef = useRef(null);

    // ======================================
    // FETCH SHIPMENT AND HISTORY
    // ======================================

    const fetchTrackingData = useCallback(

        async (number, silent = false) => {

            const normalizedNumber =
                String(number || "")
                    .trim()
                    .toUpperCase();

            if (!normalizedNumber) {

                setError(
                    "Please enter a tracking number."
                );

                return;
            }

            // Cancel previous request

            requestRef.current?.abort();

            const controller =
                new AbortController();

            requestRef.current = controller;

            setError("");

            setLoading(!silent);

            setRefreshing(silent);

            try {

                const [
                    shipmentData,
                    historyData
                ] = await Promise.all([

                    trackShipment(

                        normalizedNumber,

                        controller.signal
                    ),

                    getTrackingHistory(

                        normalizedNumber,

                        controller.signal
                    )
                ]);

                if (controller.signal.aborted) {

                    return;
                }

                setShipment(shipmentData);

                setHistory(

                    Array.isArray(historyData)

                        ? historyData

                        : []
                );

                setActiveTrackingNumber(
                    normalizedNumber
                );

                activeTrackingRef.current =
                    normalizedNumber;

                setLastRefreshed(new Date());

            } catch (err) {

                if (controller.signal.aborted) {

                    return;
                }

                setError(

                    err.message ||

                    "Unable to retrieve shipment information."
                );

                // Remove stale information when
                // the shipment cannot be accessed.

                setShipment(null);

                setHistory([]);

                setLastRefreshed(null);

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                    setRefreshing(false);
                }
            }
        },

        []
    );

    // ======================================
    // HANDLE TRACKING SEARCH
    // ======================================

    function handleTrack(event) {

        event.preventDefault();

        const number =
            trackingNumber.trim().toUpperCase();

        if (!number) {

            setError(
                "Please enter a tracking number."
            );

            return;
        }

        clearTimeout(refreshTimerRef.current);

        activeTrackingRef.current = number;

        setActiveTrackingNumber(number);

        setTrackingNumber(number);

        setShipment(null);

        setHistory([]);

        fetchTrackingData(number);
    }

    // ======================================
    // MANUAL REFRESH
    // ======================================

    function handleRefresh() {

        if (!activeTrackingNumber) {

            return;
        }

        fetchTrackingData(

            activeTrackingNumber,

            true
        );
    }

    // ======================================
    // WEBSOCKET AUTOMATIC UPDATES
    // ======================================

    useEffect(() => {

        const disconnect =
            connectShipmentWebSocket(

                // Receive shipment update

                update => {

                    const currentTrackingNumber =
                        activeTrackingRef.current;

                    if (!currentTrackingNumber) {

                        return;
                    }

                    const updatedTrackingNumber =
                        String(
                            update.trackingNumber || ""
                        )
                            .trim()
                            .toUpperCase();

                    // Ignore unrelated shipments

                    if (
                        updatedTrackingNumber !==
                        currentTrackingNumber
                    ) {

                        return;
                    }

                    // Handle deleted shipments

                    if (
                        update.eventType === "DELETED"
                    ) {

                        requestRef.current?.abort();

                        clearTimeout(
                            refreshTimerRef.current
                        );

                        setShipment(null);

                        setHistory([]);

                        setLoading(false);

                        setRefreshing(false);

                        setLastRefreshed(null);

                        setActiveTrackingNumber("");

                        activeTrackingRef.current = "";

                        setError(
                            "This shipment has been deleted."
                        );

                        return;
                    }

                    // Consolidate multiple notifications
                    // into one refresh request.

                    clearTimeout(
                        refreshTimerRef.current
                    );

                    refreshTimerRef.current =
                        setTimeout(() => {

                            fetchTrackingData(

                                currentTrackingNumber,

                                true
                            );

                        }, 300);
                },

                // Connection status

                connectionStatus => {

                    setConnected(connectionStatus);

                    // Refresh after reconnection
                    // to recover missed updates.

                    if (
                        connectionStatus &&
                        activeTrackingRef.current
                    ) {

                        fetchTrackingData(

                            activeTrackingRef.current,

                            true
                        );
                    }
                }
            );

        return () => {

            disconnect();

            requestRef.current?.abort();

            clearTimeout(
                refreshTimerRef.current
            );

            clearTimeout(
                copyTimerRef.current
            );
        };

    }, [fetchTrackingData]);

    // ======================================
    // COPY TRACKING NUMBER
    // ======================================

    async function handleCopy() {

        if (!shipment?.trackingNumber) {

            return;
        }

        try {

            await navigator.clipboard.writeText(
                shipment.trackingNumber
            );

            setCopied(true);

            clearTimeout(copyTimerRef.current);

            copyTimerRef.current =
                setTimeout(() => {

                    setCopied(false);

                }, 2000);

        } catch {

            setError(
                "Unable to copy the tracking number."
            );
        }
    }

    // ======================================
    // CALCULATE SHIPMENT PROGRESS
    // ======================================

    const currentStatus =
        normalizeStatus(shipment?.status);

    const currentStageIndex =
        STAGES.findIndex(
            stage => stage.status === currentStatus
        );

    const progress =

        currentStageIndex >= 0

            ? Math.round(

                (
                    currentStageIndex /
                    (STAGES.length - 1)
                ) * 100

            )

            : 0;

    const isDelivered =
        currentStatus === "DELIVERED";

    // ======================================
    // PAGE UI
    // ======================================

    return (

        <div className="tracking-page">

            {/* PAGE HEADER */}

            <div className="page-header">

                <div>

                    <h1>Track Shipment</h1>

                    <p>

                        Track your shipment location,
                        delivery status and movement
                        history in real time.

                    </p>

                </div>

                <div
                    className={
                        `live-connection-badge ${
                            connected
                                ? "connected"
                                : "disconnected"
                        }`
                    }
                >

                    {connected

                        ? <Wifi size={16} />

                        : <WifiOff size={16} />}

                    {connected

                        ? "Live Connected"

                        : "Offline"}

                </div>

            </div>

            {/* TRACKING SEARCH CARD */}

            <section className="tracking-search-card">

                <div className="tracking-search-heading">

                    <div className="tracking-search-icon">

                        <Truck size={30} />

                    </div>

                    <div>

                        <h2>Find Your Shipment</h2>

                        <p>

                            Enter your unique tracking
                            number to view shipment details.

                        </p>

                    </div>

                </div>

                <form

                    className="tracking-search-form"

                    onSubmit={handleTrack}
                >

                    <div className="tracking-input-wrapper">

                        <Search size={21} />

                        <input

                            type="text"

                            value={trackingNumber}

                            onChange={event =>

                                setTrackingNumber(
                                    event.target.value
                                )
                            }

                            placeholder="Enter tracking number"

                            aria-label="Tracking number"

                            autoComplete="off"

                            required
                        />

                    </div>

                    <button

                        type="submit"

                        className="btn btn-primary"

                        disabled={loading}
                    >

                        <Search size={18} />

                        {loading

                            ? "Tracking..."

                            : "Track Shipment"}

                    </button>

                </form>

            </section>

            {/* ERROR MESSAGE */}

            {error && (

                <div

                    className="alert alert-error"

                    role="alert"
                >

                    <AlertCircle size={20} />

                    <span>{error}</span>

                </div>

            )}

            {/* LOADING STATE */}

            {loading && (

                <div className="tracking-loading">

                    <RefreshCw

                        size={30}

                        className="spinning"
                    />

                    <h3>Finding your shipment...</h3>

                    <p>

                        Retrieving shipment information
                        and tracking history.

                    </p>

                </div>

            )}

            {/* EMPTY STATE */}

            {!shipment && !loading && !error && (

                <div className="tracking-empty-state">

                    <div className="tracking-empty-icon">

                        <Package size={55} />

                    </div>

                    <h2>Track Your Package</h2>

                    <p>

                        Enter your tracking number above
                        to view the current shipment
                        status and delivery information.

                    </p>

                </div>

            )}

            {/* SHIPMENT TRACKING RESULTS */}

            {shipment && !loading && (

                <>

                    {/* ==========================
                        SHIPMENT SUMMARY
                    ========================== */}

                    <section className="tracking-summary-card">

                        <div className="tracking-summary-header">

                            <div>

                                <span className="tracking-label">

                                    TRACKING NUMBER

                                </span>

                                <div className="tracking-number-row">

                                    <h2>

                                        {shipment.trackingNumber}

                                    </h2>

                                    <button

                                        type="button"

                                        className="icon-button copy-button"

                                        onClick={handleCopy}

                                        title={
                                            copied
                                                ? "Copied"
                                                : "Copy tracking number"
                                        }

                                        aria-label="Copy tracking number"
                                    >

                                        {copied

                                            ? <Check size={19} />

                                            : <Copy size={19} />}

                                    </button>

                                </div>

                            </div>

                            <div className="tracking-summary-actions">

                                <span

                                    className={
                                        `status-badge ${
                                            getStatusClass(
                                                shipment.status
                                            )
                                        }`
                                    }
                                >

                                    {formatStatus(
                                        shipment.status
                                    )}

                                </span>

                                <button

                                    type="button"

                                    className="btn btn-secondary"

                                    onClick={handleRefresh}

                                    disabled={refreshing}
                                >

                                    <RefreshCw

                                        size={17}

                                        className={
                                            refreshing
                                                ? "spinning"
                                                : ""
                                        }
                                    />

                                    {refreshing

                                        ? "Updating..."

                                        : "Refresh"}

                                </button>

                            </div>

                        </div>

                        {/* SOURCE TO DESTINATION */}

                        <div className="tracking-route">

                            <div className="tracking-route-location">

                                <MapPin size={24} />

                                <div>

                                    <span>Pickup Location</span>

                                    <strong>

                                        {shipment.sourceLocation
                                            || "Not available"}

                                    </strong>

                                </div>

                            </div>

                            <div className="tracking-route-arrow">

                                <ArrowRight size={25} />

                            </div>

                            <div className="tracking-route-location">

                                <MapPin size={24} />

                                <div>

                                    <span>Destination</span>

                                    <strong>

                                        {shipment.destination
                                            || "Not available"}

                                    </strong>

                                </div>

                            </div>

                        </div>

                        {/* CURRENT LOCATION */}

                        <div className="tracking-current-location">

                            <Truck size={24} />

                            <div>

                                <span>Current Location</span>

                                <strong>

                                    {shipment.currentLocation
                                        || "Not available"}

                                </strong>

                            </div>

                        </div>

                        {/* DELIVERY INFORMATION */}

                        <div className="tracking-date-grid">

                            <DetailItem

                                icon={Calendar}

                                label="Shipment Date"

                                value={formatDate(
                                    shipment.shipmentDate
                                )}
                            />

                            <DetailItem

                                icon={Calendar}

                                label="Expected Delivery"

                                value={formatDate(
                                    shipment.expectedDeliveryDate
                                )}
                            />

                            <DetailItem

                                icon={PackageCheck}

                                label="Actual Delivery"

                                value={

                                    shipment.actualDeliveryDate

                                        ? formatDate(
                                            shipment.actualDeliveryDate
                                        )

                                        : "Not delivered yet"
                                }
                            />

                            <DetailItem

                                icon={Clock}

                                label="Last Shipment Update"

                                value={formatDateTime(
                                    shipment.lastUpdated
                                )}
                            />

                        </div>

                    </section>

                    {/* ==========================
                        SHIPMENT PROGRESS
                    ========================== */}

                    <section className="tracking-progress-card">

                        <div className="section-header">

                            <div>

                                <h2>Shipment Progress</h2>

                                <p>

                                    Follow your shipment
                                    through every delivery stage.

                                </p>

                            </div>

                            <div className="tracking-progress-percentage">

                                {progress}%

                            </div>

                        </div>

                        {/* PROGRESS BAR */}

                        <div

                            className="tracking-progress-bar"

                            role="progressbar"

                            aria-label="Shipment progress"

                            aria-valuenow={progress}

                            aria-valuemin={0}

                            aria-valuemax={100}
                        >

                            <div

                                className="tracking-progress-fill"

                                style={{
                                    width: `${progress}%`
                                }}
                            />

                        </div>

                        {/* SHIPMENT STAGES */}

                        <div className="tracking-stages">

                            {STAGES.map((stage, index) => {

                                const StageIcon = stage.icon;

                                const completed =

                                    index < currentStageIndex

                                    || isDelivered;

                                const active =

                                    index === currentStageIndex

                                    && !isDelivered;

                                const stageClass = completed

                                    ? "completed"

                                    : active

                                        ? "active"

                                        : "pending";

                                return (

                                    <div

                                        key={stage.status}

                                        className={
                                            `tracking-stage ${stageClass}`
                                        }
                                    >

                                        <div className="tracking-stage-icon">

                                            {completed

                                                ? <CheckCircle size={26} />

                                                : <StageIcon size={26} />}

                                        </div>

                                        <div className="tracking-stage-content">

                                            <h3>{stage.label}</h3>

                                            <p>

                                                {stage.description}

                                            </p>

                                            <span className="tracking-stage-date">

                                                {shipment[stage.dateField]

                                                    ? formatDateTime(
                                                        shipment[stage.dateField]
                                                    )

                                                    : completed || active

                                                        ? "Timestamp not recorded"

                                                        : "Awaiting update"}

                                            </span>

                                        </div>

                                        {active && (

                                            <span className="current-stage-badge">

                                                Current Stage

                                            </span>

                                        )}

                                    </div>
                                );
                            })}

                        </div>

                        {/* DELIVERY SUCCESS MESSAGE */}

                        {isDelivered && (

                            <div className="tracking-delivered-message">

                                <CheckCircle size={25} />

                                <div>

                                    <strong>

                                        Shipment Successfully Delivered

                                    </strong>

                                    <p>

                                        Delivered on {

                                        formatDate(
                                            shipment.actualDeliveryDate
                                        )
                                    }

                                    </p>

                                </div>

                            </div>

                        )}

                    </section>

                    {/* ==========================
                        LIVE SHIPMENT MAP
                    ========================== */}

                    <LiveMap

                        shipment={shipment}

                        history={history}

                        connected={connected}
                    />

                    {/* ==========================
                        SHIPMENT INFORMATION
                    ========================== */}

                    <section className="tracking-details-card">

                        <div className="section-header">

                            <div>

                                <h2>Shipment Information</h2>

                                <p>

                                    Customer, receiver and
                                    package details.

                                </p>

                            </div>

                        </div>

                        <div className="tracking-details-grid">

                            <DetailItem

                                icon={User}

                                label="Customer Name"

                                value={shipment.customerName}
                            />

                            <DetailItem

                                icon={User}

                                label="Customer Email"

                                value={shipment.customerEmail}
                            />

                            <DetailItem

                                icon={Phone}

                                label="Customer Phone"

                                value={shipment.customerPhone}
                            />

                            <DetailItem

                                icon={User}

                                label="Receiver Name"

                                value={shipment.receiverName}
                            />

                            <DetailItem

                                icon={Phone}

                                label="Receiver Phone"

                                value={shipment.receiverPhone}
                            />

                            <DetailItem

                                icon={Truck}

                                label="Courier Partner"

                                value={
                                    shipment.courierPartner
                                    || "Not assigned"
                                }
                            />

                            <DetailItem

                                icon={Package}

                                label="Package Type"

                                value={shipment.packageType}
                            />

                            <DetailItem

                                icon={Weight}

                                label="Package Weight"

                                value={

                                    shipment.packageWeight != null

                                        ? `${shipment.packageWeight} kg`

                                        : "Not available"
                                }
                            />

                            <DetailItem

                                icon={MapPin}

                                label="Pickup Address"

                                value={shipment.pickupAddress}
                            />

                            <DetailItem

                                icon={MapPin}

                                label="Delivery Address"

                                value={shipment.deliveryAddress}
                            />

                        </div>

                        {shipment.packageDescription && (

                            <div className="tracking-description">

                                <h3>Package Description</h3>

                                <p>

                                    {shipment.packageDescription}

                                </p>

                            </div>

                        )}

                        {shipment.trackingRemarks && (

                            <div className="tracking-remarks">

                                <h3>Tracking Remarks</h3>

                                <p>

                                    {shipment.trackingRemarks}

                                </p>

                            </div>

                        )}

                    </section>

                    {/* ==========================
                        TRACKING HISTORY
                    ========================== */}

                    <section className="tracking-history-card">

                        <div className="section-header">

                            <div>

                                <h2>

                                    <History size={22} />

                                    Tracking History

                                </h2>

                                <p>

                                    Complete shipment activity
                                    and movement records.

                                </p>

                            </div>

                            <span className="history-count">

                                {history.length} updates

                            </span>

                        </div>

                        {history.length === 0 ? (

                            <div className="tracking-history-empty">

                                <History size={35} />

                                <p>

                                    No tracking history
                                    recorded yet.

                                </p>

                            </div>

                        ) : (

                            <div className="history-timeline">

                                {history.map((item, index) => {

                                    const EventIcon =
                                        getEventIcon(
                                            item.eventType
                                        );

                                    return (

                                        <div

                                            className={
                                                `history-item ${
                                                    index === 0
                                                        ? "latest"
                                                        : ""
                                                }`
                                            }

                                            key={item.id ?? index}
                                        >

                                            <div className="history-icon">

                                                <EventIcon size={19} />

                                            </div>

                                            <div className="history-content">

                                                <div className="history-item-header">

                                                    <strong>

                                                        {EVENT_LABELS[
                                                                item.eventType
                                                                ]

                                                            || item.eventType
                                                                ?.replaceAll(
                                                                    "_",
                                                                    " "
                                                                )

                                                            || "Shipment Update"}

                                                    </strong>

                                                    {index === 0 && (

                                                        <span className="latest-update-badge">

                                                            Latest

                                                        </span>

                                                    )}

                                                </div>

                                                <span className="history-date">

                                                    <Clock size={14} />

                                                    {formatDateTime(
                                                        item.updatedAt
                                                    )}

                                                </span>

                                                <p>

                                                    {item.description
                                                        || "Shipment information updated."}

                                                </p>

                                                <div className="history-item-details">

                                                    {item.newStatus && (

                                                        <span

                                                            className={
                                                                `status-badge ${
                                                                    getStatusClass(
                                                                        item.newStatus
                                                                    )
                                                                }`
                                                            }
                                                        >

                                                            {formatStatus(
                                                                item.newStatus
                                                            )}

                                                        </span>

                                                    )}

                                                    {item.currentLocation && (

                                                        <span className="history-location">

                                                            <MapPin size={15} />

                                                            {item.currentLocation}

                                                        </span>

                                                    )}

                                                </div>

                                                {item.latitude != null
                                                    && item.longitude != null
                                                    && (

                                                        <div className="history-coordinates">

                                                            <Navigation size={14} />

                                                            Latitude: {

                                                            Number(
                                                                item.latitude
                                                            ).toFixed(6)

                                                        }

                                                            {" | "}

                                                            Longitude: {

                                                            Number(
                                                                item.longitude
                                                            ).toFixed(6)

                                                        }

                                                        </div>

                                                    )}

                                            </div>

                                        </div>
                                    );
                                })}

                            </div>

                        )}

                    </section>

                    {/* ==========================
                        LIVE CONNECTION FOOTER
                    ========================== */}

                    <div className="tracking-live-footer">

                        <div>

                            {connected

                                ? <Wifi size={18} />

                                : <WifiOff size={18} />}

                            <span>

                                {connected

                                    ? "Automatic shipment updates are enabled."

                                    : "Live connection unavailable. Use Refresh to get the latest information."}

                            </span>

                        </div>

                        {lastRefreshed && (

                            <span>

                                Last refreshed: {

                                formatDateTime(lastRefreshed)

                            }

                            </span>

                        )}

                    </div>

                </>

            )}

        </div>
    );
}