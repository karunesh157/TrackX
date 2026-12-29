import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import {
    Truck,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    AlertCircle,
    LoaderCircle
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Login() {

    const { login, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // ==========================================
    // HANDLE INPUT CHANGE
    // ==========================================

    function handleChange(e) {

        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));

        setError("");
    }

    // ==========================================
    // HANDLE LOGIN
    // ==========================================

    async function handleSubmit(e) {

        e.preventDefault();

        if (loading) return;

        setError("");
        setLoading(true);

        try {

            await login({
                email: form.email.trim(),
                password: form.password
            });

            navigate("/", { replace: true });

        } catch (err) {

            setError(err.message || "Login failed");

        } finally {

            setLoading(false);

        }
    }

    // ==========================================
    // REDIRECT AUTHENTICATED USER
    // ==========================================

    if (isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    return (

        <div className="auth-page">

            {/* BRAND PANEL */}

            <div className="auth-brand-panel">

                <div className="auth-brand">

                    <Truck size={36} />

                    <span>TrackX</span>

                </div>

                <div className="auth-brand-content">

                    <h1>
                        Logistics made simple.
                    </h1>

                    <p>
                        Manage shipments, monitor deliveries
                        and track your logistics operations
                        from one powerful dashboard.
                    </p>

                    <div className="auth-features">

                        <span>
                            Real-time shipment management
                        </span>

                        <span>
                            Secure role-based access
                        </span>

                        <span>
                            Centralized logistics dashboard
                        </span>

                    </div>

                </div>

                <div className="auth-brand-footer">

                    TrackX Logistics Management System

                </div>

            </div>

            {/* LOGIN FORM PANEL */}

            <div className="auth-form-panel">

                <div className="auth-card">

                    <div className="auth-heading">

                        <h2>Welcome back</h2>

                        <p>Sign in to your TrackX account.</p>

                    </div>

                    {/* ERROR MESSAGE */}

                    {error && (

                        <div className="auth-error" role="alert">

                            <AlertCircle size={18} />

                            <span>{error}</span>

                        </div>

                    )}

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                    >

                        {/* EMAIL FIELD */}

                        <div className="auth-field">

                            <label htmlFor="email">
                                Email address
                            </label>

                            <div className="auth-input-wrapper">

                                <Mail size={19} />

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    placeholder="Enter your email"
                                    value={form.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                    maxLength={255}
                                    disabled={loading}
                                />

                            </div>

                        </div>

                        {/* PASSWORD FIELD */}

                        <div className="auth-field">

                            <label htmlFor="password">
                                Password
                            </label>

                            <div className="auth-input-wrapper">

                                <Lock size={19} />

                                <input
                                    id="password"
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="password"
                                    placeholder="Enter your password"
                                    value={form.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    required
                                    maxLength={72}
                                    disabled={loading}
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    onClick={() =>
                                        setShowPassword(prev => !prev)
                                    }
                                >
                                    {showPassword
                                        ? <EyeOff size={19} />
                                        : <Eye size={19} />
                                    }
                                </button>

                            </div>

                            {/* FORGOT PASSWORD LINK */}

                            <div className="auth-forgot-password">

                                <Link
                                    to="/forgot-password"
                                    className="forgot-password-link"
                                >
                                    Forgot Password?
                                </Link>

                            </div>

                        </div>

                        {/* LOGIN BUTTON */}

                        <button
                            type="submit"
                            className="auth-submit"
                            disabled={loading}
                        >

                            {loading ? (

                                <>

                                    <LoaderCircle
                                        size={20}
                                        className="auth-spinner"
                                    />

                                    Signing in...

                                </>

                            ) : (

                                <>

                                    Sign In

                                    <ArrowRight size={20} />

                                </>

                            )}

                        </button>

                    </form>

                    {/* REGISTER LINK */}

                    <div className="auth-switch">

                        Don't have an account?{" "}

                        <Link to="/register">

                            Create account

                        </Link>

                    </div>

                    {/* SECURITY NOTE */}

                    <div className="auth-security-note">

                        <Lock size={14} />

                        Secure authentication with JWT

                    </div>

                </div>

            </div>

        </div>

    );
}