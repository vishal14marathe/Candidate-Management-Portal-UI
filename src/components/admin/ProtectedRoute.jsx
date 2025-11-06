import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children }) => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (token && role === "ROLE_ADMIN") {
        return children;
    } else {
        return <Navigate to="/admin/login" replace />;
    }
};

export default ProtectedRoute;
