import { getToken, logoutUser } from "./authApi";

// ==========================================
// BACKEND API URL
// ==========================================

const API_URL = "/api/shipments";

// ==========================================
// COMMON API REQUEST FUNCTION
// ==========================================

async function request(endpoint = "", options = {}) {

    const token = getToken();

    const headers = {
        Accept: "application/json",

        ...(options.body
            ? { "Content-Type": "application/json" }
            : {}),

        ...(options.headers || {}),

        ...(token
            ? { Authorization: `Bearer ${token}` }
            : {})
    };

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,
            headers
        }
    );

    // ======================================
    // UNAUTHORIZED
    // ======================================

    if (response.status === 401) {

        logoutUser();

        window.location.href = "/login";

        throw new Error(
            "Session expired. Please login again."
        );
    }

    // ======================================
    // FORBIDDEN
    // ======================================

    if (response.status === 403) {

        throw new Error(
            "You do not have permission to perform this action."
        );
    }

    // ======================================
    // ERROR RESPONSE
    // ======================================

    if (!response.ok) {

        let message =
            `Request failed with status ${response.status}`;

        const errorText = await response.text();

        if (errorText) {

            try {

                const errorData = JSON.parse(errorText);

                message =
                    errorData.message ||
                    errorData.detail ||
                    errorData.error ||
                    message;

            } catch {

                message = errorText;
            }
        }

        throw new Error(message);
    }

    // ======================================
    // EMPTY RESPONSE
    // ======================================

    if (response.status === 204) {

        return null;
    }

    // ======================================
    // SUCCESS RESPONSE
    // ======================================

    const contentType =
        response.headers.get("content-type");

    if (contentType?.includes("application/json")) {

        return response.json();
    }

    return response.text();
}

// ==========================================
// GET ALL SHIPMENTS
// ==========================================

export function getShipments(signal) {

    return request("", {
        method: "GET",
        signal
    });
}

// ==========================================
// GET PAGINATED SHIPMENTS
// ==========================================

export function getPaginatedShipments(
    page = 0,
    size = 5,
    search = "",
    status = "ALL",
    sortBy = "id",
    direction = "desc",
    signal
) {

    const params = new URLSearchParams({
        page: String(page),
        size: String(size),
        search,
        status,
        sortBy,
        direction
    });

    return request(
        `/paginated?${params.toString()}`,
        {
            method: "GET",
            signal
        }
    );
}

// ==========================================
// GET SHIPMENT BY ID
// ==========================================

export function getShipmentById(id, signal) {

    return request(`/${id}`, {
        method: "GET",
        signal
    });
}

// ==========================================
// ADMIN ADD SHIPMENT
// ==========================================

export function addShipment(shipmentData) {

    return request("", {
        method: "POST",
        body: JSON.stringify(shipmentData)
    });
}

// ==========================================
// UPDATE SHIPMENT
// ==========================================

export function updateShipment(id, shipmentData) {

    return request(`/${id}`, {
        method: "PUT",
        body: JSON.stringify(shipmentData)
    });
}

// ==========================================
// DELETE SHIPMENT
// ==========================================

export function deleteShipment(id) {

    return request(`/${id}`, {
        method: "DELETE"
    });
}

// ==========================================
// GET CUSTOMER SHIPMENTS
// ==========================================

export function getMyShipments(signal) {

    return request("/my", {
        method: "GET",
        signal
    });
}

// ==========================================
// CUSTOMER BOOK SHIPMENT
// ==========================================

export function bookShipment(bookingData) {

    return request("/book", {
        method: "POST",
        body: JSON.stringify(bookingData)
    });
}

// ==========================================
// TRACK SHIPMENT BY TRACKING NUMBER
// ==========================================

export function trackShipment(
    trackingNumber,
    signal
) {

    const number = encodeURIComponent(
        trackingNumber.trim().toUpperCase()
    );

    return request(`/track/${number}`, {
        method: "GET",
        signal
    });
}

// ==========================================
// UPDATE SHIPMENT STATUS
// ==========================================

export function updateStatus(id, status) {

    return request(`/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
            status
        })
    });
}

// ==========================================
// UPDATE MANUAL LOCATION
// ==========================================

export function updateLocation(
    id,
    currentLocation
) {

    return request(`/${id}/location`, {
        method: "PATCH",
        body: JSON.stringify({
            currentLocation
        })
    });
}

// ==========================================
// UPDATE LIVE GPS LOCATION
// ==========================================

export function updateLiveLocation(
    id,
    latitude,
    longitude,
    currentLocation = "",
    remarks = ""
) {

    if (
        latitude == null ||
        longitude == null ||
        String(latitude).trim() === "" ||
        String(longitude).trim() === ""
    ) {

        throw new Error(
            "Latitude and longitude are required."
        );
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    // Validate latitude

    if (
        !Number.isFinite(lat) ||
        lat < -90 ||
        lat > 90
    ) {

        throw new Error(
            "Latitude must be between -90 and 90."
        );
    }

    // Validate longitude

    if (
        !Number.isFinite(lng) ||
        lng < -180 ||
        lng > 180
    ) {

        throw new Error(
            "Longitude must be between -180 and 180."
        );
    }

    return request(`/${id}/live-location`, {
        method: "PATCH",

        body: JSON.stringify({
            latitude: lat,
            longitude: lng,
            currentLocation,
            remarks
        })
    });
}

// ==========================================
// UPDATE ACTUAL DELIVERY DATE
// ==========================================

export function updateActualDeliveryDate(
    id,
    actualDeliveryDate
) {

    return request(`/${id}/actual-delivery`, {
        method: "PATCH",

        body: JSON.stringify({
            actualDeliveryDate
        })
    });
}

// ==========================================
// GET SHIPMENT HISTORY BY ID
// ==========================================

export function getShipmentHistory(
    id,
    signal
) {

    return request(`/${id}/history`, {
        method: "GET",
        signal
    });
}

// ==========================================
// GET HISTORY BY TRACKING NUMBER
// ==========================================

export function getTrackingHistory(
    trackingNumber,
    signal
) {

    const number = encodeURIComponent(
        trackingNumber.trim().toUpperCase()
    );

    return request(
        `/track/${number}/history`,
        {
            method: "GET",
            signal
        }
    );
}