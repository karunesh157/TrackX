
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({
                                           children,
                                           allowedRoles
                                       }) {

    const { user, isAuthenticated } = useAuth();

    const location = useLocation();

    // Check whether user is logged in
    if (!isAuthenticated) {

        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
    }

    // Check role permissions
    if (
        allowedRoles &&
        !allowedRoles.includes(user?.role)
    ) {

        return <Navigate to="/" replace />;
    }

    // Allow access to protected page
    return children ?? <Outlet />;
}
