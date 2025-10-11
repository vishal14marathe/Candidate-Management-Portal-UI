import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from 'react-hot-toast';
import AdminAPI from '../../services/AdminAPI';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [candidates, setCandidates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [filters, setFilters] = useState({
        qualification: "",
        location: "",
        occupationStatus: "",
        age: "",
        name: ""
    });
    const [searchInput, setSearchInput] = useState("");
    const [filteredCandidates, setFilteredCandidates] = useState([]);
    const [allCandidates, setAllCandidates] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalElements: 0,
        pageSize: 10
    });
    const [filterOptions, setFilterOptions] = useState({
        qualifications: [],
        locations: [],
        occupationStatuses: [],
        ages: []
    });
    const [showFormModal, setShowFormModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editingCandidate, setEditingCandidate] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        age: "",
        email: "",
        mobile: "",
        qualification: "",
        location: "",
        occupationStatus: "Available"
    });
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [candidateToDelete, setCandidateToDelete] = useState(null);
    
    // New states for the requested features
    const [dailySummary, setDailySummary] = useState({
        date: "",
        newRegistrations: 0
    });
    const [importLoading, setImportLoading] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    // Improved debounce function
    const useDebounce = (value, delay) => {
        const [debouncedValue, setDebouncedValue] = useState(value);

        useEffect(() => {
            const handler = setTimeout(() => {
                setDebouncedValue(value);
            }, delay);

            return () => {
                clearTimeout(handler);
            };
        }, [value, delay]);

        return debouncedValue;
    };

    const debouncedSearchTerm = useDebounce(searchInput, 300);

    // Check admin authentication and load initial data
    useEffect(() => {
        const adminUser = JSON.parse(localStorage.getItem("adminUser"));
        console.log("Admin User from localStorage:", adminUser);

        if (!adminUser || adminUser.role !== "ADMIN") {
            console.log("No valid admin user found, redirecting to login");
            toast.error("Please login as admin first");
            setTimeout(() => navigate("/admin/login"), 1500);
            return;
        }

        console.log("Admin authentication successful!");
        loadInitialData();
        loadDailySummary();
    }, [navigate]);

    // Apply filters and search when any filter changes or search term changes
    useEffect(() => {
        applyFiltersAndSearch();
    }, [filters, debouncedSearchTerm, allCandidates]);

    // Load initial data
    const loadInitialData = async () => {
        setLoading(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 300));
            const candidates = getAllRegisteredCandidates();
            const candidateData = candidates.length > 0 ? candidates : getMockCandidates();

            sessionStorage.setItem('candidates', JSON.stringify(candidateData));
            setAllCandidates(candidateData);
            loadFilterOptions(candidateData);
            
        } catch (error) {
            toast.error("Failed to load candidates");
            console.error("Error loading candidates:", error);
        } finally {
            setLoading(false);
        }
    };

    // Load daily summary
    const loadDailySummary = async () => {
        try {
            const response = await AdminAPI.getDailySummary();
            if (response.status === 'success') {
                setDailySummary({
                    date: response.date,
                    newRegistrations: response.newRegistrations
                });
            }
        } catch (error) {
            console.error("Error loading daily summary:", error);
            // Fallback: calculate from local data
            const today = new Date().toISOString().split('T')[0];
            const todayCandidates = allCandidates.filter(candidate => 
                candidate.registrationDate === today
            );
            setDailySummary({
                date: today,
                newRegistrations: todayCandidates.length
            });
        }
    };

    // Helper to persist current allCandidates into sessionStorage
    const persistCandidates = (candidateArray) => {
        try {
            sessionStorage.setItem('candidates', JSON.stringify(candidateArray));
        } catch (err) {
            console.error('Failed to persist candidates:', err);
        }
    };

    // Apply filters and search
    const applyFiltersAndSearch = () => {
        let filtered = [...allCandidates];

        if (debouncedSearchTerm.trim()) {
            filtered = filtered.filter(candidate =>
                candidate.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
            );
        }

        if (filters.qualification) {
            filtered = filtered.filter(candidate =>
                candidate.qualification === filters.qualification
            );
        }
        if (filters.location) {
            filtered = filtered.filter(candidate =>
                candidate.location === filters.location
            );
        }
        if (filters.occupationStatus) {
            filtered = filtered.filter(candidate =>
                candidate.occupationStatus === filters.occupationStatus
            );
        }
        if (filters.age) {
            filtered = filtered.filter(candidate =>
                candidate.age === parseInt(filters.age)
            );
        }

        setFilteredCandidates(filtered);
        
        const totalPages = Math.ceil(filtered.length / pagination.pageSize);
        setPagination(prev => ({
            ...prev,
            totalPages,
            totalElements: filtered.length,
            currentPage: 1
        }));

        const startIndex = 0;
        const endIndex = pagination.pageSize;
        const paginatedCandidates = filtered.slice(startIndex, endIndex);
        setCandidates(paginatedCandidates);
    };

    // Handle pagination separately
    useEffect(() => {
        if (filteredCandidates.length > 0) {
            const startIndex = (pagination.currentPage - 1) * pagination.pageSize;
            const endIndex = startIndex + pagination.pageSize;
            const paginatedCandidates = filteredCandidates.slice(startIndex, endIndex);
            setCandidates(paginatedCandidates);
        }
    }, [pagination.currentPage, filteredCandidates, pagination.pageSize]);

    // Function to get all registered candidates from sessionStorage
    const getAllRegisteredCandidates = () => {
        try {
            const registeredUser = JSON.parse(sessionStorage.getItem("registeredUser"));
            const additionalCandidates = JSON.parse(sessionStorage.getItem("candidates") || "[]");

            const candidatesList = [];

            if (registeredUser) {
                candidatesList.push({
                    id: registeredUser.id || Date.now(),
                    name: registeredUser.name || "N/A",
                    age: registeredUser.age || "N/A",
                    email: registeredUser.email || "N/A",
                    mobile: registeredUser.mobile || "N/A",
                    qualification: registeredUser.qualification || "N/A",
                    location: registeredUser.location || "N/A",
                    occupationStatus: registeredUser.occupationStatus || "Not Available",
                    registrationDate: registeredUser.createdAt || new Date().toISOString().split('T')[0],
                    resume: registeredUser.resume ? "Uploaded" : "Not Uploaded",
                    idProof: registeredUser.idProof ? "Uploaded" : "Not Uploaded"
                });
            }

            if (Array.isArray(additionalCandidates)) {
                additionalCandidates.forEach(candidate => {
                    candidatesList.push({
                        id: candidate.id || Date.now() + Math.random(),
                        name: candidate.name || "N/A",
                        age: candidate.age || "N/A",
                        email: candidate.email || "N/A",
                        mobile: candidate.mobile || "N/A",
                        qualification: candidate.qualification || "N/A",
                        location: candidate.location || "N/A",
                        occupationStatus: candidate.occupationStatus || "Not Available",
                        registrationDate: candidate.createdAt || new Date().toISOString().split('T')[0],
                        resume: candidate.resume ? "Uploaded" : "Not Uploaded",
                        idProof: candidate.idProof ? "Uploaded" : "Not Uploaded"
                    });
                });
            }

            return candidatesList;

        } catch (error) {
            console.error("Error fetching candidates from sessionStorage:", error);
            return [];
        }
    };

    // Mock candidate data as fallback
    const getMockCandidates = () => {
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        
        return [
            { id: 101, name: "John Doe", age: 25, email: "john@example.com", mobile: "9876543210", qualification: "Graduate", location: "New Delhi", occupationStatus: "Available", registrationDate: yesterday, resume: "Uploaded", idProof: "Uploaded" },
            { id: 102, name: "Jane Smith", age: 28, email: "jane@example.com", mobile: "9876543211", qualification: "Post Graduate", location: "Mumbai", occupationStatus: "Working", registrationDate: yesterday, resume: "Uploaded", idProof: "Uploaded" },
            { id: 103, name: "Robert Johnson", age: 22, email: "robert@example.com", mobile: "9876543212", qualification: "Diploma", location: "Bangalore", occupationStatus: "Available", registrationDate: today, resume: "Not Uploaded", idProof: "Uploaded" },
            { id: 104, name: "Sarah Williams", age: 30, email: "sarah@example.com", mobile: "9876543213", qualification: "Doctorate", location: "Chennai", occupationStatus: "Working", registrationDate: today, resume: "Uploaded", idProof: "Not Uploaded" },
            { id: 105, name: "Michael Brown", age: 26, email: "michael@example.com", mobile: "9876543214", qualification: "Graduate", location: "Hyderabad", occupationStatus: "Available", registrationDate: yesterday, resume: "Uploaded", idProof: "Uploaded" },
            { id: 106, name: "Emily Davis", age: 24, email: "emily@example.com", mobile: "9876543215", qualification: "Post Graduate", location: "Pune", occupationStatus: "Available", registrationDate: today, resume: "Uploaded", idProof: "Uploaded" },
            { id: 107, name: "David Wilson", age: 29, email: "david@example.com", mobile: "9876543216", qualification: "Graduate", location: "Kolkata", occupationStatus: "Working", registrationDate: today, resume: "Not Uploaded", idProof: "Uploaded" }
        ];
    };

    const loadFilterOptions = (candidateData) => {
        try {
            const candidates = candidateData || allCandidates;
            
            setFilterOptions({
                qualifications: [...new Set(candidates.map(c => c.qualification).filter(q => q && q !== "N/A"))],
                locations: [...new Set(candidates.map(c => c.location).filter(l => l && l !== "N/A"))],
                occupationStatuses: [...new Set(candidates.map(c => c.occupationStatus).filter(s => s && s !== "N/A"))],
                ages: [...new Set(candidates.map(c => c.age).filter(a => a && a !== "N/A"))].sort((a, b) => a - b)
            });
        } catch (error) {
            console.error("Error loading filter options:", error);
        }
    };

    const handleSearchChange = (e) => {
        const value = e.target.value;
        setSearchInput(value);
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const clearFilters = () => {
        setFilters({
            qualification: "",
            location: "",
            occupationStatus: "",
            age: ""
        });
        setSearchInput("");
        toast.success("Filters cleared");
    };

    const handlePageChange = (newPage) => {
        setPagination(prev => ({ ...prev, currentPage: newPage }));
    };

    const handleLogout = () => {
        localStorage.removeItem("adminUser");
        toast.success("Logged out successfully");
        setTimeout(() => navigate("/admin/login"), 1000);
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            "Available": "bg-success",
            "Working": "bg-primary",
            "Not Available": "bg-warning",
            "Not Looking": "bg-secondary"
        };
        return statusConfig[status] || "bg-secondary";
    };

    const getDocumentBadge = (status) => {
        return status === "Uploaded" ? "bg-success" : "bg-warning";
    };

    // Generate pagination buttons
    const renderPagination = () => {
        const pages = [];
        const maxVisiblePages = 5;
        const startPage = Math.max(1, pagination.currentPage - Math.floor(maxVisiblePages / 2));
        const endPage = Math.min(pagination.totalPages, startPage + maxVisiblePages - 1);

        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <li key={i} className={`page-item ${pagination.currentPage === i ? 'active' : ''}`}>
                    <button
                        className="page-link"
                        onClick={() => handlePageChange(i)}
                        disabled={loading}
                    >
                        {i}
                    </button>
                </li>
            );
        }

        return pages;
    };

    const handleRefresh = () => {
        const loadingToast = toast.loading("Refreshing candidates...");
        loadInitialData().finally(() => {
            toast.dismiss(loadingToast);
            toast.success("Candidates refreshed successfully");
        });
    };

    // Open Add Candidate modal
    const handleOpenAdd = () => {
        setIsEditing(false);
        setEditingCandidate(null);
        setFormData({ name: "", age: "", email: "", mobile: "", qualification: "", location: "", occupationStatus: "Available" });
        setShowFormModal(true);
    };

    const handleOpenEdit = (candidate) => {
        setIsEditing(true);
        setEditingCandidate(candidate);
        setFormData({
            name: candidate.name || "",
            age: candidate.age || "",
            email: candidate.email || "",
            mobile: candidate.mobile || "",
            qualification: candidate.qualification || "",
            location: candidate.location || "",
            occupationStatus: candidate.occupationStatus || "Available"
        });
        setShowFormModal(true);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Form validation function
    const validateForm = () => {
        const errors = [];
        
        if (!formData.name.trim()) {
            errors.push("Name is required");
        }
        
        if (!formData.email.trim()) {
            errors.push("Email is required");
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            errors.push("Please enter a valid email address");
        }
        
        if (!formData.mobile.trim()) {
            errors.push("Mobile number is required");
        } else if (!/^[0-9]{10}$/.test(formData.mobile.replace(/\D/g, ''))) {
            errors.push("Please enter a valid 10-digit mobile number");
        }
        
        if (formData.age && (parseInt(formData.age) < 18 || parseInt(formData.age) > 100)) {
            errors.push("Age must be between 18 and 100");
        }
        
        if (!formData.qualification.trim()) {
            errors.push("Qualification is required");
        }
        
        if (!formData.location.trim()) {
            errors.push("Location is required");
        }
        
        return errors;
    };

    const handleSubmitForm = async (e) => {
        e.preventDefault();
        
        const validationErrors = validateForm();
        if (validationErrors.length > 0) {
            toast.error(validationErrors[0]);
            return;
        }
        
        setLoading(true);
        try {
            if (isEditing && editingCandidate) {
                const res = await AdminAPI.updateCandidate(editingCandidate.id, formData);
                if (res.status === 'success') {
                    const updated = allCandidates.map(c => c.id === editingCandidate.id ? { ...c, ...formData } : c);
                    setAllCandidates(updated);
                    persistCandidates(updated);
                    toast.success('Candidate updated successfully');
                    loadDailySummary();
                } else {
                    toast.error(res.message || 'Update failed');
                }
            } else {
                const res = await AdminAPI.addCandidate(formData);
                if (res.status === 'success') {
                    const newCandidate = { 
                        id: res.id, 
                        ...formData, 
                        registrationDate: new Date().toISOString().split('T')[0],
                        resume: "Not Uploaded",
                        idProof: "Not Uploaded"
                    };
                    const updated = [newCandidate, ...allCandidates];
                    setAllCandidates(updated);
                    persistCandidates(updated);
                    toast.success('Candidate added successfully');
                    loadDailySummary();
                } else {
                    toast.error(res.message || 'Add failed');
                }
            }

            setShowFormModal(false);
        } catch (error) {
            console.error('Error submitting form:', error);
            toast.error('Operation failed: ' + (error.message || 'Unknown error'));
        } finally {
            setLoading(false);
        }
    };

    // Open delete confirmation modal
    const handleDelete = (candidate) => {
        setCandidateToDelete(candidate);
        setShowDeleteModal(true);
    };

    // Confirm deletion (called from modal)
    const confirmDelete = async () => {
        if (!candidateToDelete) return;
        setLoading(true);
        try {
            const res = await AdminAPI.deleteCandidate(candidateToDelete.id);
            if (res.status === 'success') {
                const updated = allCandidates.filter(c => c.id !== candidateToDelete.id);
                setAllCandidates(updated);
                persistCandidates(updated);
                toast.success('Candidate deleted successfully');
                loadDailySummary();
            } else {
                toast.error(res.message || 'Delete failed');
            }
        } catch (error) {
            console.error('Delete error:', error);
            toast.error('Delete failed');
        } finally {
            setLoading(false);
            setShowDeleteModal(false);
            setCandidateToDelete(null);
        }
    };

    // Function to export candidates data to CSV (existing)
    const exportCandidates = () => {
        const allCandidates = getAllRegisteredCandidates().length > 0 ?
            getAllRegisteredCandidates() : getMockCandidates();

        const csvContent = "data:text/csv;charset=utf-8,"
            + "ID,Name,Age,Email,Mobile,Qualification,Location,Status,Registration Date,Resume,ID Proof\n"
            + allCandidates.map(candidate =>
                `"${candidate.id}","${candidate.name}","${candidate.age}","${candidate.email}","${candidate.mobile}","${candidate.qualification}","${candidate.location}","${candidate.occupationStatus}","${candidate.registrationDate}","${candidate.resume}","${candidate.idProof}"`
            ).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "candidates_data.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast.success("Candidates data exported successfully");
    };

    // NEW: Export to Excel with filters
    const exportToExcel = async () => {
        setExportLoading(true);
        try {
            // Build query parameters from current filters
            const params = new URLSearchParams();
            if (filters.qualification) params.append('qualification', filters.qualification);
            if (filters.occupationStatus) params.append('status', filters.occupationStatus);
            if (filters.location) params.append('location', filters.location);
            if (filters.age) params.append('age', filters.age);
            if (searchInput) params.append('name', searchInput);

            const response = await AdminAPI.exportCandidates(params.toString());
            
            // Create download link for the CSV file
            const url = window.URL.createObjectURL(response);
            const link = document.createElement('a');
            link.href = url;
            
            // Use .csv extension for Excel compatibility
            const today = new Date().toISOString().split('T')[0];
            link.setAttribute('download', `candidates_export_${today}.csv`);
            
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            
            toast.success('Candidates exported to CSV successfully');
        } catch (error) {
            console.error('Export error:', error);
            toast.error('Failed to export candidates');
        } finally {
            setExportLoading(false);
        }
    };

    // NEW: Import from Excel
    // const handleImportExcel = async (event) => {
    //     const file = event.target.files[0];
    //     if (!file) return;

    //     // Check if file is Excel format
    //     if (!file.name.match(/\.(xlsx|xls|csv)$/)) {
    //         toast.error('Please select a valid Excel or CSV file (.xlsx, .xls, or .csv)');
    //         return;
    //     }

    //     setImportLoading(true);
    //     try {
    //         const formData = new FormData();
    //         formData.append('file', file);

    //         const response = await AdminAPI.importCandidates(formData);
            
    //         if (response.status === 'success') {
    //             toast.success(response.message || 'Candidates imported successfully');
    //             // Refresh the candidates list
    //             loadInitialData();
    //             loadDailySummary();
    //         } else {
    //             toast.error(response.message || 'Import failed');
    //         }
    //     } catch (error) {
    //         console.error('Import error:', error);
    //         toast.error('Failed to import candidates from Excel');
    //     } finally {
    //         setImportLoading(false);
    //         // Reset file input
    //         event.target.value = '';
    //     }
    // };
    // In your AdminDashboard.js, replace the handleImportExcel function with this:

// NEW: Import from Excel
// const handleImportExcel = async (event) => {
//     const file = event.target.files[0];
//     if (!file) return;

//     // Check if file is Excel format
//     const validExtensions = ['.xlsx', '.xls', '.csv'];
//     const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    
//     if (!validExtensions.includes(fileExtension)) {
//         toast.error('Please select a valid Excel or CSV file (.xlsx, .xls, or .csv)');
//         return;
//     }

//     // Check file size (max 10MB)
//     if (file.size > 10 * 1024 * 1024) {
//         toast.error('File size too large. Please select a file smaller than 10MB.');
//         return;
//     }

//     setImportLoading(true);
//     const loadingToast = toast.loading('Importing candidates...');

//     try {
//         const formData = new FormData();
//         formData.append('file', file);

//         const response = await AdminAPI.importCandidates(formData);
        
//         if (response.status === 'success') {
//             toast.success(response.message || 'Candidates imported successfully', { id: loadingToast });
//             // Refresh the candidates list and summary
//             await loadInitialData();
//             await loadDailySummary();
//         } else {
//             toast.error(response.message || 'Import failed. Please check the file format.', { id: loadingToast });
//         }
//     } catch (error) {
//         console.error('Import error:', error);
//         toast.error('Failed to import candidates. Please try again.', { id: loadingToast });
//     } finally {
//         setImportLoading(false);
//         // Reset file input
//         event.target.value = '';
//     }
// };

// In your AdminDashboard.js, replace the handleImportExcel function with this:

// NEW: Import from Excel
const handleImportExcel = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Check if file is Excel format
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    
    if (!validExtensions.includes(fileExtension)) {
        toast.error('Please select a valid Excel or CSV file (.xlsx, .xls, or .csv)');
        return;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        toast.error('File size too large. Please select a file smaller than 10MB.');
        return;
    }

    setImportLoading(true);
    const loadingToast = toast.loading('Importing candidates...');

    try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await AdminAPI.importCandidates(formData);
        
        if (response.status === 'success') {
            toast.success(response.message || 'Candidates imported successfully', { id: loadingToast });
            
            // IMPORTANT: Refresh data from AdminAPI to get the updated list
            await refreshCandidatesFromAPI();
            await loadDailySummary();
            
        } else {
            toast.error(response.message || 'Import failed. Please check the file format.', { id: loadingToast });
        }
    } catch (error) {
        console.error('Import error:', error);
        toast.error('Failed to import candidates. Please try again.', { id: loadingToast });
    } finally {
        setImportLoading(false);
        // Reset file input
        event.target.value = '';
    }
};

// NEW: Function to refresh candidates from AdminAPI
const refreshCandidatesFromAPI = async () => {
    setLoading(true);
    try {
        // Get all candidates from AdminAPI (which includes the imported ones)
        const allCandidatesFromAPI = await AdminAPI.getAllCandidates();
        
        // Update the local state with the data from AdminAPI
        setAllCandidates(allCandidatesFromAPI);
        
        // Persist to sessionStorage for consistency
        persistCandidates(allCandidatesFromAPI);
        
        // Reload filter options
        loadFilterOptions(allCandidatesFromAPI);
        
    } catch (error) {
        console.error('Error refreshing candidates:', error);
        toast.error('Failed to refresh candidates list');
    } finally {
        setLoading(false);
    }
};

    // Trigger file input click
    const triggerFileInput = () => {
        document.getElementById('excel-import-input').click();
    };

    return (
        <div className="container-fluid py-4">
            {/* Header */}
            <div className="row mb-4">
                <div className="col">
                    <div className="d-flex justify-content-between align-items-center">
                        <div>
                            <h1 className="h3 fw-bold text-primary">
                                <i className="bi bi-people-fill me-2"></i>
                                Admin Dashboard
                            </h1>
                            <p className="text-muted mb-0">
                                Manage registered candidate profiles
                            </p>
                        </div>
                        <div>
                            <button
                                className="btn btn-success me-2"
                                onClick={exportCandidates}
                                disabled={loading}
                            >
                                <i className="bi bi-download me-1"></i>
                                Export CSV
                            </button>
                            <button
                                className="btn btn-outline-danger"
                                onClick={handleLogout}
                                disabled={loading}
                            >
                                <i className="bi bi-box-arrow-right me-2"></i>
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Statistics Cards - UPDATED with Daily Summary */}
            <div className="row mb-4">
                <div className="col-xl-3 col-md-6 mb-3">
                    <div className="card bg-primary text-white">
                        <div className="card-body">
                            <div className="d-flex justify-content-between">
                                <div>
                                    <h6 className="card-title">Total Candidates</h6>
                                    <h3 className="mb-0">{pagination.totalElements}</h3>
                                </div>
                                <div className="align-self-center">
                                    <i className="bi bi-people-fill fs-1"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-xl-3 col-md-6 mb-3">
                    <div className="card bg-success text-white">
                        <div className="card-body">
                            <div className="d-flex justify-content-between">
                                <div>
                                    <h6 className="card-title">Available</h6>
                                    <h3 className="mb-0">
                                        {candidates.filter(c => c.occupationStatus === "Available").length}
                                    </h3>
                                </div>
                                <div className="align-self-center">
                                    <i className="bi bi-person-check fs-1"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-xl-3 col-md-6 mb-3">
                    <div className="card bg-info text-white">
                        <div className="card-body">
                            <div className="d-flex justify-content-between">
                                <div>
                                    {/* <small className="opacity-75"></small> */}
                                    <h6 className="card-title">Today's Registrations -- {dailySummary.date || new Date().toISOString().split('T')[0]} </h6>

                                    <h3 className="mb-0">{dailySummary.newRegistrations}</h3>
                                </div>
                                <div className="align-self-center">
                                    <i className="bi bi-calendar-check fs-1"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-xl-3 col-md-6 mb-3">
                    <div className="card bg-warning text-dark">
                        <div className="card-body">
                            <div className="d-flex justify-content-between">
                                <div>
                                    <h6 className="card-title">Documents Ready</h6>
                                    <h3 className="mb-0">
                                        {candidates.filter(c => c.resume === "Uploaded" && c.idProof === "Uploaded").length}
                                    </h3>
                                </div>
                                <div className="align-self-center">
                                    <i className="bi bi-file-check fs-1"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Export/Import Actions Card - NEW */}
            <div className="card shadow mb-4">
                <div className="card-header bg-light">
                    <h5 className="card-title mb-0">
                        <i className="bi bi-file-earmark-spreadsheet me-2"></i>
                        Bulk Operations
                    </h5>
                </div>
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-6">
                            <div className="d-flex gap-2 align-items-center">
                                <button
                                    className="btn btn-success"
                                    onClick={exportToExcel}
                                    disabled={exportLoading || loading}
                                >
                                    {exportLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                            Exporting...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-file-earmark-excel me-2"></i>
                                            Export to CSV
                                        </>
                                    )}
                                </button>
                                <small className="text-muted">
                                    Exports filtered data to CSV format (Excel compatible)
                                </small>
                            </div>
                        </div>
                        <div className="col-md-6">
                            <div className="d-flex gap-2 align-items-center">
                                <button
                                    className="btn btn-primary"
                                    onClick={triggerFileInput}
                                    disabled={importLoading || loading}
                                >
                                    {importLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                            Importing...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-upload me-2"></i>
                                            Import from Excel/CSV
                                        </>
                                    )}
                                </button>
                                <input
                                    id="excel-import-input"
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={handleImportExcel}
                                    style={{ display: 'none' }}
                                />
                                <small className="text-muted">
                                    Bulk import candidates from Excel or CSV file
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters Card */}
            <div className="card shadow mb-4">
                <div className="card-header bg-light">
                    <h5 className="card-title mb-0">
                        <i className="bi bi-funnel me-2"></i>
                        Filters
                    </h5>
                </div>
                <div className="card-body">
                    <div className="row g-3">
                        {/* Name Search with Debounce */}
                        <div className="col-md-3">
                            <label className="form-label fw-semibold">Search by Name</label>
                            <input
                                type="text"
                                name="name"
                                className="form-control"
                                placeholder="Enter candidate name..."
                                value={searchInput}
                                onChange={handleSearchChange}
                                disabled={loading}
                            />
                        </div>

                        {/* Qualification Filter */}
                        <div className="col-md-2">
                            <label className="form-label fw-semibold">Qualification</label>
                            <select
                                name="qualification"
                                className="form-select"
                                value={filters.qualification}
                                onChange={handleFilterChange}
                                disabled={loading}
                            >
                                <option value="">All Qualifications</option>
                                {filterOptions.qualifications.map(qual => (
                                    <option key={qual} value={qual}>{qual}</option>
                                ))}
                            </select>
                        </div>

                        {/* Location Filter */}
                        <div className="col-md-2">
                            <label className="form-label fw-semibold">Location</label>
                            <select
                                name="location"
                                className="form-select"
                                value={filters.location}
                                onChange={handleFilterChange}
                                disabled={loading}
                            >
                                <option value="">All Locations</option>
                                {filterOptions.locations.map(location => (
                                    <option key={location} value={location}>{location}</option>
                                ))}
                            </select>
                        </div>

                        {/* Status Filter */}
                        <div className="col-md-2">
                            <label className="form-label fw-semibold">Status</label>
                            <select
                                name="occupationStatus"
                                className="form-select"
                                value={filters.occupationStatus}
                                onChange={handleFilterChange}
                                disabled={loading}
                            >
                                <option value="">All Status</option>
                                {filterOptions.occupationStatuses.map(status => (
                                    <option key={status} value={status}>{status}</option>
                                ))}
                            </select>
                        </div>

                        {/* Age Filter */}
                        <div className="col-md-2">
                            <label className="form-label fw-semibold">Age</label>
                            <select
                                name="age"
                                className="form-select"
                                value={filters.age}
                                onChange={handleFilterChange}
                                disabled={loading}
                            >
                                <option value="">All Ages</option>
                                {filterOptions.ages.map(age => (
                                    <option key={age} value={age}>{age}</option>
                                ))}
                            </select>
                        </div>

                        {/* Clear Filters Button */}
                        <div className="col-md-1 d-flex align-items-end">
                            <button
                                className="btn btn-outline-secondary w-100"
                                onClick={clearFilters}
                                disabled={loading}
                                title="Clear all filters"
                            >
                                <i className="bi bi-arrow-clockwise"></i>
                                <span className="d-none d-lg-inline ms-1">Clear</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Candidates Table */}
            <div className="card shadow">
                <div className="card-header bg-light d-flex justify-content-between align-items-center">
                    <h5 className="card-title mb-0">
                        <i className="bi bi-list-ul me-2"></i>
                        Registered Candidates
                        {pagination.totalElements > 0 && (
                            <span className="badge bg-primary ms-2">{pagination.totalElements}</span>
                        )}
                    </h5>
                        <div>
                            {loading && (
                                <span className="text-muted me-3">
                                    <i className="bi bi-hourglass-split me-1"></i>
                                    Loading...
                                </span>
                            )}
                            <button className="btn btn-primary btn-sm me-2" onClick={handleOpenAdd} disabled={loading} title="Add Candidate">
                                <i className="bi bi-person-plus me-1"></i>
                                Add
                            </button>
                            <button
                                className="btn btn-primary btn-sm me-2"
                                onClick={handleRefresh}
                                disabled={loading}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Refresh
                            </button>
                        </div>
                </div>
                <div className="card-body p-0">
                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                            <p className="mt-2 text-muted">Loading candidates...</p>
                        </div>
                    ) : candidates.length > 0 ? (
                        <>
                            <div className="table-responsive">
                                <table className="table table-hover mb-0">
                                    <thead className="table-light">
                                        <tr>
                                            <th>ID</th>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Mobile</th>
                                            <th>Age</th>
                                            <th>Qualification</th>
                                            <th>Location</th>
                                            <th>Status</th>
                                            <th>Resume</th>
                                            <th>ID Proof</th>
                                            <th>Registration Date</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {candidates.map(candidate => (
                                            <tr key={candidate.id}>
                                                <td className="fw-semibold">#{candidate.id}</td>
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        <i className="bi bi-person-circle text-muted me-2"></i>
                                                        {candidate.name}
                                                    </div>
                                                </td>
                                                <td>{candidate.email}</td>
                                                <td>{candidate.mobile}</td>
                                                <td>{candidate.age}</td>
                                                <td>{candidate.qualification}</td>
                                                <td>
                                                    <span className="badge bg-light text-dark">
                                                        <i className="bi bi-geo-alt me-1"></i>
                                                        {candidate.location}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`badge ${getStatusBadge(candidate.occupationStatus)}`}>
                                                        {candidate.occupationStatus}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`badge ${getDocumentBadge(candidate.resume)}`}>
                                                        {candidate.resume}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`badge ${getDocumentBadge(candidate.idProof)}`}>
                                                        {candidate.idProof}
                                                    </span>
                                                </td>
                                                <td>{candidate.registrationDate}</td>
                                                <td>
                                                    <div className="d-flex gap-2">
                                                        <button
                                                            className="btn btn-primary btn-sm px-3 py-2 d-flex align-items-center gap-1 shadow-sm"
                                                            style={{ 
                                                                borderRadius: '8px',
                                                                fontSize: '0.875rem',
                                                                fontWeight: '500',
                                                                transition: 'all 0.2s ease'
                                                            }}
                                                            onClick={() => handleOpenEdit(candidate)}
                                                            aria-label={`Edit ${candidate.name}`}
                                                            onMouseEnter={(e) => {
                                                                e.target.style.transform = 'translateY(-1px)';
                                                                e.target.style.boxShadow = '0 4px 8px rgba(13, 110, 253, 0.25)';
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.target.style.transform = 'translateY(0)';
                                                                e.target.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.12)';
                                                            }}
                                                        >
                                                            <i className="bi bi-pencil-square"></i>
                                                            <span>Edit</span>
                                                        </button>

                                                        <button
                                                            className="btn btn-danger btn-sm px-3 py-2 d-flex align-items-center gap-1 shadow-sm"
                                                            style={{ 
                                                                borderRadius: '8px',
                                                                fontSize: '0.875rem',
                                                                fontWeight: '500',
                                                                transition: 'all 0.2s ease'
                                                            }}
                                                            onClick={() => handleDelete(candidate)}
                                                            aria-label={`Delete ${candidate.name}`}
                                                            onMouseEnter={(e) => {
                                                                e.target.style.transform = 'translateY(-1px)';
                                                                e.target.style.boxShadow = '0 4px 8px rgba(220, 53, 69, 0.25)';
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.target.style.transform = 'translateY(0)';
                                                                e.target.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.12)';
                                                            }}
                                                        >
                                                            <i className="bi bi-trash3"></i>
                                                            <span>Delete</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            {pagination.totalPages > 1 && (
                                <div className="card-footer">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div>
                                            <small className="text-muted">
                                                Showing {((pagination.currentPage - 1) * pagination.pageSize) + 1} to{" "}
                                                {Math.min(pagination.currentPage * pagination.pageSize, pagination.totalElements)} of{" "}
                                                {pagination.totalElements} candidates
                                            </small>
                                        </div>
                                        <nav>
                                            <ul className="pagination mb-0">
                                                <li className={`page-item ${pagination.currentPage === 1 ? 'disabled' : ''}`}>
                                                    <button
                                                        className="page-link"
                                                        onClick={() => handlePageChange(pagination.currentPage - 1)}
                                                        disabled={pagination.currentPage === 1 || loading}
                                                    >
                                                        Previous
                                                    </button>
                                                </li>
                                                {renderPagination()}
                                                <li className={`page-item ${pagination.currentPage === pagination.totalPages ? 'disabled' : ''}`}>
                                                    <button
                                                        className="page-link"
                                                        onClick={() => handlePageChange(pagination.currentPage + 1)}
                                                        disabled={pagination.currentPage === pagination.totalPages || loading}
                                                    >
                                                        Next
                                                    </button>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="text-center py-5">
                            <i className="bi bi-search display-4 text-muted"></i>
                            <h5 className="mt-3">No candidates found</h5>
                            <p className="text-muted">
                                {Object.values(filters).some(f => f) || searchInput
                                    ? "Try adjusting your filters"
                                    : "No registered candidates available"
                                }
                            </p>
                            {(Object.values(filters).some(f => f) || searchInput) && (
                                <button
                                    className="btn btn-primary mt-2"
                                    onClick={clearFilters}
                                >
                                    Clear Filters
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Add / Edit Modal */}
            {showFormModal && (
                <div className="modal-backdrop fade show" />,
                <div className="modal fade show d-block" tabIndex="-1" role="dialog">
                    <div className="modal-dialog modal-md" role="document">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">{isEditing ? 'Edit Candidate' : 'Add Candidate'}</h5>
                                <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowFormModal(false)}></button>
                            </div>
                            <form onSubmit={handleSubmitForm}>
                                <div className="modal-body">
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label">Name <span className="text-danger">*</span></label>
                                            <input name="name" value={formData.name} onChange={handleFormChange} required className="form-control" placeholder="Enter full name" />
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label">Age</label>
                                            <input name="age" value={formData.age} onChange={handleFormChange} type="number" min="18" max="100" className="form-control" placeholder="Age" />
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label">Mobile <span className="text-danger">*</span></label>
                                            <input name="mobile" value={formData.mobile} onChange={handleFormChange} className="form-control" placeholder="10-digit mobile" maxLength="10" />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Email <span className="text-danger">*</span></label>
                                            <input name="email" value={formData.email} onChange={handleFormChange} type="email" className="form-control" placeholder="email@example.com" />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Qualification <span className="text-danger">*</span></label>
                                            <input name="qualification" value={formData.qualification} onChange={handleFormChange} className="form-control" placeholder="e.g., Graduate, Post Graduate" />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Location <span className="text-danger">*</span></label>
                                            <input name="location" value={formData.location} onChange={handleFormChange} className="form-control" placeholder="City or State" />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Occupation Status</label>
                                            <select name="occupationStatus" value={formData.occupationStatus} onChange={handleFormChange} className="form-select">
                                                <option value="Available">Available</option>
                                                <option value="Working">Working</option>
                                                <option value="Not Available">Not Available</option>
                                                <option value="Not Looking">Not Looking</option>
                                            </select>
                                        </div>
                                        <div className="col-12">
                                            <small className="text-muted">
                                                <span className="text-danger">*</span> Required fields
                                            </small>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowFormModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={loading}>{isEditing ? 'Update' : 'Add'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="modal fade show d-block" tabIndex="-1" role="dialog">
                    <div className="modal-dialog modal-sm" role="document">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title text-danger">Confirm Delete</h5>
                                <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowDeleteModal(false)}></button>
                            </div>
                            <div className="modal-body">
                                <p>Are you sure you want to delete <strong>{candidateToDelete?.name}</strong>? This action cannot be undone.</p>
                            </div>
                            <div className="modal-footer">
                                <button className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
                                <button className="btn btn-danger" onClick={confirmDelete} disabled={loading}>Delete</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;