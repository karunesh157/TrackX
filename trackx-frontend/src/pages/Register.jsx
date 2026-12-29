
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import {
    Truck,
    User,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    AlertCircle,
    LoaderCircle
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Register() {

    const { register, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    function handleChange(e) {

        const { name, value } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));

        setError("");
    }

    async function handleSubmit(e) {

        e.preventDefault();

        if (loading) return;

        setError("");

        if (form.name.trim().length < 2) {
            setError("Name must contain at least 2 characters.");
            return;
        }

        if (form.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (new TextEncoder().encode(form.password).length > 72) {
            setError("Password must not exceed 72 bytes.");
            return;
        }

        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {

            await register({
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password
            });

            navigate("/", { replace: true });

        } catch (err) {

            setError(err.message || "Registration failed.");

        } finally {

            setLoading(false);
        }
    }

    if (isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    return (

        <div className="auth-page">

            <div className="auth-brand-panel">

                <div className="auth-brand">
                    <Truck size={36} />
                    <span>TrackX</span>
                </div>

                <div className="auth-brand-content">

                    <h1>
                        Start your logistics journey.
                    </h1>

                    <p>
                        Create your TrackX account and manage
                        shipments, deliveries and logistics
                        operations from one centralized platform.
                    </p>

                    <div className="auth-features">
                        <span>Easy shipment management</span>
                        <span>Centralized dashboard</span>
                        <span>Role-based access control</span>
                    </div>

                </div>

                <div className="auth-brand-footer">
                    TrackX Logistics Management System
                </div>

            </div>

            <div className="auth-form-panel">

                <div className="auth-card">

                    <div className="auth-heading">
                        <h2>Create account</h2>
                        <p>Get started with TrackX today.</p>
                    </div>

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

                        {/* Full Name */}

                        <div className="auth-field">

                            <label htmlFor="name">
                                Full name
                            </label>

                            <div className="auth-input-wrapper">

                                <User size={19} />

                                <input
                                    id="name"
                                    type="text"
                                    name="name"
                                    placeholder="Enter your full name"
                                    value={form.name}
                                    onChange={handleChange}
                                    autoComplete="name"
                                    minLength={2}
                                    maxLength={100}
                                    required
                                    disabled={loading}
                                />

                            </div>

                        </div>

                        {/* Email */}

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
                                    maxLength={255}
                                    required
                                    disabled={loading}
                                />

                            </div>

                        </div>

                        {/* Password */}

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
                                    placeholder="Create a password"
                                    value={form.password}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={72}
                                    required
                                    disabled={loading}
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    aria-label={
                                        showPassword
                                            ? "Hide passwords"
                                            : "Show passwords"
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

                            <small className="auth-hint">
                                Minimum 8 characters.
                            </small>

                        </div>

                        {/* Confirm Password */}

                        <div className="auth-field">

                            <label htmlFor="confirmPassword">
                                Confirm password
                            </label>

                            <div className="auth-input-wrapper">

                                <Lock size={19} />

                                <input
                                    id="confirmPassword"
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="confirmPassword"
                                    placeholder="Confirm your password"
                                    value={form.confirmPassword}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    maxLength={72}
                                    required
                                    disabled={loading}
                                />

                            </div>

                        </div>

                        {/* Register Button */}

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

                                    Creating account...
                                </>
                            ) : (
                                <>
                                    Create Account
                                    <ArrowRight size={20} />
                                </>
                            )}

                        </button>

                    </form>

                    <div className="auth-switch">

                        Already have an account?{" "}

                        <Link to="/login">
                            Sign in
                        </Link>

                    </div>

                    <div className="auth-security-note">
                        <Lock size={14} />
                        Protected with JWT authentication
                    </div>

                </div>

            </div>

        </div>
    );
}
