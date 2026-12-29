import { NavLink, useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    Package,
    PackagePlus,
    MapPin,
    BarChart3,
    Truck,
    LogOut,
    X,
    User,
    ShieldCheck,
    ClipboardList
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Sidebar({ isOpen, onClose }) {

    const { user, isAdmin, logout } = useAuth();

    const navigate = useNavigate();

    // ==========================================
    // NAVIGATION ITEMS
    // ==========================================

    const menuItems = [

        {
            name: "Dashboard",
            path: "/",
            icon: LayoutDashboard,
            roles: ["ADMIN", "USER"]
        },

        {
            name: isAdmin ? "Shipments" : "My Shipments",
            path: "/shipments",
            icon: Package,
            roles: ["ADMIN", "USER"]
        },

        {
            name: "Book Shipment",
            path: "/book-shipment",
            icon: ClipboardList,
            roles: ["ADMIN", "USER"]
        },

        {
            name: "Add Shipment",
            path: "/add-shipment",
            icon: PackagePlus,
            roles: ["ADMIN"]
        },

        {
            name: "Tracking",
            path: "/tracking",
            icon: MapPin,
            roles: ["ADMIN", "USER"]
        },

        {
            name: "Reports",
            path: "/reports",
            icon: BarChart3,
            roles: ["ADMIN"]
        }

    ];

    const currentRole = isAdmin ? "ADMIN" : "USER";

    const filteredMenu = menuItems.filter(item =>
        item.roles.includes(currentRole)
    );

    // ==========================================
    // LOGOUT
    // ==========================================

    async function handleLogout() {

        await logout();

        onClose?.();

        navigate("/login", {
            replace: true
        });
    }

    // ==========================================
    // SIDEBAR UI
    // ==========================================

    return (

        <aside className={`sidebar ${isOpen ? "open" : ""}`}>

            {/* BRAND */}

            <div className="sidebar-brand">

                <div className="brand-icon">

                    <Truck size={27} />

                </div>

                <div className="brand-text">

                    <h2>TrackX</h2>

                    <span>Shipment Management</span>

                </div>

                <button
                    type="button"
                    className="sidebar-close"
                    onClick={onClose}
                    aria-label="Close sidebar"
                >

                    <X size={22} />

                </button>

            </div>

            {/* LOGGED-IN USER */}

            <div className="sidebar-user">

                <div className="sidebar-user-avatar">

                    {isAdmin ? (

                        <ShieldCheck size={24} />

                    ) : (

                        <User size={24} />

                    )}

                </div>

                <div className="sidebar-user-info">

                    <strong>
                        {user?.name || "TrackX User"}
                    </strong>

                    <span className="sidebar-user-email">

                        {user?.email || ""}

                    </span>

                    <span
                        className={`sidebar-role ${
                            isAdmin
                                ? "admin-role"
                                : "user-role"
                        }`}
                    >

                        {currentRole}

                    </span>

                </div>

            </div>

            {/* NAVIGATION */}

            <div className="sidebar-section-title">

                MAIN MENU

            </div>

            <nav className="sidebar-nav">

                {filteredMenu.map(item => {

                    const Icon = item.icon;

                    return (

                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            onClick={() => onClose?.()}
                            className={({ isActive }) =>
                                `nav-item ${
                                    isActive ? "active" : ""
                                }`
                            }
                        >

                            <Icon size={20} />

                            <span>{item.name}</span>

                        </NavLink>

                    );
                })}

            </nav>

            {/* SIDEBAR FOOTER */}

            <div className="sidebar-footer">

                <button
                    type="button"
                    className="sidebar-logout"
                    onClick={handleLogout}
                >

                    <LogOut size={20} />

                    <span>Logout</span>

                </button>

                <div className="sidebar-version">

                    TrackX V2.0

                </div>

            </div>

        </aside>
    );
}

export default Sidebar;