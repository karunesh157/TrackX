import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { forgotPassword } from "../authApi";

export default function ForgotPassword() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // ==========================================
    // SEND OTP
    // ==========================================

    async function handleSubmit(e) {

        e.preventDefault();

        if (loading) return;

        setError("");

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {
            setError("Please enter your email address.");
            return;
        }

        try {

            setLoading(true);

            await forgotPassword({
                email: normalizedEmail
            });

            navigate("/verify-otp", {
                state: {
                    email: normalizedEmail,
                    sentAt: Date.now()
                }
            });

        } catch (err) {

            setError(
                err.message || "Unable to send OTP. Please try again."
            );

        } finally {

            setLoading(false);

        }
    }

    return (

        <div className="password-reset-page">

            <div className="password-reset-card">

                <div className="password-reset-brand">
                    TrackX
                </div>

                <div className="password-reset-icon">
                    🔐
                </div>

                <h1>Forgot Password?</h1>

                <p className="password-reset-description">
                    Enter your registered email address.
                    If an account exists, we will send you
                    a verification code to reset your password.
                </p>

                {error && (
                    <div
                        className="password-reset-error"
                        role="alert"
                    >
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="password-reset-field">

                        <label htmlFor="reset-email">
                            Email Address
                        </label>

                        <input
                            id="reset-email"
                            type="email"
                            placeholder="Enter your email address"
                            value={email}
                            onChange={(e) =>
                                setEmail(e.target.value)
                            }
                            autoComplete="email"
                            disabled={loading}
                            required
                        />

                    </div>

                    <button
                        type="submit"
                        className="password-reset-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Sending OTP..."
                            : "Send Verification Code"}
                    </button>

                </form>

                <div className="password-reset-footer">

                    Remember your password?{" "}

                    <Link to="/login">
                        Back to Login
                    </Link>

                </div>

            </div>

        </div>

    );
}