import { useState } from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    Outlet
} from "react-router-dom";

// ==========================================
// COMPONENTS
// ==========================================

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import ProtectedRoute from "./components/ProtectedRoute";

// ==========================================
// PAGES
// ==========================================

import Dashboard from "./pages/Dashboard";
import Shipments from "./pages/Shipments";
import Tracking from "./pages/Tracking";
import BookShipment from "./pages/BookShipment";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Reports from "./pages/Reports";

// ==========================================
// PASSWORD RESET PAGES
// ==========================================

import ForgotPassword from "./pages/ForgotPassword";
import VerifyOtp from "./pages/VerifyOtp";
import ResetPassword from "./pages/ResetPassword";

// ==========================================
// AUTHENTICATION
// ==========================================

import { AuthProvider } from "./context/AuthContext";

// ==========================================
// STYLING
// ==========================================

import "./App.css";
import "./LiveTracking.css";
import "./PasswordReset.css";

// ==========================================
// DASHBOARD LAYOUT
// ==========================================

function DashboardLayout() {

    const [sidebarOpen, setSidebarOpen] =
        useState(false);

    return (

        <div className="app-layout">

            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            {sidebarOpen && (

                <div
                    className="sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                />

            )}

            <div className="main-layout">

                <Header
                    onMenuClick={() =>
                        setSidebarOpen(
                            previous => !previous
                        )
                    }
                />

                <main className="main-content">

                    <Outlet />

                </main>

                <footer className="app-footer">

                    <p>
                        © {new Date().getFullYear()} TrackX.
                        All rights reserved.
                    </p>

                </footer>

            </div>

        </div>
    );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {

    return (

        <BrowserRouter>

            <AuthProvider>

                <Routes>

                    {/* PUBLIC ROUTES */}

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    {/* FORGOT PASSWORD */}

                    <Route
                        path="/forgot-password"
                        element={<ForgotPassword />}
                    />

                    {/* VERIFY OTP */}

                    <Route
                        path="/verify-otp"
                        element={<VerifyOtp />}
                    />

                    {/* RESET PASSWORD */}

                    <Route
                        path="/reset-password"
                        element={<ResetPassword />}
                    />

                    {/* PROTECTED USER AND ADMIN ROUTES */}

                    <Route
                        element={
                            <ProtectedRoute
                                allowedRoles={[
                                    "USER",
                                    "ADMIN"
                                ]}
                            />
                        }
                    >

                        <Route
                            path="/"
                            element={<DashboardLayout />}
                        >

                            {/* DASHBOARD */}

                            <Route
                                index
                                element={<Dashboard />}
                            />

                            {/* SHIPMENTS */}

                            <Route
                                path="shipments"
                                element={<Shipments />}
                            />

                            {/* CUSTOMER BOOK SHIPMENT */}

                            <Route
                                path="book-shipment"
                                element={<BookShipment />}
                            />

                            {/* TRACK SHIPMENT */}

                            <Route
                                path="tracking"
                                element={<Tracking />}
                            />

                            {/* ADMIN ONLY ROUTES */}

                            <Route
                                element={
                                    <ProtectedRoute
                                        allowedRoles={[
                                            "ADMIN"
                                        ]}
                                    />
                                }
                            >

                                {/* ADMIN ADD SHIPMENT */}

                                <Route
                                    path="add-shipment"
                                    element={
                                        <Shipments
                                            addOnly={true}
                                        />
                                    }
                                />

                                {/* REPORTS AND ANALYTICS */}

                                <Route
                                    path="reports"
                                    element={<Reports />}
                                />

                            </Route>

                        </Route>

                    </Route>

                    {/* INVALID ROUTES */}

                    <Route
                        path="*"
                        element={
                            <Navigate
                                to="/"
                                replace
                            />
                        }
                    />

                </Routes>

            </AuthProvider>

        </BrowserRouter>
    );
}

export default App;