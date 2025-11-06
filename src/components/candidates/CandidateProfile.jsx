import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";

function CandidateProfile() {
    const navigate = useNavigate();
    const [isEditing, setIsEditing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [accountDeleted, setAccountDeleted] = useState(false);
    const [candidateData, setCandidateData] = useState({
        id: null,
        name: "",
        age: "",
        email: "",
        mobile: "",
        qualification: "",
        location: "",
        occupationStatus: "",
        // For display we store data URLs (data:<mime>;base64,<data>)
        resume: null,
        resumeFilename: null,
        resumeContentType: null,
        idProof: null,
        idProofFilename: null,
        idProofContentType: null,
        identityProofNumber: ""
    });
    const formatDate = (isoStr) => {
        if (!isoStr) return "";
        try {
            return new Date(isoStr).toISOString().split('T')[0];
        } catch (e) {
            return "";
        }
    };

    // Handle redirect when account is deleted
    useEffect(() => {
        if (accountDeleted) {
            console.log("Account deleted - redirecting to login in 2 seconds");
            const timer = setTimeout(() => {
                navigate("/candidate/login", { replace: true });
            }, 2000);
            
            return () => clearTimeout(timer);
        }
    }, [accountDeleted, navigate]);

    // Periodic account validation check - runs every 3 seconds
    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token || accountDeleted) return;

        // Function to check if account still exists
        const checkAccountStatus = async () => {
            try {
                // Lightweight check - just verify the token is still valid
                await axiosInstance.get("/api/candidates/profile");
            } catch (err) {
                // If 401/403, account was deleted
                if (err.response?.status === 401 || err.response?.status === 403 || err.response?.status === 404) {
                    console.log("Account no longer accessible - setting deleted flag");
                    setAccountDeleted(true);
                    setMessage("Your account has been deleted by admin. Redirecting to login...");
                    setIsLoading(false);
                }
            }
        };

        // Check immediately on mount, then every 3 seconds
        const intervalId = setInterval(checkAccountStatus, 3000);

        // Cleanup on unmount
        return () => clearInterval(intervalId);
    }, [accountDeleted]);

    // Check authentication and load data on component mount
    useEffect(() => {
        // Use JWT token stored in localStorage (backend integration)
        const token = localStorage.getItem("token");
        if (!token) {
            setMessage("Please login first");
            setTimeout(() => navigate("/candidate/login"), 1200);
            return;
        }

        // Fetch profile asynchronously inside effect
        const fetchProfile = async () => {
            setIsLoading(true);
            try {
                const resp = await axiosInstance.get("/api/candidates/profile");
                const profile = resp.data;

                // Convert raw base64 from backend into data URLs for display
                const resumeDataUrl = profile.resumeBase64 && profile.resumeContentType
                    ? `data:${profile.resumeContentType};base64,${profile.resumeBase64}`
                    : null;

                const idProofDataUrl = profile.idProofBase64 && profile.idProofContentType
                    ? `data:${profile.idProofContentType};base64,${profile.idProofBase64}`
                    : null;

                setCandidateData({
                    id: profile.id || null,
                    name: profile.fullName || "",
                    age: profile.age || "",
                    email: profile.email || "",
                    mobile: profile.mobileNumber || "",
                    qualification: profile.qualification || "",
                    location: profile.location || "",
                    occupationStatus: profile.occupationStatus || "",
                    registrationDate: profile.createdAt ? formatDate(profile.createdAt) : "",
                    identityProofNumber: profile.identityProofNumber || "",
                    resume: resumeDataUrl,
                    resumeFilename: profile.resumeFilename || null,
                    resumeContentType: profile.resumeContentType || null,
                    idProof: idProofDataUrl,
                    idProofFilename: profile.idProofFilename || null,
                    idProofContentType: profile.idProofContentType || null
                });
            } catch (err) {
                console.error("Failed to load profile from server", err);
                setIsLoading(false);
                
                // Handle different error scenarios
                if (err.response?.status === 401 || err.response?.status === 403) {
                    // Account deleted or unauthorized - redirect handled by interceptor
                    setAccountDeleted(true);
                    setMessage("Your account has been deleted. Redirecting to login...");
                    // Interceptor will handle the redirect
                } else if (err.response?.status === 404) {
                    // Profile not found
                    setAccountDeleted(true);
                    setMessage("Profile not found. Your account may have been deleted.");
                    localStorage.removeItem("token");
                    localStorage.removeItem("role");
                    setTimeout(() => navigate("/candidate/login"), 2000);
                } else {
                    // Other errors
                    setMessage(err.response?.data?.message || err.message || "Failed to load profile");
                }
                return;
            } finally {
                setIsLoading(false);
            }
        };

        fetchProfile();
    }, [navigate]);

    // Handle input changes for editing
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setCandidateData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle file uploads - convert to Base64 like registration page
    const handleFileChange = (e) => {
        const { name, files } = e.target;
        if (files && files[0]) {
            const file = files[0];
            if (file.size > 5 * 1024 * 1024) {
                setMessage("File size must be less than 5MB");
                return;
            }

            const reader = new FileReader();
            reader.onloadend = () => {
                // store as data URL for display
                setCandidateData(prev => ({
                    ...prev,
                    [name]: reader.result,
                    // store filename and content type for later upload
                    ...(name === 'resume' ? { resumeFilename: file.name, resumeContentType: file.type } : {}),
                    ...(name === 'idProof' ? { idProofFilename: file.name, idProofContentType: file.type } : {})
                }));
                setMessage(`${file.name} selected successfully!`);
            };
            reader.readAsDataURL(file);
        }
    };

    // Handle profile update (send to backend)
    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage("");

        // Client-side comprehensive validation
        const errors = [];
        if (!candidateData.name || candidateData.name.trim().length < 3) errors.push("Name must be at least 3 characters long");
        if (/\d/.test(candidateData.name || '')) errors.push("Name should not contain numbers");

        const age = parseInt(candidateData.age);
        if (!age || isNaN(age) || age < 18 || age > 99) errors.push("Age must be between 18 and 99");

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!candidateData.email || !emailRegex.test(candidateData.email)) errors.push("Please enter a valid email address");

        if (!candidateData.mobile || candidateData.mobile.length !== 10 || isNaN(candidateData.mobile)) errors.push("Mobile number must be exactly 10 digits");

        if (!candidateData.qualification || candidateData.qualification.trim() === "") errors.push("Qualification is required");
        if (!candidateData.location || candidateData.location.trim() === "") errors.push("Location is required");
        if (!candidateData.occupationStatus || candidateData.occupationStatus.trim() === "") errors.push("Occupation status is required");

        if (errors.length > 0) {
            setMessage(errors.join(' | '));
            setIsLoading(false);
            return;
        }

        try {
            // Build payload expected by backend
            const payload = {
                fullName: candidateData.name.trim(),
                age: parseInt(candidateData.age),
                email: candidateData.email.trim().toLowerCase(),
                mobileNumber: candidateData.mobile.trim(),
                qualification: candidateData.qualification,
                location: candidateData.location.trim(),
                occupationStatus: candidateData.occupationStatus
            };

            // Helper to strip data URL prefix
            const stripDataUrl = (dataUrl) => {
                if (!dataUrl) return null;
                if (typeof dataUrl === 'string' && dataUrl.startsWith('data:')) {
                    return dataUrl.split(',')[1];
                }
                return null;
            };

            // Attach resume if new or present
            const resumeBase64 = stripDataUrl(candidateData.resume);
            if (resumeBase64) {
                payload.resumeBase64 = resumeBase64;
                payload.resumeFilename = candidateData.resumeFilename || 'resume.pdf';
                payload.resumeContentType = candidateData.resumeContentType || 'application/pdf';
            }

            // Attach id proof if new or present
            const idProofBase64 = stripDataUrl(candidateData.idProof);
            if (idProofBase64) {
                payload.idProofBase64 = idProofBase64;
                payload.idProofFilename = candidateData.idProofFilename || 'id_proof.pdf';
                payload.idProofContentType = candidateData.idProofContentType || 'application/pdf';
            }

            // Send update request to backend
            const resp = await axiosInstance.put('/api/candidates/profile', payload);
            const updated = resp.data;

            // Update local state (convert backend raw base64 to data URLs for display)
            const resumeDataUrl = updated.resumeBase64 && updated.resumeContentType
                ? `data:${updated.resumeContentType};base64,${updated.resumeBase64}`
                : candidateData.resume;

            const idProofDataUrl = updated.idProofBase64 && updated.idProofContentType
                ? `data:${updated.idProofContentType};base64,${updated.idProofBase64}`
                : candidateData.idProof;

            setCandidateData(prev => ({
                ...prev,
                id: updated.id || prev.id,
                name: updated.fullName || prev.name,
                age: updated.age || prev.age,
                email: updated.email || prev.email,
                mobile: updated.mobileNumber || prev.mobile,
                qualification: updated.qualification || prev.qualification,
                location: updated.location || prev.location,
                occupationStatus: updated.occupationStatus || prev.occupationStatus,
                identityProofNumber: updated.identityProofNumber || prev.identityProofNumber,
                registrationDate: updated.createdAt ? formatDate(updated.createdAt) : prev.registrationDate,
                resume: resumeDataUrl,
                resumeFilename: updated.resumeFilename || prev.resumeFilename,
                resumeContentType: updated.resumeContentType || prev.resumeContentType,
                idProof: idProofDataUrl,
                idProofFilename: updated.idProofFilename || prev.idProofFilename,
                idProofContentType: updated.idProofContentType || prev.idProofContentType
            }));

            setMessage('Profile updated successfully!');
            setIsEditing(false);
        } catch (err) {
            console.error('Profile update failed', err);
            setMessage(err.response?.data?.message || err.message || 'Failed to update profile.');
        } finally {
            setIsLoading(false);
        }
    };

    // Handle logout (clear JWT token)
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        navigate("/candidate/login");
    };

    // Check if file is Base64 string and get file info
    const getFileInfo = (fileData) => {
        if (!fileData) return null;

        if (typeof fileData === 'string' && fileData.startsWith('data:')) {
            // It's a Base64 string
            const matches = fileData.match(/^data:(.+);base64,/);
            if (matches) {
                const mimeType = matches[1];
                const base64Data = fileData.split(',')[1];
                const fileSize = Math.round((base64Data.length * 3) / 4); // Approximate size

                return {
                    type: mimeType,
                    size: fileSize,
                    isBase64: true,
                    name: `document.${mimeType.split('/')[1] || 'file'}`
                };
            }
        }

        // If it's already an object with file info
        return fileData;
    };

    // Format file size
    const formatFileSize = (bytes) => {
        if (!bytes) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    // Download file
    const handleDownloadFile = (fileData, fileName) => {
        if (!fileData) return;

        if (fileData.startsWith('data:')) {
            // Base64 download
            const link = document.createElement('a');
            link.href = fileData;
            link.download = fileName || 'document';
            link.click();
        }
    };

    // Show account deleted message if account was deleted
    if (accountDeleted) {
        return (
            <div className="container mt-5">
                <div className="row justify-content-center">
                    <div className="col-md-6">
                        <div className="alert alert-warning text-center" role="alert">
                            <i className="bi bi-exclamation-triangle-fill me-2" style={{ fontSize: '2rem' }}></i>
                            <h4 className="alert-heading mt-3">Account Deleted</h4>
                            <p className="mb-0">{message || "Your account has been deleted by the administrator."}</p>
                            <hr />
                            <p className="mb-0">Redirecting to login page...</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!candidateData.email && isLoading) {
        return (
            <div className="container mt-4">
                <div className="text-center">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-2">Loading profile...</p>
                </div>
            </div>
        );
    }

    const resumeInfo = getFileInfo(candidateData.resume);
    const idProofInfo = getFileInfo(candidateData.idProof);

    return (
        <div className="d-flex min-vh-100" style={{ backgroundColor: '#f8f9fa' }}>
            {/* Sidebar Navigation */}
            <div className="sidebar" style={{
                width: '280px',
                backgroundColor: '#ffffff',
                boxShadow: '2px 0 10px rgba(0,0,0,0.1)',
                position: 'fixed',
                height: '100vh',
                overflowY: 'auto'
            }}>
                <div className="p-4 border-bottom">
                    <h5 className="text-primary fw-bold mb-0">Candidate Portal</h5>
                </div>

                <nav className="p-3">
                    <ul className="nav flex-column">
                        <li className="nav-item mb-2">
                            <a className="nav-link active d-flex align-items-center p-3 rounded"
                                style={{ backgroundColor: '#e3f2fd', color: '#1976d2' }}>
                                <i className="bi bi-grid me-3" style={{ fontSize: '1.2rem' }}></i>
                                Dashboard
                            </a>
                        </li>
                        {/* Left nav simplified: only Dashboard as requested */}
                    </ul>
                </nav>

                <div className="mt-auto p-3 border-top">
                    <button
                        className="btn btn-outline-danger w-100"
                        onClick={handleLogout}
                    >
                        <i className="bi bi-box-arrow-right me-2"></i>
                        Logout
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="main-content" style={{ marginLeft: '280px', width: 'calc(100% - 280px)' }}>
                {/* Header */}
                <div className="bg-white border-bottom p-4">
                    <div className="d-flex justify-content-between align-items-center">
                        <div>
                            <h3 className="fw-bold text-dark mb-1">Welcome, {candidateData.name?.split(' ')[0] || 'Candidate'}</h3>
                            <p className="text-muted mb-0">{new Date().toLocaleDateString('en-US', {
                                weekday: 'short',
                                day: '2-digit',
                                month: 'long',
                                year: 'numeric'
                            })}</p>
                        </div>
                        <div className="d-flex align-items-center">
                            <div className="search-box me-3">
                                <div className="input-group">
                                    <span className="input-group-text bg-light border-0">
                                        <i className="bi bi-search text-muted"></i>
                                    </span>
                                    <input type="text" className="form-control border-0 bg-light" placeholder="Search" />
                                </div>
                            </div>
                            <div className="notification-icon me-3">
                                <i className="bi bi-bell text-muted" style={{ fontSize: '1.2rem' }}></i>
                            </div>
                            <div className="profile-avatar">
                                <div className="rounded-circle bg-primary d-flex align-items-center justify-content-center"
                                    style={{ width: '40px', height: '40px' }}>
                                    <span className="text-white fw-bold">
                                        {candidateData.name ?
                                            candidateData.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                                            : 'NA'
                                        }
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Message Alert */}
                {message && (
                    <div className="p-4">
                        <div className={`alert ${message.includes("success") ? "alert-success" : message.includes("selected") ? "alert-info" : "alert-danger"} alert-dismissible fade show`}>
                            {message}
                            <button
                                type="button"
                                className="btn-close"
                                onClick={() => setMessage("")}
                            ></button>
                        </div>
                    </div>
                )}

                {/* Profile Content */}
                <div className="p-4">
                    <div className="row">
                        <div className="col-lg-8">
                            <div className="card border-0 shadow-sm">
                                <div className="card-body p-4">
                                    {/* Profile Header */}
                                    <div className="d-flex align-items-center justify-content-between mb-4">
                                        <div className="d-flex align-items-center">
                                            <div className="profile-image me-3">
                                                <div className="rounded-circle bg-gradient d-flex align-items-center justify-content-center"
                                                    style={{
                                                        width: '80px',
                                                        height: '80px',
                                                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                                                    }}>
                                                    <span className="text-white fw-bold" style={{ fontSize: '2rem' }}>
                                                        {candidateData.name ?
                                                            candidateData.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                                                            : 'NA'
                                                        }
                                                    </span>
                                                </div>
                                            </div>
                                            <div>
                                                <h4 className="fw-bold mb-1">{candidateData.name || "Candidate Name"}</h4>
                                                <p className="text-muted mb-0">{candidateData.email || "email@example.com"}</p>
                                                {candidateData.registrationDate && (
                                                    <small className="text-muted">Registered on: {candidateData.registrationDate}</small>
                                                )}
                                            </div>
                                        </div>
                                        <button
                                            className="btn btn-primary"
                                            onClick={() => setIsEditing(!isEditing)}
                                        >
                                            <i className="bi bi-pencil me-2"></i>
                                            {isEditing ? 'Cancel' : 'Edit'}
                                        </button>
                                    </div>

                                    <form onSubmit={handleSaveProfile}>
                                        <div className="row g-4">
                                            {/* Full Name */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Full Name</label>
                                                <input
                                                    type="text"
                                                    name="name"
                                                    className="form-control form-control-lg bg-light border-0"
                                                    placeholder="Your First Name"
                                                    value={candidateData.name || ""}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                    style={{ backgroundColor: '#f8f9fa !important' }}
                                                />
                                            </div>

                                            {/* Age */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Age</label>
                                                <input
                                                    type="number"
                                                    name="age"
                                                    className="form-control form-control-lg bg-light border-0"
                                                    placeholder="Your Age"
                                                    value={candidateData.age || ""}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                    min="18"
                                                    max="65"
                                                />
                                            </div>

                                            {/* Email (Non-editable) */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Email Address</label>
                                                <input
                                                    type="email"
                                                    className="form-control form-control-lg bg-light border-0"
                                                    value={candidateData.email || ""}
                                                    disabled
                                                    style={{ backgroundColor: '#e9ecef !important' }}
                                                />
                                            </div>

                                            {/* Identity Proof Number */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Identity Proof Number</label>
                                                <input
                                                    type="text"
                                                    name="identityProofNumber"
                                                    className="form-control form-control-lg bg-light border-0"
                                                    placeholder="Identity proof number"
                                                    value={candidateData.identityProofNumber || ""}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                />
                                            </div>

                                            {/* Mobile */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Mobile</label>
                                                <input
                                                    type="text"
                                                    name="mobile"
                                                    className="form-control form-control-lg bg-light border-0"
                                                    placeholder="Your Mobile Number"
                                                    value={candidateData.mobile || ""}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                />
                                            </div>

                                            {/* Qualification */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Qualification</label>
                                                <select
                                                    name="qualification"
                                                    className="form-select form-select-lg bg-light border-0"
                                                    value={candidateData.qualification || ""}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                >
                                                    <option value="">Select Qualification</option>
                                                    <option value="10th">10th</option>
                                                    <option value="12th">12th</option>
                                                    <option value="Graduate">Graduate</option>
                                                    <option value="Postgraduate">Postgraduate</option>
                                                </select>
                                            </div>

                                            {/* Location (writable) */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Location</label>
                                                <input
                                                    type="text"
                                                    name="location"
                                                    className="form-control form-control-lg bg-light border-0"
                                                    placeholder="City or State"
                                                    value={candidateData.location || ""}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                />
                                            </div>

                                            {/* Occupation Status: show actual stored status when not editing; editable select when editing */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Occupation Status</label>
                                                {isEditing ? (
                                                    <select
                                                        name="occupationStatus"
                                                        className="form-select form-select-lg bg-light border-0"
                                                        value={candidateData.occupationStatus || ""}
                                                        onChange={handleInputChange}
                                                    >
                                                        <option value="">Select occupation status</option>
                                                        <option value="Available">Available</option>
                                                        <option value="Not Available">Not Available</option>
                                                    </select>
                                                ) : (
                                                    <div>
                                                        <span className={`badge ${candidateData.occupationStatus === 'Available' ? 'bg-success' : 'bg-secondary'}`}>
                                                            {candidateData.occupationStatus || 'Not specified'}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Resume Upload */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">Resume</label>
                                                {isEditing ? (
                                                    <input
                                                        type="file"
                                                        name="resume"
                                                        className="form-control form-control-lg bg-light border-0"
                                                        onChange={handleFileChange}
                                                        accept=".pdf,.doc,.docx"
                                                    />
                                                ) : (
                                                    <div className="bg-light p-3 rounded">
                                                        {resumeInfo ? (
                                                            <div className="d-flex align-items-center justify-content-between">
                                                                <div>
                                                                    <span className="badge bg-success mb-1">Uploaded</span>
                                                                    <div className="small text-muted">
                                                                        {formatFileSize(resumeInfo.size)} • {resumeInfo.type?.split('/')[1]}
                                                                    </div>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-outline-primary"
                                                                    onClick={() => handleDownloadFile(candidateData.resume, 'resume')}
                                                                >
                                                                    <bold>Download</bold>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="text-muted text-center py-2">
                                                                <i className="bi bi-file-earmark-text"></i> No resume uploaded
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {/* ID Proof Upload */}
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted">ID Proof</label>
                                                {isEditing ? (
                                                    <input
                                                        type="file"
                                                        name="idProof"
                                                        className="form-control form-control-lg bg-light border-0"
                                                        onChange={handleFileChange}
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                    />
                                                ) : (
                                                    <div className="bg-light p-3 rounded">
                                                        {idProofInfo ? (
                                                            <div className="d-flex align-items-center justify-content-between">
                                                                <div>
                                                                    <span className="badge bg-success mb-1">Uploaded</span>
                                                                    <div className="small text-muted">
                                                                        {formatFileSize(idProofInfo.size)} • {idProofInfo.type?.split('/')[1]}
                                                                    </div>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-outline-primary"
                                                                    onClick={() => handleDownloadFile(candidateData.idProof, 'id-proof')}
                                                                >
                                                                    <bold>Download</bold>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="text-muted text-center py-2">
                                                                <i className="bi bi-file-earmark-image"></i> No ID proof uploaded
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Save Button */}
                                        {isEditing && (
                                            <div className="row mt-4">
                                                <div className="col-12">
                                                    <button
                                                        type="submit"
                                                        className="btn btn-primary btn-lg px-4"
                                                        disabled={isLoading}
                                                    >
                                                        {isLoading ? (
                                                            <>
                                                                <span className="spinner-border spinner-border-sm me-2"></span>
                                                                Updating...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <i className="bi bi-check-circle me-2"></i>
                                                                Save Changes
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CandidateProfile;