
import { getToken, logoutUser } from "./authApi";

// ==========================================
// REPORTS API URL
// ==========================================

const API_URL = `${import.meta.env.VITE_API_URL || ""}/api/reports`;

// ==========================================
// GET SHIPMENT REPORT
// ==========================================

export async function getReports(
    startDate = "",
    endDate = "",
    signal
) {
    const token = getToken();

    const params = new URLSearchParams();

    if (startDate) {
        params.append("startDate", startDate);
    }

    if (endDate) {
        params.append("endDate", endDate);
    }

    const query = params.toString();

    const url = query
        ? `${API_URL}?${query}`
        : API_URL;

    // ======================================
    // SEND API REQUEST
    // ======================================

    const response = await fetch(url, {
        method: "GET",

        headers: {
            Accept: "application/json",

            ...(token
                ? {
                    Authorization: `Bearer ${token}`
                }
                : {})
        },

        signal
    });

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
            "Only administrators can access reports."
        );
    }

    // ======================================
    // ERROR HANDLING
    // ======================================

    if (!response.ok) {
        let message =
            `Failed to load reports (${response.status})`;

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
    // SUCCESS RESPONSE
    // ======================================

    return response.json();
}
