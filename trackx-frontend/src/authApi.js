
const AUTH_URL = `${import.meta.env.VITE_API_URL || ""}/api/auth`;

// ==========================================
// COMMON AUTHENTICATION REQUEST
// ==========================================

async function authRequest(endpoint, data) {
    const response = await fetch(`${AUTH_URL}/${endpoint}`, {
        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(data)
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message ||
            result.detail ||
            `Request failed (${response.status})`
        );
    }

    return result;
}

// ==========================================
// REGISTER USER
// ==========================================

export function registerUser(data) {
    return authRequest("register", data);
}

// ==========================================
// LOGIN USER
// ==========================================

export function loginUser(data) {
    return authRequest("login", data);
}

// ==========================================
// FORGOT PASSWORD - SEND OTP
// ==========================================

export function forgotPassword(data) {
    return authRequest("forgot-password", data);
}

// ==========================================
// VERIFY OTP
// ==========================================

export function verifyOtp(data) {
    return authRequest("verify-otp", data);
}

// ==========================================
// RESET PASSWORD
// ==========================================

export function resetPassword(data) {
    return authRequest("reset-password", data);
}

// ==========================================
// SAVE AUTHENTICATION DETAILS
// ==========================================

export function saveAuth(data) {
    sessionStorage.setItem(
        "trackx_auth",
        JSON.stringify(data)
    );
}

// ==========================================
// GET AUTHENTICATION DETAILS
// ==========================================

export function getAuth() {
    try {
        return JSON.parse(
            sessionStorage.getItem("trackx_auth")
        );
    } catch {
        sessionStorage.removeItem("trackx_auth");
        return null;
    }
}

// ==========================================
// GET JWT TOKEN
// ==========================================

export function getToken() {
    return getAuth()?.token || null;
}

// ==========================================
// GET USER ROLE
// ==========================================

export function getRole() {
    return getAuth()?.role || null;
}

// ==========================================
// CHECK LOGIN STATUS
// ==========================================

export function isAuthenticated() {
    return Boolean(getToken());
}

// ==========================================
// CHECK ADMIN ROLE
// ==========================================

export function isAdmin() {
    return getRole() === "ADMIN";
}

// ==========================================
// CHECK USER ROLE
// ==========================================

export function isUser() {
    return getRole() === "USER";
}

// ==========================================
// CHECK DELIVERY AGENT ROLE
// ==========================================

export function isDeliveryAgent() {
    return getRole() === "DELIVERY_AGENT";
}

// ==========================================
// LOGOUT USER
// ==========================================

export function logoutUser() {
    sessionStorage.removeItem("trackx_auth");
}
