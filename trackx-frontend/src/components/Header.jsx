
import { useLocation } from "react-router-dom";

import {
    Menu,
    CalendarDays,
    ShieldCheck,
    UserCircle
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Header({ onMenuClick }) {

    const location = useLocation();

    const { user, isAdmin } = useAuth();

    const pageTitles = {
        "/": "Dashboard",
        "/shipments": "Shipments",
        "/add-shipment": "Add Shipment",
        "/tracking": "Shipment Tracking",
        "/reports": "Reports and Analytics"
    };

    const pageTitle =
        pageTitles[location.pathname] || "TrackX";

    const currentDate = new Date().toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );

    return (

        <header className="header">

            {/* Left Section */}

            <div className="header-left">

                <button
                    type="button"
                    className="menu-toggle"
                    onClick={onMenuClick}
                    aria-label="Open sidebar"
                >
                    <Menu size={24} />
                </button>

                <div className="header-title">

                    <h1>{pageTitle}</h1>

                    <p>
                        TrackX Logistics Management System
                    </p>

                </div>

            </div>

            {/* Right Section */}

            <div className="header-right">

                {/* Current Date */}

                <div className="header-date">

                    <CalendarDays size={18} />

                    <span>{currentDate}</span>

                </div>

                {/* User Profile */}

                <div className="header-profile">

                    <div className="header-avatar">

                        {user?.name
                            ? user.name.charAt(0).toUpperCase()
                            : <UserCircle size={24} />
                        }

                    </div>

                    <div className="header-user-info">

                        <strong>
                            {user?.name || "User"}
                        </strong>

                        <span className="header-user-email">
                            {user?.email}
                        </span>

                        <span
                            className={`header-role ${
                                isAdmin
                                    ? "admin-role"
                                    : "user-role"
                            }`}
                        >

                            {isAdmin
                                ? <ShieldCheck size={13} />
                                : <UserCircle size={13} />
                            }

                            {isAdmin
                                ? "Administrator"
                                : "User"
                            }

                        </span>

                    </div>

                </div>

            </div>

        </header>

    );
}
