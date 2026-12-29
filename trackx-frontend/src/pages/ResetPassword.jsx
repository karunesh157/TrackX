import { useState } from "react";

import {
    Link,
    Navigate,
    useLocation,
    useNavigate
} from "react-router-dom";

import { resetPassword } from "../authApi";

export default function ResetPassword() {

    const navigate = useNavigate();
    const location = useLocation();

    const resetToken = location.state?.resetToken;

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    // ==========================================
    // PASSWORD STRENGTH
    // ==========================================

    const passwordRules = {
        minLength: newPassword.length >= 8,
        uppercase: /[A-Z]/.test(newPassword),
        lowercase: /[a-z]/.test(newPassword),
        number: /\d/.test(newPassword),
        special: /[^A-Za-z0-9\s]/.test(newPassword)
    };

    const strength = Object.values(passwordRules)
        .filter(Boolean).length;

    const strengthLabel =
        strength <= 2
            ? "Weak"
            : strength <= 4
                ? "Medium"
                : "Strong";

    // ==========================================
    // RESET PASSWORD
    // ==========================================

    async function handleSubmit(e) {

        e.preventDefault();

        if (loading || success) return;

        setError("");

        if (!newPassword || !confirmPassword) {
            setError("Please fill in both password fields.");
            return;
        }

        if (newPassword.length < 8) {
            setError(
                "Password must contain at least 8 characters."
            );
            return;
        }

        if (new TextEncoder().encode(newPassword).length > 72) {
            setError("Password must not exceed 72 bytes.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {

            setLoading(true);

            await resetPassword({
                resetToken: resetToken,
                newPassword: newPassword,
                confirmPassword: confirmPassword
            });

            setSuccess(true);
            setNewPassword("");
            setConfirmPassword("");

        } catch (err) {

            setError(
                err.message ||
                "Unable to reset password. Please try again."
            );

        } finally {

            setLoading(false);

        }
    }

    // ==========================================
    // PREVENT ACCESS WITHOUT RESET TOKEN
    // ==========================================

    if (!resetToken && !success) {
        return <Navigate to="/forgot-password" replace />;
    }

    // ==========================================
    // SUCCESS PAGE
    // ==========================================

    if (success) {

        return (

            <div className="password-reset-page">

                <div className="password-reset-card">

                    <div className="password-reset-brand">
                        TrackX
                    </div>

                    <div className="password-reset-icon">
                        ✅
                    </div>

                    <h1>Password Reset Successful!</h1>

                    <p className="password-reset-description">
                        Your password has been updated successfully.
                        You can now log in using your new password.
                    </p>

                    <button
                        type="button"
                        className="password-reset-button"
                        onClick={() =>
                            navigate("/login", {
                                replace: true
                            })
                        }
                    >
                        Back to Login
                    </button>

                </div>

            </div>

        );
    }

    // ==========================================
    // RESET PASSWORD FORM
    // ==========================================

    return (

        <div className="password-reset-page">

            <div className="password-reset-card">

                <div className="password-reset-brand">
                    TrackX
                </div>

                <div className="password-reset-icon">
                    🔑
                </div>

                <h1>Reset Password</h1>

                <p className="password-reset-description">
                    Create a new password to secure your
                    TrackX account.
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

                    {/* NEW PASSWORD */}

                    <div className="password-reset-field">

                        <label htmlFor="new-password">
                            New Password
                        </label>

                        <div className="password-reset-input-wrapper">

                            <input
                                id="new-password"
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={(e) =>
                                    setNewPassword(e.target.value)
                                }
                                autoComplete="new-password"
                                disabled={loading}
                                required
                            />

                            <button
                                type="button"
                                className="password-reset-toggle"
                                onClick={() =>
                                    setShowPassword(!showPassword)
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>

                        </div>

                    </div>

                    {/* PASSWORD STRENGTH */}

                    {newPassword && (

                        <div className="password-reset-strength">

                            <div className="password-reset-strength-bar">

                                <div
                                    className={
                                        `password-strength-fill ${
                                            strengthLabel.toLowerCase()
                                        }`
                                    }
                                    style={{
                                        width: `${strength * 20}%`
                                    }}
                                />

                            </div>

                            <p>
                                Password strength:{" "}
                                <strong>{strengthLabel}</strong>
                            </p>

                        </div>

                    )}

                    {/* PASSWORD REQUIREMENTS */}

                    <div className="password-reset-rules">

                        <p>Password recommendations:</p>

                        <div className={
                                 passwordRules.minLength
                                     ? "rule-valid"
                                     : "rule-invalid"
                             }>
                            {passwordRules.minLength ? "✓" : "○"}
                            {" "}At least 8 characters (required)
                        </div>

                        <div className={
                                 passwordRules.uppercase
                                     ? "rule-valid"
                                     : "rule-invalid"
                             }>
                            {passwordRules.uppercase ? "✓" : "○"}
                            {" "}One uppercase letter
                        </div>

                        <div className={
                                 passwordRules.lowercase
                                     ? "rule-valid"
                                     : "rule-invalid"
                             }>
                            {passwordRules.lowercase ? "✓" : "○"}
                            {" "}One lowercase letter
                        </div>

                        <div className={
                                 passwordRules.number
                                     ? "rule-valid"
                                     : "rule-invalid"
                             }>
                            {passwordRules.number ? "✓" : "○"}
                            {" "}One number
                        </div>

                        <div className={
                                 passwordRules.special
                                     ? "rule-valid"
                                     : "rule-invalid"
                             }>
                            {passwordRules.special ? "✓" : "○"}
                            {" "}One special character
                        </div>

                    </div>

                    {/* CONFIRM PASSWORD */}

                    <div className="password-reset-field">

                        <label htmlFor="confirm-password">
                            Confirm Password
                        </label>

                        <div className="password-reset-input-wrapper">

                            <input
                                id="confirm-password"
                                type={
                                    showConfirmPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                autoComplete="new-password"
                                disabled={loading}
                                required
                            />

                            <button
                                type="button"
                                className="password-reset-toggle"
                                onClick={() =>
                                    setShowConfirmPassword(
                                        !showConfirmPassword
                                    )
                                }
                                aria-label={
                                    showConfirmPassword
                                        ? "Hide confirm password"
                                        : "Show confirm password"
                                }
                            >
                                {showConfirmPassword
                                    ? "Hide"
                                    : "Show"}
                            </button>

                        </div>

                    </div>

                    {confirmPassword && (

                        <p className={
                               newPassword === confirmPassword
                                   ? "rule-valid"
                                   : "rule-invalid"
                           }>
                            {newPassword === confirmPassword
                                ? "✓ Passwords match"
                                : "Passwords do not match"}
                        </p>

                    )}

                    {/* SUBMIT BUTTON */}

                    <button
                        type="submit"
                        className="password-reset-button"
                        disabled={
                            loading ||
                            newPassword.length < 8 ||
                            newPassword !== confirmPassword
                        }
                    >
                        {loading
                            ? "Resetting Password..."
                            : "Reset Password"}
                    </button>

                </form>

                <div className="password-reset-footer">

                    <Link to="/forgot-password">
                        Request New OTP
                    </Link>

                    <span> | </span>

                    <Link to="/login">
                        Back to Login
                    </Link>

                </div>

            </div>

        </div>

    );
}