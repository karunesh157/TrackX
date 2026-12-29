import { useState, useEffect } from "react";

import {
    Link,
    Navigate,
    useLocation,
    useNavigate
} from "react-router-dom";

import {
    verifyOtp,
    forgotPassword
} from "../authApi";

const OTP_VALIDITY = 300;
const RESEND_DELAY = 60;

export default function VerifyOtp() {

    const navigate = useNavigate();
    const location = useLocation();

    const email = location.state?.email;

    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [sentAt, setSentAt] = useState(
        location.state?.sentAt || Date.now()
    );

    const [now, setNow] = useState(Date.now());

    // ==========================================
    // OTP COUNTDOWN
    // ==========================================

    useEffect(() => {

        const timer = setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => clearInterval(timer);

    }, []);

    const elapsed = Math.max(
        0,
        Math.floor((now - sentAt) / 1000)
    );

    const timeLeft = Math.max(
        0,
        OTP_VALIDITY - elapsed
    );

    const resendTime = Math.max(
        0,
        RESEND_DELAY - elapsed
    );

    // ==========================================
    // FORMAT COUNTDOWN
    // ==========================================

    function formatTime(seconds) {

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            remainingSeconds
        ).padStart(2, "0")}`;
    }

    // ==========================================
    // VERIFY OTP
    // ==========================================

    async function handleVerify(e) {

        e.preventDefault();

        if (loading || resending) return;

        setError("");
        setSuccess("");

        if (!/^\d{6}$/.test(otp)) {
            setError("Please enter a valid six-digit OTP.");
            return;
        }

        if (timeLeft === 0) {
            setError("OTP has expired. Please request a new OTP.");
            return;
        }

        try {

            setLoading(true);

            const response = await verifyOtp({
                email: email,
                otp: otp
            });

            if (!response.resetToken) {
                throw new Error(
                    "Reset token was not received. Please try again."
                );
            }

            navigate("/reset-password", {
                replace: true,
                state: {
                    resetToken: response.resetToken
                }
            });

        } catch (err) {

            setError(
                err.message || "OTP verification failed."
            );

        } finally {

            setLoading(false);

        }
    }

    // ==========================================
    // RESEND OTP
    // ==========================================

    async function handleResend() {

        if (resendTime > 0 || resending || loading) {
            return;
        }

        setError("");
        setSuccess("");

        try {

            setResending(true);

            await forgotPassword({
                email: email
            });

            const newTime = Date.now();

            setSentAt(newTime);
            setNow(newTime);
            setOtp("");

            setSuccess(
                "If your account exists, a new OTP has been requested."
            );

        } catch (err) {

            setError(
                err.message || "Unable to resend OTP."
            );

        } finally {

            setResending(false);

        }
    }

    // ==========================================
    // PREVENT DIRECT ACCESS WITHOUT EMAIL
    // ==========================================

    if (!email) {
        return <Navigate to="/forgot-password" replace />;
    }

    return (

        <div className="password-reset-page">

            <div className="password-reset-card">

                <div className="password-reset-brand">
                    TrackX
                </div>

                <div className="password-reset-icon">
                    🛡️
                </div>

                <h1>Verify OTP</h1>

                <p className="password-reset-description">
                    Enter the six-digit verification code
                    requested for your email address.
                </p>

                <p className="password-reset-email">
                    <strong>{email}</strong>
                </p>

                {error && (
                    <div
                        className="password-reset-error"
                        role="alert"
                    >
                        {error}
                    </div>
                )}

                {success && (
                    <div
                        className="password-reset-success"
                        role="status"
                    >
                        {success}
                    </div>
                )}

                <form onSubmit={handleVerify}>

                    <div className="password-reset-field">

                        <label htmlFor="verification-otp">
                            Verification Code
                        </label>

                        <input
                            id="verification-otp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            className="password-reset-otp"
                            placeholder="000000"
                            maxLength={6}
                            value={otp}
                            onChange={(e) =>
                                setOtp(
                                    e.target.value
                                        .replace(/\D/g, "")
                                        .slice(0, 6)
                                )
                            }
                            disabled={loading || resending}
                            required
                        />

                    </div>

                    <div className="password-reset-timer">

                        {timeLeft > 0 ? (
                            <>
                                OTP expires in{" "}
                                <strong>
                                    {formatTime(timeLeft)}
                                </strong>
                            </>
                        ) : (
                            <span className="password-reset-expired">
                                OTP has expired
                            </span>
                        )}

                    </div>

                    <button
                        type="submit"
                        className="password-reset-button"
                        disabled={
                            loading ||
                            resending ||
                            timeLeft === 0 ||
                            otp.length !== 6
                        }
                    >
                        {loading
                            ? "Verifying..."
                            : "Verify OTP"}
                    </button>

                </form>

                <div className="password-reset-resend">

                    <p>Didn't receive the code?</p>

                    <button
                        type="button"
                        className="password-reset-resend-button"
                        onClick={handleResend}
                        disabled={
                            resendTime > 0 ||
                            resending ||
                            loading
                        }
                    >
                        {resending
                            ? "Sending..."
                            : resendTime > 0
                                ? `Resend OTP in ${resendTime}s`
                                : "Resend OTP"}
                    </button>

                </div>

                <div className="password-reset-footer">

                    <Link to="/forgot-password">
                        Change Email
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