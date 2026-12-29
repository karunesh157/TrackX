import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Package,
    User,
    MapPin,
    Truck,
    CheckCircle,
    AlertCircle,
    ClipboardList,
    Copy,
    RefreshCw,
    ArrowRight
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { bookShipment } from "../api";

const initialForm = {
    customerPhone: "",
    sourceLocation: "",
    pickupAddress: "",
    receiverName: "",
    receiverPhone: "",
    destination: "",
    deliveryAddress: "",
    packageType: "",
    packageDescription: "",
    packageWeight: ""
};

function BookShipment() {

    const { user } = useAuth();

    const navigate = useNavigate();

    const [form, setForm] = useState({
        ...initialForm
    });

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const [bookedShipment, setBookedShipment] =
        useState(null);

    const [copied, setCopied] = useState(false);

    // ==========================================
    // HANDLE INPUT CHANGES
    // ==========================================

    function handleChange(event) {

        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));

        setError("");
    }

    // ==========================================
    // VALIDATE FORM
    // ==========================================

    function validateForm() {

        const phonePattern = /^[6-9][0-9]{9}$/;

        if (!phonePattern.test(form.customerPhone)) {

            return "Enter a valid customer mobile number.";
        }

        if (!phonePattern.test(form.receiverPhone)) {

            return "Enter a valid receiver mobile number.";
        }

        const requiredFields = [
            "sourceLocation",
            "pickupAddress",
            "receiverName",
            "destination",
            "deliveryAddress",
            "packageType"
        ];

        for (const field of requiredFields) {

            if (!form[field].trim()) {

                return "Please complete all required fields.";
            }
        }

        const weight = Number(form.packageWeight);

        if (!Number.isFinite(weight) || weight <= 0) {

            return "Package weight must be greater than zero.";
        }

        return "";
    }

    // ==========================================
    // SUBMIT BOOKING
    // ==========================================

    async function handleSubmit(event) {

        event.preventDefault();

        if (loading) return;

        setError("");

        const validationError = validateForm();

        if (validationError) {

            setError(validationError);

            return;
        }

        try {

            setLoading(true);

            const shipmentData = {

                customerPhone:
                    form.customerPhone.trim(),

                sourceLocation:
                    form.sourceLocation.trim(),

                pickupAddress:
                    form.pickupAddress.trim(),

                receiverName:
                    form.receiverName.trim(),

                receiverPhone:
                    form.receiverPhone.trim(),

                destination:
                    form.destination.trim(),

                deliveryAddress:
                    form.deliveryAddress.trim(),

                packageType:
                form.packageType,

                packageDescription:
                    form.packageDescription.trim(),

                packageWeight:
                    Number(form.packageWeight)
            };

            const response = await bookShipment(
                shipmentData
            );

            setBookedShipment(response);

            setForm({ ...initialForm });

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        } catch (err) {

            setError(
                err.message ||
                "Unable to book shipment. Please try again."
            );

        } finally {

            setLoading(false);
        }
    }

    // ==========================================
    // COPY TRACKING NUMBER
    // ==========================================

    async function copyTrackingNumber() {

        try {

            await navigator.clipboard.writeText(
                bookedShipment.trackingNumber
            );

            setCopied(true);

        } catch {

            setError(
                "Unable to copy. Please copy the tracking number manually."
            );
        }
    }

    // ==========================================
    // BOOK ANOTHER SHIPMENT
    // ==========================================

    function resetBooking() {

        setBookedShipment(null);

        setForm({ ...initialForm });

        setError("");

        setCopied(false);
    }

    // ==========================================
    // BOOKING SUCCESS PAGE
    // ==========================================

    if (bookedShipment) {

        return (

            <div className="booking-page">

                <div className="booking-success-card">

                    <div className="booking-success-icon">

                        <CheckCircle size={55} />

                    </div>

                    <h1>Shipment Booked Successfully!</h1>

                    <p>
                        Your shipment request has been received.
                        Keep your tracking number for future updates.
                    </p>

                    <div className="booking-tracking-box">

                        <span>Tracking Number</span>

                        <strong>
                            {bookedShipment.trackingNumber}
                        </strong>

                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={copyTrackingNumber}
                        >

                            <Copy size={16} />

                            {copied ? "Copied!" : "Copy Number"}

                        </button>

                    </div>

                    {error && (

                        <div className="alert alert-error">

                            <AlertCircle size={18} />

                            {error}

                        </div>
                    )}

                    <div className="booking-summary-grid">

                        <div>

                            <span>Customer</span>

                            <strong>
                                {bookedShipment.customerName}
                            </strong>

                        </div>

                        <div>

                            <span>Shipment ID</span>

                            <strong>
                                #{bookedShipment.id}
                            </strong>

                        </div>

                        <div>

                            <span>Source</span>

                            <strong>
                                {bookedShipment.sourceLocation}
                            </strong>

                        </div>

                        <div>

                            <span>Destination</span>

                            <strong>
                                {bookedShipment.destination}
                            </strong>

                        </div>

                        <div>

                            <span>Package Weight</span>

                            <strong>
                                {bookedShipment.packageWeight} kg
                            </strong>

                        </div>

                        <div>

                            <span>Status</span>

                            <strong className="status-badge status-pending">
                                Pending
                            </strong>

                        </div>

                        <div>

                            <span>Shipment Date</span>

                            <strong>
                                {bookedShipment.shipmentDate}
                            </strong>

                        </div>

                        <div>

                            <span>Expected Delivery</span>

                            <strong>
                                {bookedShipment.expectedDeliveryDate ||
                                    "Awaiting confirmation"}
                            </strong>

                        </div>

                    </div>

                    <div className="booking-info">

                        <Truck size={22} />

                        <p>
                            Our shipment management team will
                            assign a courier partner and confirm
                            your expected delivery date.
                        </p>

                    </div>

                    <div className="booking-success-actions">

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => navigate("/shipments")}
                        >

                            <Package size={18} />

                            View My Shipments

                            <ArrowRight size={16} />

                        </button>

                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={resetBooking}
                        >

                            Book Another Shipment

                        </button>

                    </div>

                </div>

            </div>
        );
    }

    // ==========================================
    // MAIN BOOKING FORM
    // ==========================================

    return (

        <div className="booking-page">

            <div className="page-heading">

                <div>

                    <h1>Book a Shipment</h1>

                    <p>
                        Enter your parcel, pickup and delivery
                        information to create a new shipment.
                    </p>

                </div>

            </div>

            {error && (

                <div
                    className="alert alert-error"
                    role="alert"
                >

                    <AlertCircle size={20} />

                    {error}

                </div>

            )}

            <form
                className="booking-form"
                onSubmit={handleSubmit}
            >

                {/* CUSTOMER INFORMATION */}

                <section className="booking-section">

                    <div className="booking-section-heading">

                        <div className="booking-section-icon">

                            <User size={23} />

                        </div>

                        <div>

                            <h2>Customer Information</h2>

                            <p>
                                Your registered account details
                            </p>

                        </div>

                    </div>

                    <div className="booking-form-grid">

                        <div className="form-group">

                            <label>Full Name</label>

                            <input
                                type="text"
                                value={user?.name || ""}
                                readOnly
                            />

                        </div>

                        <div className="form-group">

                            <label>Email Address</label>

                            <input
                                type="email"
                                value={user?.email || ""}
                                readOnly
                            />

                        </div>

                        <div className="form-group">

                            <label htmlFor="customerPhone">
                                Mobile Number *
                            </label>

                            <input
                                id="customerPhone"
                                type="tel"
                                name="customerPhone"
                                value={form.customerPhone}
                                onChange={handleChange}
                                placeholder="Enter 10-digit mobile number"
                                maxLength={10}
                                pattern="[6-9][0-9]{9}"
                                required
                            />

                        </div>

                    </div>

                </section>

                {/* PICKUP INFORMATION */}

                <section className="booking-section">

                    <div className="booking-section-heading">

                        <div className="booking-section-icon">

                            <MapPin size={23} />

                        </div>

                        <div>

                            <h2>Pickup Information</h2>

                            <p>
                                Where should the parcel be collected?
                            </p>

                        </div>

                    </div>

                    <div className="booking-form-grid">

                        <div className="form-group">

                            <label htmlFor="sourceLocation">
                                Source City *
                            </label>

                            <input
                                id="sourceLocation"
                                type="text"
                                name="sourceLocation"
                                value={form.sourceLocation}
                                onChange={handleChange}
                                placeholder="e.g. Pune"
                                maxLength={100}
                                required
                            />

                        </div>

                        <div className="form-group booking-full-width">

                            <label htmlFor="pickupAddress">
                                Complete Pickup Address *
                            </label>

                            <textarea
                                id="pickupAddress"
                                name="pickupAddress"
                                value={form.pickupAddress}
                                onChange={handleChange}
                                placeholder="House number, street, area and PIN code"
                                rows={3}
                                maxLength={255}
                                required
                            />

                        </div>

                    </div>

                </section>

                {/* RECEIVER INFORMATION */}

                <section className="booking-section">

                    <div className="booking-section-heading">

                        <div className="booking-section-icon">

                            <Truck size={23} />

                        </div>

                        <div>

                            <h2>Receiver & Delivery Information</h2>

                            <p>
                                Enter the recipient and delivery address
                            </p>

                        </div>

                    </div>

                    <div className="booking-form-grid">

                        <div className="form-group">

                            <label htmlFor="receiverName">
                                Receiver Name *
                            </label>

                            <input
                                id="receiverName"
                                type="text"
                                name="receiverName"
                                value={form.receiverName}
                                onChange={handleChange}
                                placeholder="Enter receiver full name"
                                maxLength={100}
                                required
                            />

                        </div>

                        <div className="form-group">

                            <label htmlFor="receiverPhone">
                                Receiver Mobile Number *
                            </label>

                            <input
                                id="receiverPhone"
                                type="tel"
                                name="receiverPhone"
                                value={form.receiverPhone}
                                onChange={handleChange}
                                placeholder="Enter receiver mobile number"
                                maxLength={10}
                                pattern="[6-9][0-9]{9}"
                                required
                            />

                        </div>

                        <div className="form-group">

                            <label htmlFor="destination">
                                Destination City *
                            </label>

                            <input
                                id="destination"
                                type="text"
                                name="destination"
                                value={form.destination}
                                onChange={handleChange}
                                placeholder="e.g. Mumbai"
                                maxLength={100}
                                required
                            />

                        </div>

                        <div className="form-group booking-full-width">

                            <label htmlFor="deliveryAddress">
                                Complete Delivery Address *
                            </label>

                            <textarea
                                id="deliveryAddress"
                                name="deliveryAddress"
                                value={form.deliveryAddress}
                                onChange={handleChange}
                                placeholder="House number, street, area and PIN code"
                                rows={3}
                                maxLength={255}
                                required
                            />

                        </div>

                    </div>

                </section>

                {/* PACKAGE INFORMATION */}

                <section className="booking-section">

                    <div className="booking-section-heading">

                        <div className="booking-section-icon">

                            <Package size={23} />

                        </div>

                        <div>

                            <h2>Package Information</h2>

                            <p>
                                Provide information about your parcel
                            </p>

                        </div>

                    </div>

                    <div className="booking-form-grid">

                        <div className="form-group">

                            <label htmlFor="packageType">
                                Package Type *
                            </label>

                            <select
                                id="packageType"
                                name="packageType"
                                value={form.packageType}
                                onChange={handleChange}
                                required
                            >

                                <option value="">
                                    Select package type
                                </option>

                                <option value="Documents">
                                    Documents
                                </option>

                                <option value="Electronics">
                                    Electronics
                                </option>

                                <option value="Clothing">
                                    Clothing
                                </option>

                                <option value="Books">
                                    Books
                                </option>

                                <option value="Household Items">
                                    Household Items
                                </option>

                                <option value="Other">
                                    Other
                                </option>

                            </select>

                        </div>

                        <div className="form-group">

                            <label htmlFor="packageWeight">
                                Package Weight (kg) *
                            </label>

                            <input
                                id="packageWeight"
                                type="number"
                                name="packageWeight"
                                value={form.packageWeight}
                                onChange={handleChange}
                                placeholder="e.g. 2.5"
                                min="0.01"
                                step="0.01"
                                required
                            />

                        </div>

                        <div className="form-group booking-full-width">

                            <label htmlFor="packageDescription">
                                Package Description
                            </label>

                            <textarea
                                id="packageDescription"
                                name="packageDescription"
                                value={form.packageDescription}
                                onChange={handleChange}
                                placeholder="Describe the package contents"
                                rows={4}
                                maxLength={1000}
                            />

                            <small>
                                {form.packageDescription.length}/1000 characters
                            </small>

                        </div>

                    </div>

                </section>

                {/* BOOKING INFORMATION */}

                <div className="booking-info">

                    <ClipboardList size={24} />

                    <div>

                        <strong>Before you submit</strong>

                        <p>
                            Your tracking number will be generated
                            automatically. The courier partner and
                            expected delivery date will be assigned
                            by the shipment management team.
                        </p>

                    </div>

                </div>

                {/* FORM BUTTONS */}

                <div className="booking-form-actions">

                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={loading}
                        onClick={() => {

                            setForm({ ...initialForm });

                            setError("");

                        }}
                    >

                        <RefreshCw size={18} />

                        Reset Form

                    </button>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                    >

                        {loading ? (

                            <>

                                <RefreshCw
                                    size={18}
                                    className="spinning"
                                />

                                Booking Shipment...

                            </>

                        ) : (

                            <>

                                <Package size={18} />

                                Book Shipment

                            </>

                        )}

                    </button>

                </div>

            </form>

        </div>
    );
}

export default BookShipment;