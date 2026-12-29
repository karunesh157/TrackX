import { useEffect, useState, useCallback } from "react";

import {
    Plus, Search, RefreshCw, Pencil, Trash2,
    Truck, MapPin, History, Calendar, Navigation,
    X, Save, ChevronLeft, ChevronRight, Package,
    AlertCircle, CheckCircle, Eye
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import {
    getPaginatedShipments,
    addShipment,
    updateShipment,
    deleteShipment,
    updateStatus,
    updateLocation,
    updateLiveLocation,
    updateActualDeliveryDate,
    getShipmentHistory,
    getShipmentById
} from "../api";

import { connectShipmentWebSocket } from "../websocket";
import LiveMap from "../components/LiveMap";

// ==========================================
// STATUS CONFIGURATION
// ==========================================

const STATUSES = [
    "PENDING",
    "CONFIRMED",
    "PICKED_UP",
    "IN_TRANSIT",
    "OUT_FOR_DELIVERY",
    "DELIVERED"
];

const STATUS_LABELS = {
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    PICKED_UP: "Picked Up",
    IN_TRANSIT: "In Transit",
    OUT_FOR_DELIVERY: "Out for Delivery",
    DELIVERED: "Delivered"
};

// ==========================================
// DEFAULT FORM
// ==========================================

const EMPTY_FORM = {
    customerName: "",
    customerEmail: "",
    sourceLocation: "",
    destination: "",
    currentLocation: "",
    deliveryAddress: "",
    courierPartner: "",
    packageWeight: "",
    shipmentDate: "",
    expectedDeliveryDate: "",
    actualDeliveryDate: "",
    trackingRemarks: "",
    status: "PENDING"
};

const EMPTY_LOCATION_FORM = {
    currentLocation: "",
    latitude: "",
    longitude: "",
    remarks: ""
};

const FORM_FIELDS = [
    {
        name: "customerName",
        label: "Customer Name",
        required: true
    },
    {
        name: "customerEmail",
        label: "Customer Email",
        type: "email",
        required: true
    },
    {
        name: "sourceLocation",
        label: "Pickup Location",
        required: true
    },
    {
        name: "destination",
        label: "Destination",
        required: true
    },
    {
        name: "currentLocation",
        label: "Current Location"
    },
    {
        name: "deliveryAddress",
        label: "Delivery Address",
        required: true
    },
    {
        name: "courierPartner",
        label: "Courier Partner"
    },
    {
        name: "packageWeight",
        label: "Package Weight (kg)",
        type: "number",
        step: "0.01",
        min: "0.01"
    },
    {
        name: "shipmentDate",
        label: "Shipment Date",
        type: "date"
    },
    {
        name: "expectedDeliveryDate",
        label: "Expected Delivery Date",
        type: "date",
        required: true
    }
];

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
    return STATUS_LABELS[normalizeStatus(status)]
        || status
        || "Pending";
}

function getStatusClass(status) {
    return normalizeStatus(status)
        .toLowerCase()
        .replaceAll("_", "-");
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatDateTime(value) {
    if (!value) return "Not recorded";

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

function getToday() {
    const now = new Date();

    const year = now.getFullYear();

    const month = String(
        now.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        now.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getNextStatus(status) {
    const index = STATUSES.indexOf(
        normalizeStatus(status)
    );

    if (index < 0) return null;

    return STATUSES[index + 1] || null;
}

function getAllowedStatuses(status) {
    const current = normalizeStatus(status);
    const next = getNextStatus(current);

    return next
        ? [current, next]
        : [current];
}

function optionalNumber(value) {
    if (
        value == null ||
        String(value).trim() === ""
    ) {
        return null;
    }

    return Number(value);
}

function validateCoordinatePair(latitude, longitude) {
    const lat = optionalNumber(latitude);
    const lng = optionalNumber(longitude);

    if (lat === null && lng === null) return;

    if (lat === null || lng === null) {
        throw new Error(
            "Both GPS coordinates are required."
        );
    }

    if (
        !Number.isFinite(lat) ||
        lat < -90 ||
        lat > 90
    ) {
        throw new Error("Invalid latitude.");
    }

    if (
        !Number.isFinite(lng) ||
        lng < -180 ||
        lng > 180
    ) {
        throw new Error("Invalid longitude.");
    }
}

function StatusBadge({ status }) {
    return (
        <span
            className={`status-badge ${getStatusClass(status)}`}
        >
            {formatStatus(status)}
        </span>
    );
}

function AutomaticProgress({ shipment }) {
    const active = shipment.autoProgressEnabled === true;
    const started = Boolean(shipment.autoProgressStartedAt);
    const stages = [
        ["Pending", shipment.bookedAt],
        ["Confirmed", shipment.confirmedAt],
        ["Picked Up", shipment.pickedUpAt],
        ["In Transit", shipment.inTransitAt],
        ["Out for Delivery", shipment.outForDeliveryAt],
        ["Delivered", shipment.deliveredAt]
    ];
    return (
        <section className="shipment-timestamps">
            <h3>Shipment Progress</h3>
            <p className="field-hint">
                {active ? "Automatic simulation active" : started
                    ? "Automatic simulation stopped or completed" : "Manual tracking"}
                {started && " — timed stages are not proof of physical delivery."}
            </p>
            <div className="timestamp-grid">
                {stages.map(([label, time]) => (
                    <DetailItem key={label} label={label} value={formatDateTime(time)} />
                ))}
                <DetailItem label="Next scheduled update" value={active
                    ? formatDateTime(shipment.nextStatusUpdateAt) : "Not scheduled"} />
                <DetailItem label="Expected delivery" value={formatDate(shipment.expectedDeliveryDate)} />
            </div>
        </section>
    );
}

function DetailItem({ label, value }) {
    return (
        <div className="timestamp-card">
            <small>{label}</small>
            <strong>{value ?? "—"}</strong>
        </div>
    );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function Shipments({ addOnly = false }) {

    const { isAdmin } = useAuth();

    // ======================================
    // SHIPMENT STATES
    // ======================================

    const [shipments, setShipments] = useState([]);

    const [form, setForm] = useState({
        ...EMPTY_FORM
    });

    const [editingId, setEditingId] = useState(null);

    const [originalStatus, setOriginalStatus] =
        useState("PENDING");

    const [showForm, setShowForm] = useState(
        Boolean(addOnly)
    );

    // ======================================
    // SEARCH AND PAGINATION
    // ======================================

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [statusFilter, setStatusFilter] =
        useState("ALL");

    const [sortBy, setSortBy] = useState("id");

    const [direction, setDirection] = useState("desc");

    const [page, setPage] = useState(0);

    const [size, setSize] = useState(5);

    const [totalPages, setTotalPages] = useState(0);

    const [totalElements, setTotalElements] =
        useState(0);

    // ======================================
    // LOADING AND MESSAGE STATES
    // ======================================

    const [loading, setLoading] = useState(true);

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    // ======================================
    // LOCATION STATES
    // ======================================

    const [locationShipment, setLocationShipment] =
        useState(null);

    const [locationForm, setLocationForm] =
        useState({ ...EMPTY_LOCATION_FORM });

    const [gpsLoading, setGpsLoading] =
        useState(false);

    // ======================================
    // DELIVERY DATE STATES
    // ======================================

    const [deliveryShipment, setDeliveryShipment] =
        useState(null);

    const [deliveryDate, setDeliveryDate] =
        useState("");

    // ======================================
    // SHIPMENT DETAILS STATES
    // ======================================

    const [detailsShipment, setDetailsShipment] =
        useState(null);

    // ======================================
    // SHIPMENT HISTORY STATES
    // ======================================

    const [historyShipment, setHistoryShipment] =
        useState(null);

    const [history, setHistory] = useState([]);

    const [historyLoading, setHistoryLoading] =
        useState(false);

    const [historyError, setHistoryError] =
        useState("");

    // ======================================
    // WEBSOCKET STATE
    // ======================================

    const [connected, setConnected] = useState(false);

    const historyShipmentId = historyShipment?.id;
    const detailsShipmentId = detailsShipment?.id;

    const hasDeviceGPS =
        locationForm.latitude !== "" &&
        locationForm.longitude !== "";

    // ======================================
    // REFRESH SHIPMENTS
    // ======================================

    const refreshShipments = useCallback(() => {
        setRefreshKey(previous => previous + 1);
    }, []);

    // ======================================
    // SEARCH DEBOUNCE
    // ======================================

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(0);
        }, 400);

        return () => clearTimeout(timer);
    }, [search]);

    // ======================================
    // FETCH SHIPMENTS
    // ======================================

    useEffect(() => {

        const controller = new AbortController();

        async function fetchShipments() {

            setLoading(true);

            try {

                const data = await getPaginatedShipments(
                    page,
                    size,
                    debouncedSearch,
                    statusFilter,
                    sortBy,
                    direction,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setShipments(data.content || []);

                setTotalPages(data.totalPages || 0);

                setTotalElements(
                    data.totalElements || 0
                );

                if (
                    page > 0 &&
                    page >= (data.totalPages || 0)
                ) {
                    setPage(
                        Math.max(
                            0,
                            (data.totalPages || 1) - 1
                        )
                    );
                }

            } catch (err) {

                if (!controller.signal.aborted) {
                    setError(
                        err.message ||
                        "Failed to load shipments."
                    );
                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        fetchShipments();

        return () => controller.abort();

    }, [
        page,
        size,
        debouncedSearch,
        statusFilter,
        sortBy,
        direction,
        refreshKey
    ]);

    // ======================================
    // FETCH SHIPMENT HISTORY
    // ======================================

    useEffect(() => {

        if (!historyShipmentId) return;

        const controller = new AbortController();

        async function fetchHistory() {

            setHistoryLoading(true);
            setHistoryError("");

            try {

                const [shipmentData, historyData] =
                    await Promise.all([
                        getShipmentById(
                            historyShipmentId,
                            controller.signal
                        ),
                        getShipmentHistory(
                            historyShipmentId,
                            controller.signal
                        )
                    ]);

                if (controller.signal.aborted) return;

                setHistoryShipment(shipmentData);

                setHistory(
                    Array.isArray(historyData)
                        ? historyData
                        : []
                );

            } catch (err) {

                if (!controller.signal.aborted) {
                    setHistoryError(err.message);
                    setHistory([]);
                }

            } finally {

                if (!controller.signal.aborted) {
                    setHistoryLoading(false);
                }
            }
        }

        fetchHistory();

        return () => controller.abort();

    }, [historyShipmentId, refreshKey]);

    // ======================================
    // WEBSOCKET CONNECTION
    // ======================================

    useEffect(() => {

        const disconnect = connectShipmentWebSocket(

            () => {
                refreshShipments();
            },

            connectionStatus => {

                setConnected(connectionStatus);

                if (connectionStatus) {
                    refreshShipments();
                }
            }
        );

        return disconnect;

    }, [refreshShipments]);

    // Refresh open details when the server reports a change.
    useEffect(() => {
        if (detailsShipmentId == null) return;
        const controller = new AbortController();
        getShipmentById(detailsShipmentId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setDetailsShipment(data);
            })
            .catch(err => {
                if (!controller.signal.aborted) setError(err.message);
            });
        return () => controller.abort();
    }, [detailsShipmentId, refreshKey]);

    // Poll as a fallback if the WebSocket is disconnected.
    useEffect(() => {
        if (connected || addOnly) return;
        const timer = setInterval(refreshShipments, 60000);
        return () => clearInterval(timer);
    }, [connected, addOnly, refreshShipments]);

    // ======================================
    // CLEAR SUCCESS MESSAGE
    // ======================================

    useEffect(() => {

        if (!success) return;

        const timer = setTimeout(() => {
            setSuccess("");
        }, 4000);

        return () => clearTimeout(timer);

    }, [success]);

    // ======================================
    // RESET FORM
    // ======================================

    function resetForm() {

        setForm({
            ...EMPTY_FORM,
            shipmentDate: addOnly ? getToday() : ""
        });

        setEditingId(null);
        setOriginalStatus("PENDING");
        setShowForm(Boolean(addOnly));
    }

    // ======================================
    // ADD SHIPMENT
    // ======================================

    function handleAdd() {

        setError("");
        setEditingId(null);
        setOriginalStatus("PENDING");

        setForm({
            ...EMPTY_FORM,
            shipmentDate: getToday()
        });

        setShowForm(true);
    }

    // ======================================
    // FORM CHANGE
    // ======================================

    function handleChange(event) {

        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    // ======================================
    // STATUS CHANGE
    // ======================================

    function handleStatusChange(event) {

        const newStatus = event.target.value;

        const allowed =
            getAllowedStatuses(originalStatus);

        if (!allowed.includes(newStatus)) {

            setError(
                "Shipment status must follow the correct sequence."
            );

            return;
        }

        setForm(previous => ({

            ...previous,

            status: newStatus,

            actualDeliveryDate:
                newStatus === "DELIVERED"
                    ? previous.actualDeliveryDate ||
                    getToday()
                    : "",

            currentLocation:
                newStatus === "DELIVERED"
                    ? previous.destination
                    : previous.currentLocation
        }));
    }

    // ======================================
    // EDIT SHIPMENT
    // ======================================

    function handleEdit(shipment) {

        const status = normalizeStatus(shipment.status);

        setError("");
        setEditingId(shipment.id);
        setOriginalStatus(status);

        setForm({

            customerName:
                shipment.customerName || "",

            customerEmail:
                shipment.customerEmail || "",

            sourceLocation:
                shipment.sourceLocation || "",

            destination:
                shipment.destination || "",

            currentLocation:
                shipment.currentLocation || "",

            deliveryAddress:
                shipment.deliveryAddress || "",

            courierPartner:
                shipment.courierPartner || "",

            packageWeight:
                shipment.packageWeight ?? "",

            shipmentDate:
                shipment.shipmentDate?.slice(0, 10)
                || "",

            expectedDeliveryDate:
                shipment.expectedDeliveryDate
                    ?.slice(0, 10) || "",

            actualDeliveryDate:
                shipment.actualDeliveryDate
                    ?.slice(0, 10) || "",

            trackingRemarks:
                shipment.trackingRemarks || "",

            status
        });

        setShowForm(true);
    }

    // ======================================
    // SAVE SHIPMENT
    // ======================================

    async function handleSubmit(event) {

        event.preventDefault();

        if (busy || !isAdmin) return;

        setError("");
        setSuccess("");

        try {

            for (const field of FORM_FIELDS) {

                if (
                    field.required &&
                    !String(
                        form[field.name] ?? ""
                    ).trim()
                ) {
                    throw new Error(
                        `${field.label} is required.`
                    );
                }
            }

            const shipmentDate =
                form.shipmentDate || getToday();

            if (
                form.expectedDeliveryDate <
                shipmentDate
            ) {
                throw new Error(
                    "Expected delivery date cannot be before shipment date."
                );
            }

            if (
                form.actualDeliveryDate &&
                form.actualDeliveryDate < shipmentDate
            ) {
                throw new Error(
                    "Actual delivery date cannot be before shipment date."
                );
            }

            if (
                form.actualDeliveryDate &&
                form.actualDeliveryDate > getToday()
            ) {
                throw new Error(
                    "Actual delivery date cannot be in the future."
                );
            }

            const weight =
                optionalNumber(form.packageWeight);

            if (
                weight !== null &&
                (
                    !Number.isFinite(weight) ||
                    weight <= 0
                )
            ) {
                throw new Error(
                    "Package weight must be greater than zero."
                );
            }

            const status = editingId
                ? normalizeStatus(form.status)
                : "PENDING";

            if (
                editingId &&
                !getAllowedStatuses(originalStatus)
                    .includes(status)
            ) {
                throw new Error(
                    "Invalid shipment status transition."
                );
            }

            // Coordinates are managed by Spring Boot.
            // No manual coordinates are sent.

            const shipmentData = {

                ...form,

                customerName:
                    form.customerName.trim(),

                customerEmail:
                    form.customerEmail.trim(),

                sourceLocation:
                    form.sourceLocation.trim(),

                destination:
                    form.destination.trim(),

                deliveryAddress:
                    form.deliveryAddress.trim(),

                currentLocation:
                    status === "DELIVERED"
                        ? form.destination.trim()
                        : form.currentLocation.trim()
                        || form.sourceLocation.trim(),

                courierPartner:
                    form.courierPartner.trim(),

                packageWeight: weight,

                shipmentDate,

                expectedDeliveryDate:
                form.expectedDeliveryDate,

                actualDeliveryDate:
                    status === "DELIVERED"
                        ? form.actualDeliveryDate ||
                        getToday()
                        : null,

                status
            };

            setBusy(true);

            if (editingId) {

                await updateShipment(
                    editingId,
                    shipmentData
                );

                setSuccess(
                    "Shipment updated successfully."
                );

            } else {

                await addShipment(shipmentData);

                setSuccess(
                    "Shipment created successfully."
                );

                setPage(0);
            }

            resetForm();
            refreshShipments();

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);
        }
    }

    // ======================================
    // DELETE SHIPMENT
    // ======================================

    async function handleDelete(shipment) {

        if (busy || !isAdmin) return;

        const confirmed = window.confirm(
            `Delete shipment ${
                shipment.trackingNumber || shipment.id
            } and its tracking history?`
        );

        if (!confirmed) return;

        setBusy(true);
        setError("");

        try {

            await deleteShipment(shipment.id);

            setSuccess(
                "Shipment deleted successfully."
            );

            if (historyShipmentId === shipment.id) {

                setHistoryShipment(null);
                setHistory([]);
            }

            if (detailsShipment?.id === shipment.id) {
                setDetailsShipment(null);
            }

            refreshShipments();

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);
        }
    }

    // ======================================
    // QUICK STATUS UPDATE
    // ======================================

    async function handleStatusUpdate(shipment) {

        if (busy || !isAdmin) return;

        const nextStatus =
            getNextStatus(shipment.status);

        if (!nextStatus) {

            setError(
                "Shipment is already delivered."
            );

            return;
        }

        const confirmed = window.confirm(
            `Change status from ${
                formatStatus(shipment.status)
            } to ${formatStatus(nextStatus)}?`
        );

        if (!confirmed) return;

        setBusy(true);
        setError("");

        try {

            await updateStatus(
                shipment.id,
                nextStatus
            );

            setSuccess(
                `Status updated to ${
                    formatStatus(nextStatus)
                }.`
            );

            refreshShipments();

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);
        }
    }

    // ======================================
    // OPEN LOCATION MODAL
    // ======================================

    function openLocationModal(shipment) {

        setError("");

        setLocationShipment(shipment);

        // Do not load old coordinates.
        // The backend will geocode the new location.

        setLocationForm({

            currentLocation:
                shipment.currentLocation || "",

            latitude: "",

            longitude: "",

            remarks:
                shipment.trackingRemarks || ""
        });
    }

    // ======================================
    // LOCATION INPUT CHANGE
    // ======================================

    function handleLocationChange(event) {

        const { name, value } = event.target;

        setLocationForm(previous => ({

            ...previous,

            [name]: value,

            ...(name === "currentLocation"
                ? {
                    latitude: "",
                    longitude: ""
                }
                : {})
        }));
    }

    // ======================================
    // DEVICE GPS
    // ======================================

    function handleGetGPS() {

        setError("");

        if (!navigator.geolocation) {

            setError(
                "Geolocation is not supported by your browser."
            );

            return;
        }

        setGpsLoading(true);

        navigator.geolocation.getCurrentPosition(

            position => {

                setLocationForm(previous => ({

                    ...previous,

                    latitude:
                        position.coords.latitude
                            .toFixed(6),

                    longitude:
                        position.coords.longitude
                            .toFixed(6),

                    currentLocation:
                        "Device GPS location reported"
                }));

                setGpsLoading(false);
            },

            err => {

                setError(
                    err.message ||
                    "Unable to get GPS location."
                );

                setGpsLoading(false);
            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    }

    // ======================================
    // SAVE LOCATION
    // ======================================

    async function handleSaveLocation(event) {

        event.preventDefault();

        if (
            busy ||
            gpsLoading ||
            !locationShipment ||
            !isAdmin
        ) return;

        setError("");

        try {

            validateCoordinatePair(
                locationForm.latitude,
                locationForm.longitude
            );

            const latitude =
                optionalNumber(locationForm.latitude);

            const longitude =
                optionalNumber(locationForm.longitude);

            setBusy(true);

            let updatedShipment;

            // GPS mode

            if (
                latitude !== null &&
                longitude !== null
            ) {

                updatedShipment =
                    await updateLiveLocation(
                        locationShipment.id,
                        latitude,
                        longitude,
                        locationForm.currentLocation,
                        locationForm.remarks
                    );

            } else {

                // Automatic geocoding mode

                const location =
                    locationForm.currentLocation.trim();

                if (!location) {

                    throw new Error(
                        "Please enter a location name."
                    );
                }

                updatedShipment =
                    await updateLocation(
                        locationShipment.id,
                        location
                    );
            }

            if (
                updatedShipment?.latitude == null ||
                updatedShipment?.longitude == null
            ) {

                setSuccess(
                    "Location saved. Map coordinates are currently unavailable."
                );

            } else {

                setSuccess(
                    "Shipment location and map updated successfully."
                );
            }

            setLocationShipment(null);

            setLocationForm({
                ...EMPTY_LOCATION_FORM
            });

            refreshShipments();

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);
        }
    }

    // ======================================
    // DELIVERY DATE MODAL
    // ======================================

    function openDeliveryModal(shipment) {

        setError("");

        setDeliveryShipment(shipment);

        setDeliveryDate(
            shipment.actualDeliveryDate
                ?.slice(0, 10) || getToday()
        );
    }

    // ======================================
    // SAVE ACTUAL DELIVERY DATE
    // ======================================

    async function handleSaveDeliveryDate(event) {

        event.preventDefault();

        if (
            busy ||
            !deliveryShipment ||
            !isAdmin
        ) return;

        setError("");

        if (!deliveryDate) {

            setError(
                "Actual delivery date is required."
            );

            return;
        }

        if (deliveryDate > getToday()) {

            setError(
                "Delivery date cannot be in the future."
            );

            return;
        }

        if (
            deliveryShipment.shipmentDate &&
            deliveryDate <
            deliveryShipment.shipmentDate.slice(0, 10)
        ) {

            setError(
                "Delivery date cannot be before shipment date."
            );

            return;
        }

        setBusy(true);

        try {

            await updateActualDeliveryDate(
                deliveryShipment.id,
                deliveryDate
            );

            setSuccess(
                "Actual delivery date updated successfully."
            );

            setDeliveryShipment(null);

            refreshShipments();

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);
        }
    }

    // ======================================
    // VIEW COMPLETE SHIPMENT DETAILS
    // ======================================

    async function openDetails(shipment) {

        setError("");

        setBusy(true);

        try {

            const data =
                await getShipmentById(shipment.id);

            setDetailsShipment(data);

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);
        }
    }

    // ======================================
    // OPEN HISTORY
    // ======================================

    function openHistory(shipment) {

        setHistory([]);
        setHistoryError("");
        setHistoryShipment(shipment);
    }

    // ======================================
    // TABLE SORTING
    // ======================================

    function handleSort(field) {

        if (sortBy === field) {

            setDirection(previous =>
                previous === "asc"
                    ? "desc"
                    : "asc"
            );

        } else {

            setSortBy(field);
            setDirection("asc");
        }

        setPage(0);
    }

    function sortIndicator(field) {

        if (sortBy !== field) return " ↕";

        return direction === "asc"
            ? " ↑"
            : " ↓";
    }

    const allowedStatuses = editingId
        ? getAllowedStatuses(originalStatus)
        : ["PENDING"];

    // ======================================
    // PAGE UI
    // ======================================

    return (

        <div className="shipments-page">

            {/* PAGE HEADER */}

            <div className="page-header">

                <div>

                    <h1>
                        {addOnly
                            ? "Add Shipment"
                            : isAdmin
                                ? "Shipment Management"
                                : "My Shipments"}
                    </h1>

                    <p>
                        {isAdmin
                            ? "Manage shipments, automatic location tracking and delivery information."
                            : "View and track your booked shipments."}
                    </p>

                </div>

                <div className="page-header-actions">

                    <span
                        className={`live-connection-badge ${
                            connected
                                ? "connected"
                                : "disconnected"
                        }`}
                    >

                        <span className="connection-dot" />

                        {connected
                            ? "Live Connected"
                            : "Offline"}

                    </span>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={refreshShipments}
                        disabled={loading || busy}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>

                    {isAdmin && !addOnly && (

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={handleAdd}
                            disabled={busy}
                        >
                            <Plus size={18} />
                            Add Shipment
                        </button>

                    )}

                </div>

            </div>

            {/* ERROR MESSAGE */}

            {error && (

                <div
                    className="alert alert-error"
                    role="alert"
                >

                    <AlertCircle size={19} />

                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Close error"
                    >
                        <X size={17} />
                    </button>

                </div>

            )}

            {/* SUCCESS MESSAGE */}

            {success && (

                <div
                    className="alert alert-success"
                    role="status"
                >

                    <CheckCircle size={19} />

                    <span>{success}</span>

                    <button
                        type="button"
                        onClick={() => setSuccess("")}
                        aria-label="Close message"
                    >
                        <X size={17} />
                    </button>

                </div>

            )}

            {/* ADD AND EDIT SHIPMENT FORM */}

            {showForm && isAdmin && (

                <section className="shipment-form-card">

                    <div className="section-header">

                        <h2>
                            {editingId
                                ? "Edit Shipment"
                                : "Add New Shipment"}
                        </h2>

                        <button
                            type="button"
                            className="icon-button"
                            onClick={resetForm}
                            disabled={busy}
                            aria-label="Reset shipment form"
                        >
                            <X size={22} />
                        </button>

                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="form-grid">

                            {FORM_FIELDS.map(field => (

                                <div
                                    className="form-group"
                                    key={field.name}
                                >

                                    <label htmlFor={field.name}>

                                        {field.label}

                                        {field.required && (
                                            <span className="required">
                                                *
                                            </span>
                                        )}

                                    </label>

                                    <input
                                        id={field.name}
                                        name={field.name}
                                        type={field.type || "text"}
                                        value={form[field.name]}
                                        onChange={handleChange}
                                        required={field.required}
                                        min={field.min}
                                        step={field.step}
                                        disabled={busy}
                                        readOnly={
                                            editingId !== null &&
                                            field.name === "customerEmail"
                                        }
                                        placeholder={
                                            field.name === "currentLocation"
                                                ? "Example: Lonavala, Maharashtra"
                                                : undefined
                                        }
                                    />

                                </div>

                            ))}

                            {/* SHIPMENT STATUS */}

                            <div className="form-group">

                                <label htmlFor="shipment-status">
                                    Shipment Status
                                </label>

                                <select
                                    id="shipment-status"
                                    name="status"
                                    value={form.status}
                                    onChange={handleStatusChange}
                                    disabled={!editingId || busy}
                                >

                                    {STATUSES.map(status => (

                                        <option
                                            key={status}
                                            value={status}
                                            disabled={
                                                !allowedStatuses
                                                    .includes(status)
                                            }
                                        >
                                            {formatStatus(status)}
                                        </option>

                                    ))}

                                </select>

                                <small>
                                    Status must follow the
                                    shipment delivery sequence.
                                </small>

                            </div>

                            {/* ACTUAL DELIVERY DATE */}

                            <div className="form-group">

                                <label htmlFor="actualDeliveryDate">
                                    Actual Delivery Date
                                </label>

                                <input
                                    id="actualDeliveryDate"
                                    type="date"
                                    name="actualDeliveryDate"
                                    value={form.actualDeliveryDate}
                                    onChange={handleChange}
                                    min={form.shipmentDate || undefined}
                                    max={getToday()}
                                    disabled={
                                        form.status !== "DELIVERED"
                                        || busy
                                    }
                                />

                                <small>
                                    Editable after delivery.
                                </small>

                            </div>

                        </div>

                        {/* AUTOMATIC LOCATION TRACKING */}

                        <div className="coordinate-section">

                            <h3>
                                <MapPin size={19} />
                                Automatic Location Tracking
                            </h3>

                            <p className="field-hint">
                                Enter the pickup, destination
                                and current location names.
                                Map coordinates will be generated
                                automatically.
                            </p>

                            <p className="field-hint">
                                Manual latitude and longitude
                                are not required.
                            </p>

                        </div>

                        {/* TRACKING REMARKS */}

                        <div className="form-group">

                            <label htmlFor="trackingRemarks">
                                Tracking Remarks
                            </label>

                            <textarea
                                id="trackingRemarks"
                                name="trackingRemarks"
                                value={form.trackingRemarks}
                                onChange={handleChange}
                                rows={3}
                                maxLength={1000}
                                placeholder="Enter additional tracking information"
                                disabled={busy}
                            />

                        </div>

                        {/* FORM BUTTONS */}

                        <div className="form-actions">

                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetForm}
                                disabled={busy}
                            >
                                {addOnly ? "Reset" : "Cancel"}
                            </button>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={busy}
                            >

                                <Save size={17} />

                                {busy
                                    ? "Saving..."
                                    : editingId
                                        ? "Update Shipment"
                                        : "Create Shipment"}

                            </button>

                        </div>

                    </form>

                </section>

            )}

            {/* SHIPMENT TABLE */}

            {!addOnly && (

                <section className="shipment-table-card">

                    <div className="section-header">

                        <div>
                            <h2>Shipments</h2>
                            <p>{totalElements} total shipments</p>
                        </div>

                    </div>

                    {/* SEARCH AND FILTER */}

                    <div className="table-toolbar">

                        <div className="search-box">

                            <Search size={19} />

                            <input
                                type="search"
                                value={search}
                                onChange={event =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search shipments..."
                            />

                        </div>

                        <select
                            value={statusFilter}
                            onChange={event => {
                                setStatusFilter(event.target.value);
                                setPage(0);
                            }}
                        >

                            <option value="ALL">
                                All Statuses
                            </option>

                            {STATUSES.map(status => (

                                <option
                                    key={status}
                                    value={status}
                                >
                                    {formatStatus(status)}
                                </option>

                            ))}

                        </select>

                        <select
                            value={sortBy}
                            onChange={event => {
                                setSortBy(event.target.value);
                                setPage(0);
                            }}
                        >

                            <option value="id">
                                Sort by ID
                            </option>

                            <option value="customerName">
                                Customer Name
                            </option>

                            <option value="destination">
                                Destination
                            </option>

                            <option value="status">
                                Status
                            </option>

                            <option value="shipmentDate">
                                Shipment Date
                            </option>

                            <option value="expectedDeliveryDate">
                                Expected Delivery
                            </option>

                            <option value="actualDeliveryDate">
                                Actual Delivery
                            </option>

                            <option value="lastUpdated">
                                Last Updated
                            </option>

                        </select>

                        <select
                            value={direction}
                            onChange={event => {
                                setDirection(event.target.value);
                                setPage(0);
                            }}
                        >

                            <option value="asc">
                                Ascending
                            </option>

                            <option value="desc">
                                Descending
                            </option>

                        </select>

                    </div>

                    {/* TABLE */}

                    <div className="table-responsive">

                        <table className="shipments-table">

                            <thead>

                            <tr>

                                <th onClick={() => handleSort("id")}>
                                    ID{sortIndicator("id")}
                                </th>

                                <th>Tracking Number</th>

                                <th onClick={() =>
                                    handleSort("customerName")
                                }>
                                    Customer
                                    {sortIndicator("customerName")}
                                </th>

                                <th>Email</th>

                                <th>Pickup</th>

                                <th onClick={() =>
                                    handleSort("destination")
                                }>
                                    Destination
                                    {sortIndicator("destination")}
                                </th>

                                <th>Current Location</th>

                                <th>Delivery Address</th>

                                <th>Courier</th>

                                <th>Weight</th>

                                <th>Shipment Date</th>

                                <th>Expected Delivery</th>

                                <th>Actual Delivery</th>

                                <th>Last Updated</th>

                                <th>Status</th>

                                <th>Actions</th>

                            </tr>

                            </thead>

                            <tbody>

                            {loading ? (

                                <tr>
                                    <td
                                        colSpan={16}
                                        className="table-empty"
                                    >
                                        Loading shipments...
                                    </td>
                                </tr>

                            ) : shipments.length === 0 ? (

                                <tr>
                                    <td
                                        colSpan={16}
                                        className="table-empty"
                                    >
                                        <Package size={35} />
                                        <p>No shipments found.</p>
                                    </td>
                                </tr>

                            ) : (

                                shipments.map(shipment => {

                                    const delivered =
                                        normalizeStatus(
                                            shipment.status
                                        ) === "DELIVERED";

                                    return (

                                        <tr key={shipment.id}>

                                            <td>{shipment.id}</td>

                                            <td className="tracking-number">
                                                {shipment.trackingNumber || "—"}
                                            </td>

                                            <td>
                                                {shipment.customerName}
                                            </td>

                                            <td>
                                                {shipment.customerEmail}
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
                                                {shipment.deliveryAddress || "—"}
                                            </td>

                                            <td>
                                                {shipment.courierPartner || "—"}
                                            </td>

                                            <td>
                                                {shipment.packageWeight != null
                                                    ? `${shipment.packageWeight} kg`
                                                    : "—"}
                                            </td>

                                            <td>
                                                {formatDate(shipment.shipmentDate)}
                                            </td>

                                            <td>
                                                {formatDate(
                                                    shipment.expectedDeliveryDate
                                                )}
                                            </td>

                                            <td>
                                                {formatDate(
                                                    shipment.actualDeliveryDate
                                                )}
                                            </td>

                                            <td>
                                                {formatDateTime(
                                                    shipment.lastUpdated
                                                )}
                                            </td>

                                            <td>
                                                <StatusBadge
                                                    status={shipment.status}
                                                />
                                                {shipment.autoProgressStartedAt && (
                                                    <small style={{ display: "block" }}>
                                                        {shipment.autoProgressEnabled === true
                                                            ? "Simulation active" : "Simulation history"}
                                                    </small>
                                                )}
                                            </td>

                                            <td>

                                                <div className="table-actions">

                                                    {/* VIEW DETAILS */}

                                                    <button
                                                        type="button"
                                                        className="action-btn history-btn"
                                                        title="View shipment details"
                                                        aria-label="View shipment details"
                                                        onClick={() =>
                                                            openDetails(shipment)
                                                        }
                                                        disabled={busy}
                                                    >
                                                        <Eye size={17} />
                                                    </button>

                                                    {/* HISTORY */}

                                                    <button
                                                        type="button"
                                                        className="action-btn history-btn"
                                                        title="View map and shipment history"
                                                        aria-label="View shipment history"
                                                        onClick={() =>
                                                            openHistory(shipment)
                                                        }
                                                    >
                                                        <History size={17} />
                                                    </button>

                                                    {isAdmin && (

                                                        <>

                                                            {/* EDIT */}

                                                            <button
                                                                type="button"
                                                                className="action-btn edit-btn"
                                                                title="Edit shipment"
                                                                aria-label="Edit shipment"
                                                                onClick={() =>
                                                                    handleEdit(shipment)
                                                                }
                                                                disabled={busy}
                                                            >
                                                                <Pencil size={17} />
                                                            </button>

                                                            {/* LOCATION */}

                                                            <button
                                                                type="button"
                                                                className="action-btn location-btn"
                                                                title="Update shipment location"
                                                                aria-label="Update shipment location"
                                                                onClick={() =>
                                                                    openLocationModal(shipment)
                                                                }
                                                                disabled={busy || delivered}
                                                            >
                                                                <MapPin size={17} />
                                                            </button>

                                                            {/* STATUS */}

                                                            <button
                                                                type="button"
                                                                className="action-btn status-btn"
                                                                title={
                                                                    delivered
                                                                        ? "Already delivered"
                                                                        : "Update to next status"
                                                                }
                                                                aria-label="Update shipment status"
                                                                onClick={() =>
                                                                    handleStatusUpdate(shipment)
                                                                }
                                                                disabled={busy || delivered}
                                                            >
                                                                <Truck size={17} />
                                                            </button>

                                                            {/* DELIVERY DATE */}

                                                            <button
                                                                type="button"
                                                                className="action-btn delivery-btn"
                                                                title="Correct actual delivery date"
                                                                aria-label="Correct delivery date"
                                                                onClick={() =>
                                                                    openDeliveryModal(shipment)
                                                                }
                                                                disabled={busy || !delivered}
                                                            >
                                                                <Calendar size={17} />
                                                            </button>

                                                            {/* DELETE */}

                                                            <button
                                                                type="button"
                                                                className="action-btn delete-btn"
                                                                title="Delete shipment"
                                                                aria-label="Delete shipment"
                                                                onClick={() =>
                                                                    handleDelete(shipment)
                                                                }
                                                                disabled={busy}
                                                            >
                                                                <Trash2 size={17} />
                                                            </button>

                                                        </>

                                                    )}

                                                </div>

                                            </td>

                                        </tr>

                                    );
                                })

                            )}

                            </tbody>

                        </table>

                    </div>

                    {/* PAGINATION */}

                    <div className="pagination">

                        <div className="pagination-info">

                            Showing {
                            totalElements === 0
                                ? 0
                                : page * size + 1
                        }–{
                            Math.min(
                                (page + 1) * size,
                                totalElements
                            )
                        } of {totalElements} shipments

                        </div>

                        <div className="pagination-controls">

                            <label>Rows per page:</label>

                            <select
                                value={size}
                                onChange={event => {
                                    setSize(Number(event.target.value));
                                    setPage(0);
                                }}
                            >

                                {[5, 10, 20, 50].map(value => (

                                    <option
                                        key={value}
                                        value={value}
                                    >
                                        {value}
                                    </option>

                                ))}

                            </select>

                            <button
                                type="button"
                                className="pagination-btn"
                                disabled={page === 0 || loading}
                                onClick={() =>
                                    setPage(previous =>
                                        Math.max(0, previous - 1)
                                    )
                                }
                                aria-label="Previous page"
                            >
                                <ChevronLeft size={18} />
                            </button>

                            <span>
                                Page {totalPages === 0 ? 0 : page + 1}
                                {" "}of {totalPages}
                            </span>

                            <button
                                type="button"
                                className="pagination-btn"
                                disabled={
                                    loading ||
                                    page + 1 >= totalPages
                                }
                                onClick={() =>
                                    setPage(previous => previous + 1)
                                }
                                aria-label="Next page"
                            >
                                <ChevronRight size={18} />
                            </button>

                        </div>

                    </div>

                </section>

            )}

            {/* ==================================
                AUTOMATIC LOCATION MODAL
            ================================== */}

            {locationShipment && isAdmin && (

                <div className="modal-overlay">

                    <div
                        className="modal-card location-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Update shipment location"
                    >

                        <div className="modal-header">

                            <div>

                                <h2>Update Shipment Location</h2>

                                <p>
                                    {locationShipment.trackingNumber}
                                </p>

                            </div>

                            <button
                                type="button"
                                className="icon-button"
                                disabled={busy || gpsLoading}
                                onClick={() =>
                                    setLocationShipment(null)
                                }
                                aria-label="Close location modal"
                            >
                                <X size={23} />
                            </button>

                        </div>

                        {error && (

                            <div className="alert alert-error">
                                {error}
                            </div>

                        )}

                        <form onSubmit={handleSaveLocation}>

                            {/* LOCATION NAME */}

                            <div className="form-group">

                                <label htmlFor="current-location">
                                    Current Location
                                </label>

                                <input
                                    id="current-location"
                                    name="currentLocation"
                                    value={locationForm.currentLocation}
                                    onChange={handleLocationChange}
                                    placeholder="Example: Lonavala, Maharashtra"
                                    maxLength={255}
                                    disabled={busy || gpsLoading}
                                    required
                                />

                                <small className="field-hint">
                                    Simply enter a city or location name.
                                </small>

                            </div>

                            {/* AUTOMATIC COORDINATES */}

                            <div className="coordinate-section">

                                <h3>

                                    <MapPin size={18} />

                                    {hasDeviceGPS
                                        ? "Device GPS Captured"
                                        : "Automatic Location Coordinates"}

                                </h3>

                                {hasDeviceGPS ? (

                                    <div>

                                        <p>
                                            Latitude: {locationForm.latitude}
                                        </p>

                                        <p>
                                            Longitude: {locationForm.longitude}
                                        </p>

                                        <small className="field-hint">
                                            Coordinates captured from your device.
                                        </small>

                                    </div>

                                ) : (

                                    <p className="field-hint">
                                        Latitude and longitude will be
                                        generated automatically from
                                        the entered location when available.
                                    </p>

                                )}

                            </div>

                            {/* DEVICE GPS BUTTON */}

                            <button
                                type="button"
                                className="btn btn-secondary gps-button"
                                onClick={handleGetGPS}
                                disabled={gpsLoading || busy}
                            >

                                <Navigation size={18} />

                                {gpsLoading
                                    ? "Getting GPS location..."
                                    : "Use Current Device GPS"}

                            </button>

                            <p className="field-hint">
                                Use device GPS only when this
                                device is physically with the shipment.
                            </p>

                            {hasDeviceGPS && (

                                <div className="form-group">

                                    <label htmlFor="gps-remarks">
                                        Tracking Remarks
                                    </label>

                                    <textarea
                                        id="gps-remarks"
                                        name="remarks"
                                        value={locationForm.remarks}
                                        onChange={handleLocationChange}
                                        rows={3}
                                        maxLength={1000}
                                        placeholder="Additional tracking information"
                                        disabled={busy}
                                    />

                                </div>

                            )}

                            <div className="form-actions">

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    disabled={busy || gpsLoading}
                                    onClick={() =>
                                        setLocationShipment(null)
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={busy || gpsLoading}
                                >

                                    <Save size={17} />

                                    {busy
                                        ? "Updating..."
                                        : "Update Location"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            {/* ==================================
                COMPLETE SHIPMENT DETAILS MODAL
            ================================== */}

            {detailsShipment && (

                <div className="modal-overlay">

                    <div
                        className="modal-card history-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Shipment details"
                    >

                        <div className="modal-header">

                            <div>

                                <h2>Shipment Details</h2>

                                <p>
                                    {detailsShipment.trackingNumber}
                                </p>

                            </div>

                            <button
                                type="button"
                                className="icon-button"
                                onClick={() =>
                                    setDetailsShipment(null)
                                }
                                aria-label="Close shipment details"
                            >
                                <X size={23} />
                            </button>

                        </div>

                        <StatusBadge status={detailsShipment.status} />
                        <AutomaticProgress shipment={detailsShipment} />

                        {/* CUSTOMER INFORMATION */}

                        <section className="shipment-timestamps">

                            <h3>Customer Information</h3>

                            <div className="timestamp-grid">

                                <DetailItem
                                    label="Customer Name"
                                    value={detailsShipment.customerName}
                                />

                                <DetailItem
                                    label="Customer Email"
                                    value={detailsShipment.customerEmail}
                                />

                                <DetailItem
                                    label="Customer Phone"
                                    value={detailsShipment.customerPhone}
                                />

                                <DetailItem
                                    label="Pickup Location"
                                    value={detailsShipment.sourceLocation}
                                />

                                <DetailItem
                                    label="Pickup Address"
                                    value={detailsShipment.pickupAddress}
                                />

                            </div>

                        </section>

                        {/* RECEIVER INFORMATION */}

                        <section className="shipment-timestamps">

                            <h3>Receiver Information</h3>

                            <div className="timestamp-grid">

                                <DetailItem
                                    label="Receiver Name"
                                    value={detailsShipment.receiverName}
                                />

                                <DetailItem
                                    label="Receiver Phone"
                                    value={detailsShipment.receiverPhone}
                                />

                                <DetailItem
                                    label="Destination"
                                    value={detailsShipment.destination}
                                />

                                <DetailItem
                                    label="Delivery Address"
                                    value={detailsShipment.deliveryAddress}
                                />

                            </div>

                        </section>

                        {/* PACKAGE INFORMATION */}

                        <section className="shipment-timestamps">

                            <h3>Package Information</h3>

                            <div className="timestamp-grid">

                                <DetailItem
                                    label="Package Type"
                                    value={detailsShipment.packageType}
                                />

                                <DetailItem
                                    label="Package Weight"
                                    value={
                                        detailsShipment.packageWeight != null
                                            ? `${detailsShipment.packageWeight} kg`
                                            : "—"
                                    }
                                />

                                <DetailItem
                                    label="Package Description"
                                    value={detailsShipment.packageDescription}
                                />

                                <DetailItem
                                    label="Courier Partner"
                                    value={
                                        detailsShipment.courierPartner ||
                                        "Not assigned"
                                    }
                                />

                            </div>

                        </section>

                        {/* DELIVERY INFORMATION */}

                        <section className="shipment-timestamps">

                            <h3>Delivery Information</h3>

                            <div className="timestamp-grid">

                                <DetailItem
                                    label="Current Location"
                                    value={detailsShipment.currentLocation}
                                />

                                <DetailItem
                                    label="Shipment Date"
                                    value={formatDate(
                                        detailsShipment.shipmentDate
                                    )}
                                />

                                <DetailItem
                                    label="Expected Delivery"
                                    value={
                                        detailsShipment.expectedDeliveryDate
                                            ? formatDate(
                                                detailsShipment.expectedDeliveryDate
                                            )
                                            : "Awaiting confirmation"
                                    }
                                />

                                <DetailItem
                                    label="Actual Delivery"
                                    value={formatDate(
                                        detailsShipment.actualDeliveryDate
                                    )}
                                />

                                <DetailItem
                                    label="Last Updated"
                                    value={formatDateTime(
                                        detailsShipment.lastUpdated
                                    )}
                                />

                                <DetailItem
                                    label="Tracking Remarks"
                                    value={detailsShipment.trackingRemarks}
                                />

                            </div>

                        </section>

                        <div className="form-actions">

                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() =>
                                    setDetailsShipment(null)
                                }
                            >
                                Close
                            </button>

                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() => {

                                    const shipment = detailsShipment;

                                    setDetailsShipment(null);

                                    openHistory(shipment);
                                }}
                            >
                                <MapPin size={17} />
                                View Tracking Map
                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* ==================================
                ACTUAL DELIVERY DATE MODAL
            ================================== */}

            {deliveryShipment && isAdmin && (

                <div className="modal-overlay">

                    <div
                        className="modal-card delivery-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Update actual delivery date"
                    >

                        <div className="modal-header">

                            <div>

                                <h2>Actual Delivery Date</h2>

                                <p>
                                    {deliveryShipment.trackingNumber}
                                </p>

                            </div>

                            <button
                                type="button"
                                className="icon-button"
                                disabled={busy}
                                onClick={() =>
                                    setDeliveryShipment(null)
                                }
                                aria-label="Close delivery modal"
                            >
                                <X size={23} />
                            </button>

                        </div>

                        {error && (

                            <div className="alert alert-error">
                                {error}
                            </div>

                        )}

                        <form onSubmit={handleSaveDeliveryDate}>

                            <div className="form-group">

                                <label htmlFor="delivery-date">
                                    Actual Delivery Date
                                </label>

                                <input
                                    id="delivery-date"
                                    type="date"
                                    value={deliveryDate}
                                    onChange={event =>
                                        setDeliveryDate(event.target.value)
                                    }
                                    min={
                                        deliveryShipment.shipmentDate
                                            ?.slice(0, 10)
                                        || undefined
                                    }
                                    max={getToday()}
                                    required
                                    disabled={busy}
                                />

                            </div>

                            <div className="delivery-date-info">

                                <p>

                                    <strong>
                                        Expected Delivery:
                                    </strong>

                                    {" "}

                                    {formatDate(
                                        deliveryShipment.expectedDeliveryDate
                                    )}

                                </p>

                                <p>

                                    <strong>
                                        Recorded Delivery Time:
                                    </strong>

                                    {" "}

                                    {formatDateTime(
                                        deliveryShipment.deliveredAt
                                    )}

                                </p>

                            </div>

                            <div className="form-actions">

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    disabled={busy}
                                    onClick={() =>
                                        setDeliveryShipment(null)
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={busy}
                                >

                                    <Save size={17} />

                                    {busy
                                        ? "Saving..."
                                        : "Save Delivery Date"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            {/* ==================================
                SHIPMENT HISTORY AND MAP MODAL
            ================================== */}

            {historyShipment && (

                <div className="modal-overlay">

                    <div
                        className="modal-card history-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Shipment tracking history"
                    >

                        <div className="modal-header">

                            <div>

                                <h2>Shipment Tracking History</h2>

                                <p>
                                    {historyShipment.trackingNumber}
                                </p>

                            </div>

                            <button
                                type="button"
                                className="icon-button"
                                onClick={() => {

                                    setHistoryShipment(null);

                                    setHistory([]);

                                    setHistoryError("");
                                }}
                                aria-label="Close shipment history"
                            >
                                <X size={23} />
                            </button>

                        </div>

                        <div className="section-header">

                            <StatusBadge
                                status={historyShipment.status}
                            />

                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={refreshShipments}
                                disabled={historyLoading}
                            >
                                <RefreshCw size={16} />
                                Refresh
                            </button>

                        </div>

                        {historyLoading && (

                            <div className="loading-state">
                                Loading shipment history...
                            </div>

                        )}

                        {historyError && (

                            <div className="alert alert-error">
                                {historyError}
                            </div>

                        )}

                        {!historyLoading && !historyError && (

                            <>

                                {/* LIVE MAP */}

                                <LiveMap
                                    shipment={historyShipment}
                                    history={history}
                                    connected={connected}
                                />

                                {/* STATUS TIMESTAMPS */}

                                <section className="shipment-timestamps">

                                    <h3>Shipment Timeline</h3>
                                    {historyShipment.autoProgressStartedAt && (
                                        <p className="field-hint">Includes simulated timed stages; not proof of physical delivery.</p>
                                    )}

                                    <div className="timestamp-grid">

                                        <DetailItem
                                            label="Booked At"
                                            value={formatDateTime(
                                                historyShipment.bookedAt
                                            )}
                                        />

                                        <DetailItem
                                            label="Confirmed At"
                                            value={formatDateTime(historyShipment.confirmedAt)}
                                        />
                                        <DetailItem
                                            label="Next scheduled update"
                                            value={historyShipment.autoProgressEnabled === true
                                                ? formatDateTime(historyShipment.nextStatusUpdateAt)
                                                : "Not scheduled"}
                                        />
                                        <DetailItem
                                            label="Picked Up At"
                                            value={formatDateTime(
                                                historyShipment.pickedUpAt
                                            )}
                                        />

                                        <DetailItem
                                            label="In Transit At"
                                            value={formatDateTime(
                                                historyShipment.inTransitAt
                                            )}
                                        />

                                        <DetailItem
                                            label="Out for Delivery At"
                                            value={formatDateTime(
                                                historyShipment.outForDeliveryAt
                                            )}
                                        />

                                        <DetailItem
                                            label="Delivered At"
                                            value={formatDateTime(
                                                historyShipment.deliveredAt
                                            )}
                                        />

                                        <DetailItem
                                            label="Location Updated At"
                                            value={formatDateTime(
                                                historyShipment.locationUpdatedAt
                                            )}
                                        />

                                        <DetailItem
                                            label="Expected Delivery"
                                            value={formatDate(
                                                historyShipment.expectedDeliveryDate
                                            )}
                                        />

                                        <DetailItem
                                            label="Actual Delivery"
                                            value={formatDate(
                                                historyShipment.actualDeliveryDate
                                            )}
                                        />

                                    </div>

                                </section>

                                {/* SHIPMENT HISTORY */}

                                <section className="shipment-history-section">

                                    <div className="section-header">

                                        <h3>Tracking History</h3>

                                        <span>
                                            {history.length} updates
                                        </span>

                                    </div>

                                    {history.length === 0 ? (

                                        <div className="empty-state">

                                            <History size={32} />

                                            <p>
                                                No tracking history available.
                                            </p>

                                        </div>

                                    ) : (

                                        <div className="history-timeline">

                                            {history.map((item, index) => (

                                                <div
                                                    className="history-item"
                                                    key={item.id ?? index}
                                                >

                                                    <div className="history-icon">

                                                        {item.eventType === "GPS_UPDATED" ||
                                                        item.eventType === "LOCATION_UPDATED"

                                                            ? <MapPin size={19} />

                                                            : item.eventType === "STATUS_UPDATED"

                                                                ? <Truck size={19} />

                                                                : item.eventType === "BOOKED"

                                                                    ? <Package size={19} />

                                                                    : <History size={19} />

                                                        }

                                                    </div>

                                                    <div className="history-content">

                                                        <div className="history-item-header">

                                                            <strong>

                                                                {String(
                                                                    item.eventType ||
                                                                    "UPDATE"
                                                                ).replaceAll("_", " ")}

                                                            </strong>

                                                            <span>
                                                                {formatDateTime(
                                                                    item.updatedAt
                                                                )}
                                                            </span>

                                                        </div>

                                                        <p>
                                                            {item.description ||
                                                                "Shipment updated."}
                                                        </p>

                                                        <div className="history-item-details">

                                                            {item.previousStatus &&
                                                                item.previousStatus !== item.newStatus && (

                                                                    <span>

                                                                    Previous Status: {
                                                                        formatStatus(
                                                                            item.previousStatus
                                                                        )
                                                                    }

                                                                </span>

                                                                )}

                                                            {item.newStatus && (

                                                                <StatusBadge
                                                                    status={item.newStatus}
                                                                />

                                                            )}

                                                            {item.currentLocation && (

                                                                <span>

                                                                    <MapPin size={14} />

                                                                    {item.currentLocation}

                                                                </span>

                                                            )}

                                                            {item.latitude != null &&
                                                                item.longitude != null && (

                                                                    <span>

                                                                    Coordinates: {
                                                                        Number(item.latitude)
                                                                            .toFixed(4)
                                                                    }, {
                                                                        Number(item.longitude)
                                                                            .toFixed(4)
                                                                    }

                                                                </span>

                                                                )}

                                                            {isAdmin && item.updatedBy && (

                                                                <span>
                                                                    Updated by: {item.updatedBy}
                                                                </span>

                                                            )}

                                                        </div>

                                                    </div>

                                                </div>

                                            ))}

                                        </div>

                                    )}

                                </section>

                            </>

                        )}

                        <div className="form-actions">

                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => {

                                    setHistoryShipment(null);

                                    setHistory([]);

                                    setHistoryError("");
                                }}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );
}
