import { useEffect, useMemo } from "react";

import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    Polyline,
    useMap
} from "react-leaflet";

import L from "leaflet";

import {
    MapPin,
    Truck,
    Navigation,
    Clock,
    PackageCheck,
    Map
} from "lucide-react";

import "leaflet/dist/leaflet.css";

// ==========================================
// DEFAULT MAP LOCATION — INDIA
// ==========================================

const DEFAULT_CENTER = [20.5937, 78.9629];

// ==========================================
// CUSTOM MAP MARKERS
// ==========================================

function createMarker(color, symbol) {

    return L.divIcon({

        className: "trackx-map-marker",

        html: `
            <div style="
                width: 38px;
                height: 38px;
                background: ${color};
                border: 3px solid white;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 19px;
                box-shadow: 0 3px 10px rgba(0,0,0,0.3);
            ">
                ${symbol}
            </div>
        `,

        iconSize: [38, 38],

        iconAnchor: [19, 19],

        popupAnchor: [0, -20]
    });
}

const sourceIcon = createMarker(
    "#16a34a",
    "📦"
);

const currentIcon = createMarker(
    "#2563eb",
    "🚚"
);

const destinationIcon = createMarker(
    "#dc2626",
    "📍"
);

const historyIcon = createMarker(
    "#64748b",
    "•"
);

const deliveredIcon = createMarker(
    "#16a34a",
    "✓"
);

// ==========================================
// VALIDATE COORDINATES
// ==========================================

function getCoordinates(latitude, longitude) {

    if (
        latitude == null ||
        longitude == null ||
        String(latitude).trim() === "" ||
        String(longitude).trim() === ""
    ) {

        return null;
    }

    const lat = Number(latitude);

    const lng = Number(longitude);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
    ) {

        return null;
    }

    return [lat, lng];
}

// ==========================================
// FORMAT DATE AND TIME
// ==========================================

function formatDateTime(value) {

    if (!value) {

        return "Not available";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {

        return "Not available";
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

// ==========================================
// AUTOMATIC MAP POSITION
// ==========================================

function MapUpdater({ positions }) {

    const map = useMap();

    useEffect(() => {

        if (positions.length === 0) {

            map.setView(DEFAULT_CENTER, 5);

            return;
        }

        if (positions.length === 1) {

            map.setView(positions[0], 13);

            return;
        }

        const bounds =
            L.latLngBounds(positions);

        map.fitBounds(bounds, {

            padding: [45, 45],

            maxZoom: 14
        });

    }, [map, positions]);

    return null;
}

// ==========================================
// LIVE MAP COMPONENT
// ==========================================

export default function LiveMap({

                                    shipment,

                                    history = [],

                                    connected = false

                                }) {

    // ======================================
    // SOURCE LOCATION
    // ======================================

    const sourcePosition = useMemo(() => {

        return getCoordinates(

            shipment?.sourceLatitude,

            shipment?.sourceLongitude
        );

    }, [

        shipment?.sourceLatitude,

        shipment?.sourceLongitude
    ]);

    // ======================================
    // CURRENT LOCATION
    // ======================================

    const currentPosition = useMemo(() => {

        return getCoordinates(

            shipment?.latitude,

            shipment?.longitude
        );

    }, [

        shipment?.latitude,

        shipment?.longitude
    ]);

    // ======================================
    // DESTINATION LOCATION
    // ======================================

    const destinationPosition = useMemo(() => {

        return getCoordinates(

            shipment?.destinationLatitude,

            shipment?.destinationLongitude
        );

    }, [

        shipment?.destinationLatitude,

        shipment?.destinationLongitude
    ]);

    // ======================================
    // SHIPMENT MOVEMENT HISTORY
    // ======================================

    const movementHistory = useMemo(() => {

        if (!Array.isArray(history)) {

            return [];
        }

        return [...history]

            .filter(item =>

                getCoordinates(
                    item.latitude,
                    item.longitude
                ) !== null
            )

            .sort((a, b) => {

                const timeA =
                    new Date(a.updatedAt).getTime();

                const timeB =
                    new Date(b.updatedAt).getTime();

                return (
                    (timeA || 0) - (timeB || 0)
                ) || (
                    Number(a.id || 0) -
                    Number(b.id || 0)
                );
            })

            .map(item => ({

                ...item,

                position: getCoordinates(
                    item.latitude,
                    item.longitude
                )
            }));

    }, [history]);

    // ======================================
    // BUILD RECORDED MOVEMENT PATH
    // ======================================

    const routePositions = useMemo(() => {

        const positions = [];

        function addPosition(position) {

            if (!position) {

                return;
            }

            const previous =
                positions[positions.length - 1];

            if (
                !previous ||
                previous[0] !== position[0] ||
                previous[1] !== position[1]
            ) {

                positions.push(position);
            }
        }

        movementHistory.forEach(item => {

            addPosition(item.position);
        });

        addPosition(currentPosition);

        return positions;

    }, [

        movementHistory,

        currentPosition
    ]);

    // ======================================
    // ALL MAP POSITIONS
    // ======================================

    const allPositions = useMemo(() => {

        return [

            sourcePosition,

            currentPosition,

            destinationPosition,

            ...routePositions

        ].filter(Boolean);

    }, [

        sourcePosition,

        currentPosition,

        destinationPosition,

        routePositions
    ]);

    const isDelivered =
        shipment?.status === "DELIVERED";

    const hasCoordinates =
        allPositions.length > 0;

    if (!shipment) {

        return null;
    }

    // ======================================
    // MAP UI
    // ======================================

    return (

        <section className="live-map-card">

            {/* MAP HEADER */}

            <div className="live-map-header">

                <div className="live-map-heading">

                    <Map size={24} />

                    <div>

                        <h2>
                            Live Shipment Tracking
                        </h2>

                        <p>
                            View shipment location and movement
                        </p>

                    </div>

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

                    <span className="connection-dot" />

                    {connected
                        ? "Live Connected"
                        : "Offline"}

                </div>

            </div>

            {/* MAP CONTAINER */}

            <div className="live-map-container">

                <MapContainer

                    center={
                        currentPosition ||
                        sourcePosition ||
                        destinationPosition ||
                        DEFAULT_CENTER
                    }

                    zoom={hasCoordinates ? 12 : 5}

                    scrollWheelZoom={true}

                    style={{

                        height: "420px",

                        width: "100%",

                        borderRadius: "12px",

                        zIndex: 0
                    }}
                >

                    {/* OPENSTREETMAP TILES */}

                    <TileLayer

                        attribution={
                            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        }

                        url={
                            "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                        }

                        maxZoom={19}
                    />

                    {/* AUTO UPDATE MAP VIEW */}

                    <MapUpdater
                        positions={allPositions}
                    />

                    {/* SOURCE MARKER */}

                    {sourcePosition && (

                        <Marker

                            position={sourcePosition}

                            icon={sourceIcon}
                        >

                            <Popup>

                                <strong>
                                    Pickup Location
                                </strong>

                                <br />

                                {shipment.sourceLocation ||
                                    "Not available"}

                                <br />

                                {shipment.pickupAddress || ""}

                            </Popup>

                        </Marker>

                    )}

                    {/* DESTINATION MARKER */}

                    {destinationPosition && (

                        <Marker

                            position={destinationPosition}

                            icon={destinationIcon}
                        >

                            <Popup>

                                <strong>
                                    Delivery Destination
                                </strong>

                                <br />

                                {shipment.destination ||
                                    "Not available"}

                                <br />

                                {shipment.deliveryAddress || ""}

                            </Popup>

                        </Marker>

                    )}

                    {/* RECORDED MOVEMENT PATH */}

                    {routePositions.length > 1 && (

                        <Polyline

                            positions={routePositions}

                            pathOptions={{

                                color: "#2563eb",

                                weight: 4,

                                opacity: 0.85
                            }}
                        />

                    )}

                    {/* MOVEMENT HISTORY MARKERS */}

                    {movementHistory.map((item, index) => (

                        <Marker

                            key={
                                item.id ??
                                `history-${index}`
                            }

                            position={item.position}

                            icon={historyIcon}
                        >

                            <Popup>

                                <strong>
                                    Recorded Location
                                </strong>

                                <br />

                                {item.currentLocation ||
                                    "Coordinates recorded"}

                                <br />

                                Status: {

                                item.newStatus
                                    ?.replaceAll("_", " ") ||
                                "Not available"
                            }

                                <br />

                                {formatDateTime(
                                    item.updatedAt
                                )}

                                <br />

                                {item.description || ""}

                            </Popup>

                        </Marker>

                    ))}

                    {/* CURRENT SHIPMENT MARKER */}

                    {currentPosition && (

                        <Marker

                            position={currentPosition}

                            icon={
                                isDelivered
                                    ? deliveredIcon
                                    : currentIcon
                            }

                            zIndexOffset={1000}
                        >

                            <Popup>

                                <strong>

                                    {isDelivered
                                        ? "Shipment Delivered"
                                        : "Current Shipment Location"}

                                </strong>

                                <br />

                                {shipment.currentLocation ||
                                    "Location reported"}

                                <br />

                                Tracking: {

                                shipment.trackingNumber
                            }

                                <br />

                                Latitude: {

                                currentPosition[0]
                                    .toFixed(6)
                            }

                                <br />

                                Longitude: {

                                currentPosition[1]
                                    .toFixed(6)
                            }

                                <br />

                                Last updated: {

                                formatDateTime(
                                    shipment.locationUpdatedAt
                                )
                            }

                            </Popup>

                        </Marker>

                    )}

                </MapContainer>

            </div>

            {/* NO GPS COORDINATES MESSAGE */}

            {!currentPosition && (

                <div className="map-location-notice">

                    <Navigation size={18} />

                    <span>
                        Current GPS coordinates are not
                        available yet. The map will update
                        when location coordinates are recorded.
                    </span>

                </div>

            )}

            {/* MAP LEGEND */}

            <div className="live-map-legend">

                <div className="map-legend-item">

                    <span
                        className="map-legend-dot"
                        style={{
                            background: "#16a34a"
                        }}
                    />

                    Pickup Location

                </div>

                <div className="map-legend-item">

                    <span
                        className="map-legend-dot"
                        style={{
                            background: "#2563eb"
                        }}
                    />

                    Current Location

                </div>

                <div className="map-legend-item">

                    <span
                        className="map-legend-dot"
                        style={{
                            background: "#dc2626"
                        }}
                    />

                    Destination

                </div>

                <div className="map-legend-item">

                    <span
                        className="map-legend-dot"
                        style={{
                            background: "#64748b"
                        }}
                    />

                    Previous Location

                </div>

            </div>

            {/* LOCATION INFORMATION */}

            <div className="live-map-details">

                <div className="live-map-detail">

                    <MapPin size={20} />

                    <div>

                        <span>Pickup Location</span>

                        <strong>

                            {shipment.sourceLocation ||
                                "Not available"}

                        </strong>

                    </div>

                </div>

                <div className="live-map-detail">

                    {isDelivered
                        ? <PackageCheck size={20} />
                        : <Truck size={20} />}

                    <div>

                        <span>Current Location</span>

                        <strong>

                            {shipment.currentLocation ||
                                "Not available"}

                        </strong>

                    </div>

                </div>

                <div className="live-map-detail">

                    <Navigation size={20} />

                    <div>

                        <span>Destination</span>

                        <strong>

                            {shipment.destination ||
                                "Not available"}

                        </strong>

                    </div>

                </div>

                <div className="live-map-detail">

                    <Clock size={20} />

                    <div>

                        <span>Location Last Updated</span>

                        <strong>

                            {formatDateTime(
                                shipment.locationUpdatedAt
                            )}

                        </strong>

                    </div>

                </div>

            </div>

            {/* GPS COORDINATES */}

            {currentPosition && (

                <div className="live-map-coordinates">

                    <span>

                        Latitude: {

                        currentPosition[0].toFixed(6)
                    }

                    </span>

                    <span>

                        Longitude: {

                        currentPosition[1].toFixed(6)
                    }

                    </span>

                </div>

            )}

        </section>
    );
}