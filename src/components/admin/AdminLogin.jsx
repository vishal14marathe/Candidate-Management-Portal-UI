import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import axiosInstance from "../../api/axiosInstance";

const AdminLogin = () => {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await axiosInstance.post("/api/auth/login", form);

            if (response.status === 200) {
                const { token, email, role } = response.data;


                // Store the token and user details in localStorage
                localStorage.setItem("token", token);
                localStorage.setItem("role", role);

                toast.success("Login successful! Redirecting to dashboard...");
                setTimeout(() => navigate("/admin/dashboard"), 1000);
            } else {
                toast.error(response.data.message || "Invalid credentials");
                setError(response.data.message || "Invalid credentials");
            }
        } catch (err) {
            toast.error("Login failed. Please try again.");
            setError(err.response?.data?.message || "Something went wrong");
        }

        setLoading(false);
        // console.log("Login response:", response);
    };

    return (
        <div className="d-flex align-items-center justify-content-center vh-100 bg-light">
            <div className="card shadow p-4" style={{ width: "380px" }}>
                <h2 className="text-center mb-4">Admin Login</h2>

                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label">Email</label>
                        <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            className="form-control"
                            required
                            placeholder="admin@example.com"
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Password</label>
                        <input
                            type="password"
                            name="password"
                            value={form.password}
                            onChange={handleChange}
                            className="form-control"
                            required
                            placeholder="Enter password"
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary w-100"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Checking...
                            </>
                        ) : (
                            "Login"
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AdminLogin;
