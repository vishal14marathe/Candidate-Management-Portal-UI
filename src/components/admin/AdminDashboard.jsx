// import React, { useState, useEffect, useCallback } from "react";
// import { useNavigate } from "react-router-dom";
// import { toast } from 'react-hot-toast';
// import axiosInstance from "../../api/axiosInstance";

// const AdminDashboard = () => {
//     const navigate = useNavigate();
//     const [candidates, setCandidates] = useState([]);
//     const [loading, setLoading] = useState(false);
//     const [filters, setFilters] = useState({
//         qualification: "",
//         location: "",
//         occupationStatus: "",
//         age: "",
//         name: ""
//     });
//     const [searchInput, setSearchInput] = useState("");
//     const [filteredCandidates, setFilteredCandidates] = useState([]);
//     const [allCandidates, setAllCandidates] = useState([]);
//     const [pagination, setPagination] = useState({
//         currentPage: 1,
//         totalPages: 1,
//         totalElements: 0,
//         pageSize: 10
//     });
//     const [filterOptions, setFilterOptions] = useState({
//         qualifications: [],
//         locations: [],
//         occupationStatuses: [],
//         ages: []
//     });
//     const [showFormModal, setShowFormModal] = useState(false);
//     const [isEditing, setIsEditing] = useState(false);
//     const [editingCandidate, setEditingCandidate] = useState(null);
//     const [formData, setFormData] = useState({
//         fullName: "",
//         age: "",
//         email: "",
//         mobileNumber: "",
//         qualification: "",
//         location: "",
//         occupationStatus: "",
//         identityProofNumber: ""
//     });
//     const [showDeleteModal, setShowDeleteModal] = useState(false);
//     const [candidateToDelete, setCandidateToDelete] = useState(null);
//     const [dailySummary, setDailySummary] = useState({
//         date: "",
//         newRegistrations: 0
//     });
//     const [importLoading, setImportLoading] = useState(false);
//     const [exportLoading, setExportLoading] = useState(false);

//     // Debounce hook for search
//     const useDebounce = (value, delay) => {
//         const [debouncedValue, setDebouncedValue] = useState(value);

//         useEffect(() => {
//             const handler = setTimeout(() => {
//                 setDebouncedValue(value);
//             }, delay);

//             return () => {
//                 clearTimeout(handler);
//             };
//         }, [value, delay]);

//         return debouncedValue;
//     };

//     const debouncedSearchTerm = useDebounce(searchInput, 300);

//     // Check admin authentication
//     useEffect(() => {
//         const storedRole = localStorage.getItem("role");
//         const token = localStorage.getItem("token");

//         console.log("Stored Role:", storedRole);
//         console.log("Stored Token:", token);

//         if (!storedRole || storedRole !== "ROLE_ADMIN" || !token) {
//             console.log("Unauthorized user — redirecting to login");
//             toast.error("Please login as admin first");
//             setTimeout(() => navigate("/admin/login"), 1500);
//             return;
//         }

//         console.log("Admin authentication successful!");
//         // Load candidates; daily summary will be computed after load (to use fresh data)
//         loadCandidatesFromBackend();
//     }, [navigate]);

//     // Apply filters and search
//     useEffect(() => {
//         applyFiltersAndSearch();
//     }, [filters, debouncedSearchTerm, allCandidates]);

//     // Load candidates from backend API only
//     const loadCandidatesFromBackend = async () => {
//         setLoading(true);
//         try {
//             const response = await axiosInstance.get('/api/admin/candidates');

//             // Support two possible backend formats:
//             // 1) array of candidates (old behavior)
//             // 2) paginated response { content: [...], totalElements, totalPages, currentPage, pageSize }
//             let rawCandidates = [];
//             if (response.data) {
//                 if (Array.isArray(response.data)) {
//                     rawCandidates = response.data;
//                 } else if (Array.isArray(response.data.content)) {
//                     rawCandidates = response.data.content;
//                     // set pagination meta if available
//                     setPagination(prev => ({
//                         ...prev,
//                         totalElements: response.data.totalElements || rawCandidates.length,
//                         totalPages: response.data.totalPages || Math.ceil((response.data.totalElements || rawCandidates.length) / prev.pageSize),
//                         currentPage: (response.data.currentPage != null) ? response.data.currentPage : prev.currentPage
//                     }));
//                 } else {
//                     // Unexpected format
//                     throw new Error('Invalid response format from backend');
//                 }
//             }

//             const candidateData = rawCandidates.map(candidate => ({
//                 id: candidate.id,
//                 name: candidate.fullName || candidate.name || "N/A",
//                 age: candidate.age || "N/A",
//                 email: candidate.email || "N/A",
//                 mobile: candidate.mobileNumber || "N/A",
//                 qualification: candidate.qualification || "N/A",
//                 location: candidate.location || "N/A",
//                 occupationStatus: candidate.occupationStatus || "Not Available",
//                 identityProofNumber: candidate.identityProofNumber || "N/A",
//                 registrationDate: candidate.createdAt ? new Date(candidate.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
//                 // Determine document presence using base64 or filename fields returned by backend
//                 resume: (candidate.resumeBase64 || candidate.resumeFilename) ? "Uploaded" : "Not Uploaded",
//                 idProof: (candidate.idProofBase64 || candidate.idProofFilename) ? "Uploaded" : "Not Uploaded"
//             }));

//             setAllCandidates(candidateData);
//             loadFilterOptions(candidateData);
//             setPagination(prev => ({ ...prev, totalElements: candidateData.length }));

//             // Compute today's registrations from freshly loaded candidates
//             try {
//                 const today = new Date().toISOString().split('T')[0];
//                 const todayCount = (candidateData || []).filter(c => c.registrationDate === today).length;
//                 setDailySummary({ date: today, newRegistrations: todayCount });
//             } catch (e) {
//                 console.error('Error computing today summary:', e);
//             }
//             toast.success("Candidates loaded successfully");
//         } catch (error) {
//             console.error("Error loading candidates from backend:", error);
//             toast.error("Failed to load candidates from server");
//             setAllCandidates([]);
//             setFilterOptions({
//                 qualifications: [],
//                 locations: [],
//                 occupationStatuses: [],
//                 ages: []
//             });
//         } finally {
//             setLoading(false);
//         }
//     };

//     // Load daily summary
//     const loadDailySummary = async () => {
//         try {
//             const today = new Date().toISOString().split('T')[0];
//             const todayCandidates = allCandidates.filter(candidate =>
//                 candidate.registrationDate === today
//             );
//             setDailySummary({
//                 date: today,
//                 newRegistrations: todayCandidates.length
//             });
//         } catch (error) {
//             console.error("Error loading daily summary:", error);
//         }
//     };

//     // Apply filters and search to backend data
//     const applyFiltersAndSearch = () => {
//         let filtered = [...allCandidates];

//         if (debouncedSearchTerm.trim()) {
//             filtered = filtered.filter(candidate =>
//                 candidate.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
//             );
//         }

//         if (filters.qualification) {
//             filtered = filtered.filter(candidate =>
//                 candidate.qualification === filters.qualification
//             );
//         }
//         if (filters.location) {
//             filtered = filtered.filter(candidate =>
//                 candidate.location === filters.location
//             );
//         }
//         if (filters.occupationStatus) {
//             filtered = filtered.filter(candidate =>
//                 candidate.occupationStatus === filters.occupationStatus
//             );
//         }
//         if (filters.age) {
//             filtered = filtered.filter(candidate =>
//                 candidate.age === parseInt(filters.age)
//             );
//         }

//         setFilteredCandidates(filtered);

//         const totalPages = Math.ceil(filtered.length / pagination.pageSize);
//         setPagination(prev => ({
//             ...prev,
//             totalPages,
//             totalElements: filtered.length,
//             currentPage: 1
//         }));

//         const startIndex = 0;
//         const endIndex = pagination.pageSize;
//         const paginatedCandidates = filtered.slice(startIndex, endIndex);
//         setCandidates(paginatedCandidates);
//     };

//     // Handle pagination
//     useEffect(() => {
//         if (filteredCandidates.length > 0) {
//             const startIndex = (pagination.currentPage - 1) * pagination.pageSize;
//             const endIndex = startIndex + pagination.pageSize;
//             const paginatedCandidates = filteredCandidates.slice(startIndex, endIndex);
//             setCandidates(paginatedCandidates);
//         }
//     }, [pagination.currentPage, filteredCandidates, pagination.pageSize]);

//     // Load filter options from backend data
//     const loadFilterOptions = (candidateData) => {
//         try {
//             const candidates = candidateData || allCandidates;

//             setFilterOptions({
//                 qualifications: [...new Set(candidates.map(c => c.qualification).filter(q => q && q !== "N/A"))],
//                 locations: [...new Set(candidates.map(c => c.location).filter(l => l && l !== "N/A"))],
//                 occupationStatuses: [...new Set(candidates.map(c => c.occupationStatus).filter(s => s && s !== "N/A"))],
//                 ages: [...new Set(candidates.map(c => c.age).filter(a => a && a !== "N/A"))].sort((a, b) => a - b)
//             });
//         } catch (error) {
//             console.error("Error loading filter options:", error);
//         }
//     };

//     const handleSearchChange = (e) => {
//         const value = e.target.value;
//         setSearchInput(value);
//     };

//     const handleFilterChange = (e) => {
//         const { name, value } = e.target;
//         setFilters(prev => ({
//             ...prev,
//             [name]: value
//         }));
//     };

//     const clearFilters = () => {
//         setFilters({
//             qualification: "",
//             location: "",
//             occupationStatus: "",
//             age: ""
//         });
//         setSearchInput("");
//         toast.success("Filters cleared");
//     };

//     const handlePageChange = (newPage) => {
//         setPagination(prev => ({ ...prev, currentPage: newPage }));
//     };

//     const handleLogout = () => {
//         localStorage.removeItem("token");
//         localStorage.removeItem("role");
//         toast.success("Logged out successfully");
//         setTimeout(() => navigate("/admin/login"), 1000);
//     };

//     const getStatusBadge = (status) => {
//         const statusConfig = {
//             "Available": "bg-success",
//             "Working": "bg-primary",
//             "Not Available": "bg-warning",
//             "Not Looking": "bg-secondary"
//         };
//         return statusConfig[status] || "bg-secondary";
//     };

//     const getDocumentBadge = (status) => {
//         return status === "Uploaded" ? "bg-success" : "bg-warning";
//     };

//     // Generate pagination buttons
//     const renderPagination = () => {
//         const pages = [];
//         const maxVisiblePages = 5;
//         const startPage = Math.max(1, pagination.currentPage - Math.floor(maxVisiblePages / 2));
//         const endPage = Math.min(pagination.totalPages, startPage + maxVisiblePages - 1);

//         for (let i = startPage; i <= endPage; i++) {
//             pages.push(
//                 <li key={i} className={`page-item ${pagination.currentPage === i ? 'active' : ''}`}>
//                     <button
//                         className="page-link"
//                         onClick={() => handlePageChange(i)}
//                         disabled={loading}
//                     >
//                         {i}
//                     </button>
//                 </li>
//             );
//         }

//         return pages;
//     };

//     const handleRefresh = () => {
//         const loadingToast = toast.loading("Refreshing candidates...");
//         loadCandidatesFromBackend().finally(() => {
//             toast.dismiss(loadingToast);
//             toast.success("Candidates refreshed successfully");
//         });
//     };

//     // Open Add Candidate modal
//     const handleOpenAdd = () => {
//         setIsEditing(false);
//         setEditingCandidate(null);
//         setFormData({
//             fullName: "",
//             age: "",
//             email: "",
//             mobileNumber: "",
//             qualification: "",
//             location: "",
//             occupationStatus: "Available",
//             identityProofNumber: ""
//         });
//         setShowFormModal(true);
//     };

//     const handleOpenEdit = (candidate) => {
//         console.log("Editing candidate:", candidate);
//         setIsEditing(true);
//         setEditingCandidate(candidate);
//         setFormData({
//             fullName: candidate.name || "",
//             age: candidate.age || "",
//             email: candidate.email || "",
//             mobileNumber: candidate.mobile || "",
//             qualification: candidate.qualification || "",
//             location: candidate.location || "",
//             occupationStatus: candidate.occupationStatus || "Available",
//             identityProofNumber: candidate.identityProofNumber || ""
//         });
//         setShowFormModal(true);
//     };

//     const handleFormChange = (e) => {
//         const { name, value } = e.target;
//         setFormData(prev => ({ ...prev, [name]: value }));
//     };

//     // Form validation function
//     const validateForm = () => {
//         const errors = [];

//         if (!formData.fullName.trim()) {
//             errors.push("Name is required");
//         }

//         if (!formData.email.trim()) {
//             errors.push("Email is required");
//         } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
//             errors.push("Please enter a valid email address");
//         }

//         if (!formData.mobileNumber.trim()) {
//             errors.push("Mobile number is required");
//         } else if (!/^[0-9]{10}$/.test(formData.mobileNumber.replace(/\D/g, ''))) {
//             errors.push("Please enter a valid 10-digit mobile number");
//         }

//         if (!formData.age) {
//             errors.push("Age is required");
//         } else if (parseInt(formData.age) < 18 || parseInt(formData.age) > 100) {
//             errors.push("Age must be between 18 and 100");
//         }

//         if (!formData.qualification.trim()) {
//             errors.push("Qualification is required");
//         }

//         if (!formData.location.trim()) {
//             errors.push("Location is required");
//         }

//         if (!formData.identityProofNumber.trim()) {
//             errors.push("Identity Proof Number is required");
//         }

//         return errors;
//     };

//     const handleSubmitForm = async (e) => {
//         e.preventDefault();

//         const validationErrors = validateForm();
//         if (validationErrors.length > 0) {
//             toast.error(validationErrors[0]);
//             return;
//         }

//         setLoading(true);
//         try {
//             // Prepare data for backend with correct field names and types
//             const backendData = {
//                 fullName: formData.fullName,
//                 age: formData.age ? parseInt(formData.age) : null,
//                 email: formData.email,
//                 mobileNumber: formData.mobileNumber,
//                 qualification: formData.qualification,
//                 location: formData.location,
//                 occupationStatus: formData.occupationStatus,
//                 identityProofNumber: formData.identityProofNumber
//             };

//             console.log("Sending to backend:", backendData);

//             if (isEditing && editingCandidate) {
//                 // Try admin update endpoint first, fallback to general candidate update endpoint
//                 try {
//                     const response = await axiosInstance.put(`/api/admin/candidates/${editingCandidate.id}`, backendData);
//                     if (response.data) {
//                         await loadCandidatesFromBackend();
//                         toast.success('Candidate updated successfully');
//                         loadDailySummary();
//                     }
//                 } catch (err) {
//                     // Fallback to non-admin path (some backends expose PUT /api/candidates/{id})
//                     try {
//                         const response = await axiosInstance.put(`/api/candidates/${editingCandidate.id}`, backendData);
//                         if (response.data) {
//                             await loadCandidatesFromBackend();
//                             toast.success('Candidate updated successfully');
//                             loadDailySummary();
//                         }
//                     } catch (err2) {
//                         throw err2; // rethrow to outer catch
//                     }
//                 }
//             } else {
//                 const response = await axiosInstance.post('/api/admin/candidates', backendData);

//                 if (response.data) {
//                     await loadCandidatesFromBackend();
//                     toast.success('Candidate added successfully');
//                     loadDailySummary();
//                 }
//             }

//             setShowFormModal(false);
//         } catch (error) {
//             console.error('Error submitting form:', error);
//             console.error('Error details:', error.response?.data);
//             toast.error('Operation failed: ' + (error.response?.data?.message || error.message || 'Unknown error'));
//         } finally {
//             setLoading(false);
//         }
//     };

//     // Open delete confirmation modal
//     const handleDelete = (candidate) => {
//         setCandidateToDelete(candidate);
//         setShowDeleteModal(true);
//     };

//     // Confirm deletion
//     const confirmDelete = async () => {
//         if (!candidateToDelete) return;
//         setLoading(true);
//         try {
//             await axiosInstance.delete(`/api/admin/candidates/${candidateToDelete.id}`);
//             await loadCandidatesFromBackend();
//             toast.success('Candidate deleted successfully');
//             loadDailySummary();
//         } catch (error) {
//             console.error('Delete error:', error);
//             toast.error('Delete failed: ' + (error.response?.data?.message || error.message));
//         } finally {
//             setLoading(false);
//             setShowDeleteModal(false);
//             setCandidateToDelete(null);
//         }
//     };

//     // Export to Excel
//     const exportToExcel = async () => {
//         setExportLoading(true);
//         try {
//             // Build query parameters from current filters
//             const params = new URLSearchParams();
//             if (filters.qualification) params.append('qualification', filters.qualification);
//             if (filters.occupationStatus) params.append('occupationStatus', filters.occupationStatus);
//             if (filters.location) params.append('location', filters.location);

//             const response = await axiosInstance.get(`/api/admin/candidates/export-excel?${params}`, {
//                 responseType: 'blob'
//             });

//             // Create download link for the Excel file
//             const url = window.URL.createObjectURL(response.data);
//             const link = document.createElement('a');
//             link.href = url;

//             // Use .xlsx extension for Excel file
//             const today = new Date().toISOString().split('T')[0];
//             link.setAttribute('download', `candidates_export_${today}.xlsx`);

//             document.body.appendChild(link);
//             link.click();
//             link.remove();
//             window.URL.revokeObjectURL(url);

//             toast.success('Candidates exported to Excel successfully');
//         } catch (error) {
//             console.error('Export error:', error);
//             toast.error('Failed to export candidates');
//         } finally {
//             setExportLoading(false);
//         }
//     };

//     // Import from Excel
//     const handleImportExcel = async (event) => {
//         const file = event.target.files[0];
//         if (!file) return;

//         // Check if file is Excel format
//         const validExtensions = ['.xlsx', '.xls'];
//         const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));

//         if (!validExtensions.includes(fileExtension)) {
//             toast.error('Please select a valid Excel file (.xlsx or .xls)');
//             return;
//         }

//         // Check file size (max 10MB)
//         if (file.size > 10 * 1024 * 1024) {
//             toast.error('File size too large. Please select a file smaller than 10MB.');
//             return;
//         }

//         setImportLoading(true);
//         const loadingToast = toast.loading('Importing candidates...');

//         try {
//             const formData = new FormData();
//             formData.append('file', file);

//             const response = await axiosInstance.post('/api/admin/candidates/import-excel', formData, {
//                 headers: { 'Content-Type': 'multipart/form-data' }
//             });

//             if (response.data) {
//                 // Check if there were errors in import
//                 if (response.data.errors && response.data.errors.length > 0) {
//                     toast.error(`Import completed with ${response.data.errors.length} errors`, {
//                         id: loadingToast,
//                         duration: 5000
//                     });
//                 } else {
//                     toast.success(response.data.message || 'Candidates imported successfully', {
//                         id: loadingToast
//                     });
//                 }

//                 // Refresh data from backend after import
//                 await loadCandidatesFromBackend();
//                 await loadDailySummary();
//             }
//         } catch (error) {
//             console.error('Import error:', error);
//             const errorMessage = error.response?.data?.message || 'Failed to import candidates. Please try again.';
//             toast.error(errorMessage, { id: loadingToast });
//         } finally {
//             setImportLoading(false);
//             // Reset file input
//             event.target.value = '';
//         }
//     };

//     // Trigger file input click
//     const triggerFileInput = () => {
//         document.getElementById('excel-import-input').click();
//     };

//     return (
//         <div className="container-fluid py-4">
//             {/* Header */}
//             <div className="row mb-4">
//                 <div className="col">
//                     <div className="d-flex justify-content-between align-items-center">
//                         <div>
//                             <h1 className="h3 fw-bold text-primary">
//                                 <i className="bi bi-people-fill me-2"></i>
//                                 Admin Dashboard
//                             </h1>
//                             <p className="text-muted mb-0">
//                                 Manage all candidate profiles and data
//                             </p>
//                         </div>
//                         <div>
//                             <button
//                                 className="btn btn-success me-2"
//                                 onClick={exportToExcel}
//                                 disabled={exportLoading || loading}
//                             >
//                                 {exportLoading ? (
//                                     <>
//                                         <span className="spinner-border spinner-border-sm me-2" role="status"></span>
//                                         Exporting...
//                                     </>
//                                 ) : (
//                                     <>
//                                         <i className="bi bi-file-earmark-excel me-2"></i>
//                                         Export to Excel
//                                     </>
//                                 )}
//                             </button>
//                             <button
//                                 className="btn btn-outline-danger"
//                                 onClick={handleLogout}
//                                 disabled={loading}
//                             >
//                                 <i className="bi bi-box-arrow-right me-2"></i>
//                                 Logout
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {/* Statistics Cards */}
//             <div className="row mb-4">
//                 <div className="col-xl-3 col-md-6 mb-3">
//                     <div className="card bg-primary text-white">
//                         <div className="card-body">
//                             <div className="d-flex justify-content-between">
//                                 <div>
//                                     <h6 className="card-title">Total Candidates</h6>
//                                     <h3 className="mb-0">{pagination.totalElements}</h3>
//                                 </div>
//                                 <div className="align-self-center">
//                                     <i className="bi bi-people-fill fs-1"></i>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//                 <div className="col-xl-3 col-md-6 mb-3">
//                     <div className="card bg-success text-white">
//                         <div className="card-body">
//                             <div className="d-flex justify-content-between">
//                                 <div>
//                                     <h6 className="card-title">Available</h6>
//                                     <h3 className="mb-0">
//                                         {allCandidates.filter(c => c.occupationStatus === "Available").length}
//                                     </h3>
//                                 </div>
//                                 <div className="align-self-center">
//                                     <i className="bi bi-person-check fs-1"></i>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//                 <div className="col-xl-3 col-md-6 mb-3">
//                     <div className="card bg-info text-white">
//                         <div className="card-body">
//                             <div className="d-flex justify-content-between">
//                                 <div>
//                                     <h6 className="card-title">Today's Registrations — {dailySummary.date || new Date().toISOString().split('T')[0]}</h6>
//                                     <h3 className="mb-0">{dailySummary.newRegistrations}</h3>
//                                 </div>
//                                 <div className="align-self-center">
//                                     <i className="bi bi-calendar-check fs-1"></i>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//                 <div className="col-xl-3 col-md-6 mb-3">
//                     <div className="card bg-warning text-dark">
//                         <div className="card-body">
//                             <div className="d-flex justify-content-between">
//                                 <div>
//                                     <h6 className="card-title">Documents Ready</h6>
//                                     <h3 className="mb-0">
//                                         {allCandidates.filter(c => c.resume === "Uploaded" && c.idProof === "Uploaded").length}
//                                     </h3>
//                                 </div>
//                                 <div className="align-self-center">
//                                     <i className="bi bi-file-check fs-1"></i>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {/* Export/Import Actions Card */}
//             <div className="card shadow mb-4">
//                 <div className="card-header bg-light">
//                     <h5 className="card-title mb-0">
//                         <i className="bi bi-file-earmark-spreadsheet me-2"></i>
//                         Bulk Operations
//                     </h5>
//                 </div>
//                 <div className="card-body">
//                     <div className="row g-3">
//                         <div className="col-md-6">
//                             <div className="d-flex gap-2 align-items-center">
//                                 <button
//                                     className="btn btn-success"
//                                     onClick={exportToExcel}
//                                     disabled={exportLoading || loading}
//                                 >
//                                     {exportLoading ? (
//                                         <>
//                                             <span className="spinner-border spinner-border-sm me-2" role="status"></span>
//                                             Exporting...
//                                         </>
//                                     ) : (
//                                         <>
//                                             <i className="bi bi-file-earmark-excel me-2"></i>
//                                             Export to Excel
//                                         </>
//                                     )}
//                                 </button>
//                                 <small className="text-muted">
//                                     Exports filtered data to Excel format (.xlsx)
//                                 </small>
//                             </div>
//                         </div>
//                         <div className="col-md-6">
//                             <div className="d-flex gap-2 align-items-center">
//                                 <button
//                                     className="btn btn-primary"
//                                     onClick={triggerFileInput}
//                                     disabled={importLoading || loading}
//                                 >
//                                     {importLoading ? (
//                                         <>
//                                             <span className="spinner-border spinner-border-sm me-2" role="status"></span>
//                                             Importing...
//                                         </>
//                                     ) : (
//                                         <>
//                                             <i className="bi bi-upload me-2"></i>
//                                             Import from Excel
//                                         </>
//                                     )}
//                                 </button>
//                                 <input
//                                     id="excel-import-input"
//                                     type="file"
//                                     accept=".xlsx,.xls"
//                                     onChange={handleImportExcel}
//                                     style={{ display: 'none' }}
//                                 />
//                                 <small className="text-muted">
//                                     Bulk import candidates from Excel file
//                                 </small>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {/* Filters Card */}
//             <div className="card shadow mb-4">
//                 <div className="card-header bg-light">
//                     <h5 className="card-title mb-0">
//                         <i className="bi bi-funnel me-2"></i>
//                         Filters
//                     </h5>
//                 </div>
//                 <div className="card-body">
//                     <div className="row g-3">
//                         {/* Name Search with Debounce */}
//                         <div className="col-md-3">
//                             <label className="form-label fw-semibold">Search by Name</label>
//                             <input
//                                 type="text"
//                                 name="name"
//                                 className="form-control"
//                                 placeholder="Enter candidate name..."
//                                 value={searchInput}
//                                 onChange={handleSearchChange}
//                                 disabled={loading}
//                             />
//                         </div>

//                         {/* Qualification Filter */}
//                         <div className="col-md-2">
//                             <label className="form-label fw-semibold">Qualification</label>
//                             <select
//                                 name="qualification"
//                                 className="form-select"
//                                 value={filters.qualification}
//                                 onChange={handleFilterChange}
//                                 disabled={loading}
//                             >
//                                 <option value="">All Qualifications</option>
//                                 {filterOptions.qualifications.map(qual => (
//                                     <option key={qual} value={qual}>{qual}</option>
//                                 ))}
//                             </select>
//                         </div>

//                         {/* Location Filter */}
//                         <div className="col-md-2">
//                             <label className="form-label fw-semibold">Location</label>
//                             <select
//                                 name="location"
//                                 className="form-select"
//                                 value={filters.location}
//                                 onChange={handleFilterChange}
//                                 disabled={loading}
//                             >
//                                 <option value="">All Locations</option>
//                                 {filterOptions.locations.map(location => (
//                                     <option key={location} value={location}>{location}</option>
//                                 ))}
//                             </select>
//                         </div>

//                         {/* Status Filter */}
//                         <div className="col-md-2">
//                             <label className="form-label fw-semibold">Status</label>
//                             <select
//                                 name="occupationStatus"
//                                 className="form-select"
//                                 value={filters.occupationStatus}
//                                 onChange={handleFilterChange}
//                                 disabled={loading}
//                             >
//                                 <option value="">All Status</option>
//                                 {filterOptions.occupationStatuses.map(status => (
//                                     <option key={status} value={status}>{status}</option>
//                                 ))}
//                             </select>
//                         </div>

//                         {/* Age Filter */}
//                         <div className="col-md-2">
//                             <label className="form-label fw-semibold">Age</label>
//                             <select
//                                 name="age"
//                                 className="form-select"
//                                 value={filters.age}
//                                 onChange={handleFilterChange}
//                                 disabled={loading}
//                             >
//                                 <option value="">All Ages</option>
//                                 {filterOptions.ages.map(age => (
//                                     <option key={age} value={age}>{age}</option>
//                                 ))}
//                             </select>
//                         </div>

//                         {/* Clear Filters Button */}
//                         <div className="col-md-1 d-flex align-items-end">
//                             <button
//                                 className="btn btn-outline-secondary w-100"
//                                 onClick={clearFilters}
//                                 disabled={loading}
//                                 title="Clear all filters"
//                             >
//                                 <i className="bi bi-arrow-clockwise"></i>
//                                 <span className="d-none d-lg-inline ms-1">Clear</span>
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//             </div>

//             {/* Candidates Table */}
//             <div className="card shadow">
//                 <div className="card-header bg-light d-flex justify-content-between align-items-center">
//                     <h5 className="card-title mb-0">
//                         <i className="bi bi-list-ul me-2"></i>
//                         Registered Candidates
//                         {pagination.totalElements > 0 && (
//                             <span className="badge bg-primary ms-2">{pagination.totalElements}</span>
//                         )}
//                     </h5>
//                     <div>
//                         {loading && (
//                             <span className="text-muted me-3">
//                                 <i className="bi bi-hourglass-split me-1"></i>
//                                 Loading...
//                             </span>
//                         )}
//                         <button className="btn btn-primary btn-sm me-2" onClick={handleOpenAdd} disabled={loading} title="Add Candidate">
//                             <i className="bi bi-person-plus me-1"></i>
//                             Add Candidate
//                         </button>
//                         <button
//                             className="btn btn-primary btn-sm me-2"
//                             onClick={handleRefresh}
//                             disabled={loading}
//                         >
//                             <i className="bi bi-arrow-clockwise me-1"></i>
//                             Refresh
//                         </button>
//                     </div>
//                 </div>
//                 <div className="card-body p-0">
//                     {loading ? (
//                         <div className="text-center py-5">
//                             <div className="spinner-border text-primary" role="status">
//                                 <span className="visually-hidden">Loading...</span>
//                             </div>
//                             <p className="mt-2 text-muted">Loading candidates...</p>
//                         </div>
//                     ) : candidates.length > 0 ? (
//                         <>
//                             <div className="table-responsive">
//                                 <table className="table table-hover mb-0">
//                                     <thead className="table-light">
//                                         <tr>
//                                             <th>ID</th>
//                                             <th>Name</th>
//                                             <th>Email</th>
//                                             <th>Mobile</th>
//                                             <th>Age</th>
//                                             <th>Qualification</th>
//                                             <th>Location</th>
//                                             <th>Status</th>
//                                             <th>ID Proof Number</th>
//                                             <th>Resume</th>
//                                             <th>ID Proof</th>
//                                             <th>Registration Date</th>
//                                             <th>Actions</th>
//                                         </tr>
//                                     </thead>
//                                     <tbody>
//                                         {candidates.map(candidate => (
//                                             <tr key={candidate.id}>
//                                                 <td className="fw-semibold">#{candidate.id}</td>
//                                                 <td>
//                                                     <div className="d-flex align-items-center">
//                                                         <i className="bi bi-person-circle text-muted me-2"></i>
//                                                         {candidate.name}
//                                                     </div>
//                                                 </td>
//                                                 <td>{candidate.email}</td>
//                                                 <td>{candidate.mobile}</td>
//                                                 <td>{candidate.age}</td>
//                                                 <td>{candidate.qualification}</td>
//                                                 <td>
//                                                     <span className="badge bg-light text-dark">
//                                                         <i className="bi bi-geo-alt me-1"></i>
//                                                         {candidate.location}
//                                                     </span>
//                                                 </td>
//                                                 <td>
//                                                     <span className={`badge ${getStatusBadge(candidate.occupationStatus)}`}>
//                                                         {candidate.occupationStatus}
//                                                     </span>
//                                                 </td>
//                                                 <td>
//                                                     <small>{candidate.identityProofNumber}</small>
//                                                 </td>
//                                                 <td>
//                                                     <span className={`badge ${getDocumentBadge(candidate.resume)}`}>
//                                                         {candidate.resume}
//                                                     </span>
//                                                 </td>
//                                                 <td>
//                                                     <span className={`badge ${getDocumentBadge(candidate.idProof)}`}>
//                                                         {candidate.idProof}
//                                                     </span>
//                                                 </td>
//                                                 <td>{candidate.registrationDate}</td>
//                                                 <td>
//                                                     <div className="d-flex gap-2">
//                                                         <button
//                                                             className="btn btn-primary btn-sm px-3 py-2 d-flex align-items-center gap-1 shadow-sm"
//                                                             style={{
//                                                                 borderRadius: '8px',
//                                                                 fontSize: '0.875rem',
//                                                                 fontWeight: '500',
//                                                                 transition: 'all 0.2s ease'
//                                                             }}
//                                                             onClick={() => handleOpenEdit(candidate)}
//                                                             aria-label={`Edit ${candidate.name}`}
//                                                             onMouseEnter={(e) => {
//                                                                 e.target.style.transform = 'translateY(-1px)';
//                                                                 e.target.style.boxShadow = '0 4px 8px rgba(13, 110, 253, 0.25)';
//                                                             }}
//                                                             onMouseLeave={(e) => {
//                                                                 e.target.style.transform = 'translateY(0)';
//                                                                 e.target.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.12)';
//                                                             }}
//                                                         >
//                                                             <i className="bi bi-pencil-square"></i>
//                                                             <span>Edit</span>
//                                                         </button>

//                                                         <button
//                                                             className="btn btn-danger btn-sm px-3 py-2 d-flex align-items-center gap-1 shadow-sm"
//                                                             style={{
//                                                                 borderRadius: '8px',
//                                                                 fontSize: '0.875rem',
//                                                                 fontWeight: '500',
//                                                                 transition: 'all 0.2s ease'
//                                                             }}
//                                                             onClick={() => handleDelete(candidate)}
//                                                             aria-label={`Delete ${candidate.name}`}
//                                                             onMouseEnter={(e) => {
//                                                                 e.target.style.transform = 'translateY(-1px)';
//                                                                 e.target.style.boxShadow = '0 4px 8px rgba(220, 53, 69, 0.25)';
//                                                             }}
//                                                             onMouseLeave={(e) => {
//                                                                 e.target.style.transform = 'translateY(0)';
//                                                                 e.target.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.12)';
//                                                             }}
//                                                         >
//                                                             <i className="bi bi-trash3"></i>
//                                                             <span>Delete</span>
//                                                         </button>
//                                                     </div>
//                                                 </td>
//                                             </tr>
//                                         ))}
//                                     </tbody>
//                                 </table>
//                             </div>

//                             {/* Pagination */}
//                             {pagination.totalPages > 1 && (
//                                 <div className="card-footer">
//                                     <div className="d-flex justify-content-between align-items-center">
//                                         <div>
//                                             <small className="text-muted">
//                                                 Showing {((pagination.currentPage - 1) * pagination.pageSize) + 1} to{" "}
//                                                 {Math.min(pagination.currentPage * pagination.pageSize, pagination.totalElements)} of{" "}
//                                                 {pagination.totalElements} candidates
//                                             </small>
//                                         </div>
//                                         <nav>
//                                             <ul className="pagination mb-0">
//                                                 <li className={`page-item ${pagination.currentPage === 1 ? 'disabled' : ''}`}>
//                                                     <button
//                                                         className="page-link"
//                                                         onClick={() => handlePageChange(pagination.currentPage - 1)}
//                                                         disabled={pagination.currentPage === 1 || loading}
//                                                     >
//                                                         Previous
//                                                     </button>
//                                                 </li>
//                                                 {renderPagination()}
//                                                 <li className={`page-item ${pagination.currentPage === pagination.totalPages ? 'disabled' : ''}`}>
//                                                     <button
//                                                         className="page-link"
//                                                         onClick={() => handlePageChange(pagination.currentPage + 1)}
//                                                         disabled={pagination.currentPage === pagination.totalPages || loading}
//                                                     >
//                                                         Next
//                                                     </button>
//                                                 </li>
//                                             </ul>
//                                         </nav>
//                                     </div>
//                                 </div>
//                             )}
//                         </>
//                     ) : (
//                         <div className="text-center py-5">
//                             <i className="bi bi-search display-4 text-muted"></i>
//                             <h5 className="mt-3">No candidates found</h5>
//                             <p className="text-muted">
//                                 {Object.values(filters).some(f => f) || searchInput
//                                     ? "Try adjusting your filters"
//                                     : "No registered candidates available"
//                                 }
//                             </p>
//                             {(Object.values(filters).some(f => f) || searchInput) && (
//                                 <button
//                                     className="btn btn-primary mt-2"
//                                     onClick={clearFilters}
//                                 >
//                                     Clear Filters
//                                 </button>
//                             )}
//                         </div>
//                     )}
//                 </div>
//             </div>

//             {/* Add / Edit Modal */}
//             {showFormModal && (
//                 <div className="modal-backdrop fade show" />,
//                 <div className="modal fade show d-block" tabIndex="-1" role="dialog">
//                     <div className="modal-dialog modal-lg" role="document">
//                         <div className="modal-content">
//                             <div className="modal-header">
//                                 <h5 className="modal-title">{isEditing ? 'Edit Candidate' : 'Add Candidate'}</h5>
//                                 <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowFormModal(false)}></button>
//                             </div>
//                             <form onSubmit={handleSubmitForm}>
//                                 <div className="modal-body">
//                                     <div className="row g-3">
//                                         <div className="col-md-6">
//                                             <label className="form-label">Full Name <span className="text-danger">*</span></label>
//                                             <input
//                                                 name="fullName"
//                                                 value={formData.fullName}
//                                                 onChange={handleFormChange}
//                                                 required
//                                                 className="form-control"
//                                                 placeholder="Enter full name"
//                                             />
//                                         </div>
//                                         <div className="col-md-3">
//                                             <label className="form-label">Age <span className="text-danger">*</span></label>
//                                             <input
//                                                 name="age"
//                                                 value={formData.age}
//                                                 onChange={handleFormChange}
//                                                 type="number"
//                                                 min="18"
//                                                 max="100"
//                                                 required
//                                                 className="form-control"
//                                                 placeholder="Age"
//                                             />
//                                         </div>
//                                         <div className="col-md-3">
//                                             <label className="form-label">Mobile <span className="text-danger">*</span></label>
//                                             <input
//                                                 name="mobileNumber"
//                                                 value={formData.mobileNumber}
//                                                 onChange={handleFormChange}
//                                                 className="form-control"
//                                                 placeholder="10-digit mobile"
//                                                 maxLength="10"
//                                                 required
//                                             />
//                                         </div>
//                                         <div className="col-md-6">
//                                             <label className="form-label">Email <span className="text-danger">*</span></label>
//                                             <input
//                                                 name="email"
//                                                 value={formData.email}
//                                                 onChange={handleFormChange}
//                                                 type="email"
//                                                 className="form-control"
//                                                 placeholder="email@example.com"
//                                                 required
//                                             />
//                                         </div>
//                                         <div className="col-md-6">
//                                             <label className="form-label">Identity Proof Number <span className="text-danger">*</span></label>
//                                             <input
//                                                 name="identityProofNumber"
//                                                 value={formData.identityProofNumber}
//                                                 onChange={handleFormChange}
//                                                 required
//                                                 className="form-control"
//                                                 placeholder="Enter ID proof number"
//                                             />
//                                         </div>
//                                         <div className="col-md-6">
//                                             <label className="form-label">Qualification <span className="text-danger">*</span></label>
//                                             <select
//                                                 name="qualification"
//                                                 value={formData.qualification}
//                                                 onChange={handleFormChange}
//                                                 className="form-select"
//                                                 required
//                                             >
//                                                 <option value="">Select Qualification</option>
//                                                 <option value="10th">10th</option>
//                                                 <option value="12th">12th</option>
//                                                 <option value="Graduate">Graduate</option>
//                                                 <option value="Postgraduate">Postgraduate</option>
//                                             </select>
//                                         </div>
//                                         <div className="col-md-6">
//                                             <label className="form-label">Location <span className="text-danger">*</span></label>
//                                             <input
//                                                 name="location"
//                                                 value={formData.location}
//                                                 onChange={handleFormChange}
//                                                 className="form-control"
//                                                 placeholder="City or State"
//                                                 required
//                                             />
//                                         </div>
//                                         <div className="col-md-6">
//                                             <label className="form-label">Occupation Status <span className="text-danger">*</span></label>
//                                             <select
//                                                 name="occupationStatus"
//                                                 value={formData.occupationStatus}
//                                                 onChange={handleFormChange}
//                                                 className="form-select"
//                                                 required
//                                             >
//                                                 <option value="Available">Available</option>
//                                                 <option value="Working">Working</option>
//                                                 <option value="Not Available">Not Available</option>
//                                                 <option value="Not Looking">Not Looking</option>
//                                             </select>
//                                         </div>
//                                         <div className="col-12">
//                                             <small className="text-muted">
//                                                 <span className="text-danger">*</span> Required fields
//                                             </small>
//                                         </div>
//                                     </div>
//                                 </div>
//                                 <div className="modal-footer">
//                                     <button type="button" className="btn btn-secondary" onClick={() => setShowFormModal(false)}>Cancel</button>
//                                     <button type="submit" className="btn btn-primary" disabled={loading}>
//                                         {loading ? (
//                                             <>
//                                                 <span className="spinner-border spinner-border-sm me-2" role="status"></span>
//                                                 {isEditing ? 'Updating...' : 'Adding...'}
//                                             </>
//                                         ) : (
//                                             isEditing ? 'Update' : 'Add'
//                                         )}
//                                     </button>
//                                 </div>
//                             </form>
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {/* Delete Confirmation Modal */}
//             {showDeleteModal && (
//                 <div className="modal fade show d-block" tabIndex="-1" role="dialog">
//                     <div className="modal-dialog modal-sm" role="document">
//                         <div className="modal-content">
//                             <div className="modal-header">
//                                 <h5 className="modal-title text-danger">Confirm Delete</h5>
//                                 <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowDeleteModal(false)}></button>
//                             </div>
//                             <div className="modal-body">
//                                 <p>Are you sure you want to delete <strong>{candidateToDelete?.name}</strong>? This action cannot be undone.</p>
//                             </div>
//                             <div className="modal-footer">
//                                 <button className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>Cancel</button>
//                                 <button className="btn btn-danger" onClick={confirmDelete} disabled={loading}>
//                                     {loading ? (
//                                         <>
//                                             <span className="spinner-border spinner-border-sm me-2" role="status"></span>
//                                             Deleting...
//                                         </>
//                                     ) : (
//                                         'Delete'
//                                     )}
//                                 </button>
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// export default AdminDashboard;


import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from 'react-hot-toast';
import axiosInstance from "../../api/axiosInstance";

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
        fullName: "",
        age: "",
        email: "",
        mobileNumber: "",
        qualification: "",
        location: "",
        occupationStatus: "Available"
    });
    const [resumeFile, setResumeFile] = useState(null);
    const [idProofFile, setIdProofFile] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [candidateToDelete, setCandidateToDelete] = useState(null);
    const [dailySummary, setDailySummary] = useState({
        date: "",
        newRegistrations: 0
    });
    const [importLoading, setImportLoading] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);

    // Debounce hook for search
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

    // Check admin authentication
    useEffect(() => {
        const storedRole = localStorage.getItem("role");
        const token = localStorage.getItem("token");

        if (!storedRole || storedRole !== "ROLE_ADMIN" || !token) {
            toast.error("Please login as admin first");
            setTimeout(() => navigate("/admin/login"), 1500);
            return;
        }

        loadCandidatesFromBackend();
    }, [navigate]);

    // Apply filters and search
    useEffect(() => {
        applyFiltersAndSearch();
    }, [filters, debouncedSearchTerm, allCandidates]);

    // Load candidates from backend API only
    const loadCandidatesFromBackend = async () => {
        setLoading(true);
        try {
            const response = await axiosInstance.get('/api/admin/candidates');

            let rawCandidates = [];
            if (response.data) {
                if (Array.isArray(response.data)) {
                    rawCandidates = response.data;
                } else if (Array.isArray(response.data.content)) {
                    rawCandidates = response.data.content;
                    setPagination(prev => ({
                        ...prev,
                        totalElements: response.data.totalElements || rawCandidates.length,
                        totalPages: response.data.totalPages || Math.ceil((response.data.totalElements || rawCandidates.length) / prev.pageSize),
                        currentPage: (response.data.currentPage != null) ? response.data.currentPage : prev.currentPage
                    }));
                } else {
                    throw new Error('Invalid response format from backend');
                }
            }

            const candidateData = rawCandidates.map(candidate => ({
                id: candidate.id,
                name: candidate.fullName || candidate.name || "N/A",
                age: candidate.age || "N/A",
                email: candidate.email || "N/A",
                mobile: candidate.mobileNumber || "N/A",
                qualification: candidate.qualification || "N/A",
                location: candidate.location || "N/A",
                occupationStatus: candidate.occupationStatus || "Not Available",
                identityProofNumber: candidate.identityProofNumber || "N/A",
                registrationDate: candidate.createdAt ? new Date(candidate.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
                resume: (candidate.resumeBase64 || candidate.resumeFilename || candidate.resumePath) ? "Uploaded" : "Not Uploaded",
                idProof: (candidate.idProofBase64 || candidate.idProofFilename) ? "Uploaded" : "Not Uploaded"
            }));

            setAllCandidates(candidateData);
            loadFilterOptions(candidateData);
            setPagination(prev => ({ ...prev, totalElements: candidateData.length }));

            try {
                const today = new Date().toISOString().split('T')[0];
                const todayCount = (candidateData || []).filter(c => c.registrationDate === today).length;
                setDailySummary({ date: today, newRegistrations: todayCount });
            } catch (e) {
                console.error('Error computing today summary:', e);
            }
            toast.success("Candidates loaded successfully");
        } catch (error) {
            console.error("Error loading candidates from backend:", error);
            toast.error("Failed to load candidates from server");
            setAllCandidates([]);
            setFilterOptions({
                qualifications: [],
                locations: [],
                occupationStatuses: [],
                ages: []
            });
        } finally {
            setLoading(false);
        }
    };

    // Load daily summary
    const loadDailySummary = async () => {
        try {
            const today = new Date().toISOString().split('T')[0];
            const todayCandidates = allCandidates.filter(candidate =>
                candidate.registrationDate === today
            );
            setDailySummary({
                date: today,
                newRegistrations: todayCandidates.length
            });
        } catch (error) {
            console.error("Error loading daily summary:", error);
        }
    };

    // Apply filters and search to backend data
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

    // Handle pagination
    useEffect(() => {
        if (filteredCandidates.length > 0) {
            const startIndex = (pagination.currentPage - 1) * pagination.pageSize;
            const endIndex = startIndex + pagination.pageSize;
            const paginatedCandidates = filteredCandidates.slice(startIndex, endIndex);
            setCandidates(paginatedCandidates);
        }
    }, [pagination.currentPage, filteredCandidates, pagination.pageSize]);

    // Load filter options from backend data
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
        localStorage.removeItem("token");
        localStorage.removeItem("role");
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
        loadCandidatesFromBackend().finally(() => {
            toast.dismiss(loadingToast);
            toast.success("Candidates refreshed successfully");
        });
    };

    // Open Add Candidate modal
    const handleOpenAdd = () => {
        setIsEditing(false);
        setEditingCandidate(null);
        setFormData({
            fullName: "",
            age: "",
            email: "",
            mobileNumber: "",
            qualification: "",
            location: "",
            occupationStatus: "Available"
        });
        setResumeFile(null);
        setIdProofFile(null);
        setShowFormModal(true);
    };

    const handleOpenEdit = (candidate) => {
        setIsEditing(true);
        setEditingCandidate(candidate);
        setFormData({
            fullName: candidate.name || "",
            age: candidate.age || "",
            email: candidate.email || "",
            mobileNumber: candidate.mobile || "",
            qualification: candidate.qualification || "",
            location: candidate.location || "",
            occupationStatus: candidate.occupationStatus || "Available"
        });
        setResumeFile(null);
        setIdProofFile(null);
        setShowFormModal(true);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e, fileType) => {
        const file = e.target.files[0];
        if (file) {
            // Check file size (max 10MB)
            if (file.size > 10 * 1024 * 1024) {
                toast.error('File size too large. Please select a file smaller than 10MB.');
                e.target.value = ''; // Reset file input
                return;
            }

            if (fileType === 'resume') {
                setResumeFile(file);
                toast.success('Resume file selected');
            } else if (fileType === 'idProof') {
                setIdProofFile(file);
                toast.success('ID Proof file selected');
            }
        }
    };

    // Check if email already exists
    const checkEmailExists = async (email) => {
        try {
            const response = await axiosInstance.get(`/api/admin/candidates/check-email?email=${encodeURIComponent(email)}`);
            return response.data.exists || false;
        } catch (error) {
            console.error('Error checking email:', error);
            return false;
        }
    };

    // Form validation function
    const validateForm = async () => {
        const errors = [];

        if (!formData.fullName.trim()) {
            errors.push("Name is required");
        }

        if (!formData.email.trim()) {
            errors.push("Email is required");
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            errors.push("Please enter a valid email address");
        } else if (!isEditing) {
            // Check email existence only for new candidates
            const emailExists = await checkEmailExists(formData.email);
            if (emailExists) {
                errors.push("Email already exists. Please use a different email address.");
            }
        }

        if (!formData.mobileNumber.trim()) {
            errors.push("Mobile number is required");
        } else if (!/^[0-9]{10}$/.test(formData.mobileNumber.replace(/\D/g, ''))) {
            errors.push("Please enter a valid 10-digit mobile number");
        }

        if (!formData.age) {
            errors.push("Age is required");
        } else if (parseInt(formData.age) < 18 || parseInt(formData.age) > 100) {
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

        const validationErrors = await validateForm();
        if (validationErrors.length > 0) {
            toast.error(validationErrors[0]);
            return;
        }

        setLoading(true);
        try {
            // Prepare data for backend - ONLY the required fields
            const backendData = {
                fullName: formData.fullName.trim(),
                age: formData.age ? parseInt(formData.age) : null,
                email: formData.email.trim(),
                mobileNumber: formData.mobileNumber.trim(),
                qualification: formData.qualification.trim(),
                location: formData.location.trim(),
                occupationStatus: formData.occupationStatus
            };

            // Only add file fields if files are selected
            if (resumeFile) {
                backendData.resumeBase64 = await convertFileToBase64(resumeFile);
                backendData.resumeFilename = resumeFile.name;
                backendData.resumeContentType = resumeFile.type;
            }

            if (idProofFile) {
                backendData.idProofBase64 = await convertFileToBase64(idProofFile);
                backendData.idProofFilename = idProofFile.name;
                backendData.idProofContentType = idProofFile.type;
            }

            console.log("Submitting candidate data:", backendData);

            let response;

            if (isEditing && editingCandidate) {
                // For updates
                response = await axiosInstance.put(
                    `/api/candidates/${editingCandidate.id}`,
                    backendData
                );

                if (response && response.data) {
                    await loadCandidatesFromBackend();
                    toast.success('Candidate updated successfully');
                    loadDailySummary();
                    setShowFormModal(false);
                }
            } else {
                // For new candidates
                response = await axiosInstance.post(
                    '/api/admin/candidates',
                    backendData
                );

                if (response && response.data) {
                    console.log("Candidate created successfully:", response.data);
                    await loadCandidatesFromBackend();
                    toast.success('Candidate added successfully');
                    loadDailySummary();
                    setShowFormModal(false);
                }
            }

        } catch (error) {
            console.error('Error submitting form:', error);

            let errorMessage = 'Operation failed: ';

            if (error.response) {
                if (error.response.status === 400) {
                    if (error.response.data?.error?.includes('Email already exists')) {
                        errorMessage = 'Email already exists. Please use a different email address.';
                    } else if (error.response.data?.error) {
                        errorMessage = error.response.data.error;
                    } else if (error.response.data?.message) {
                        errorMessage = error.response.data.message;
                    } else {
                        errorMessage = 'Validation error. Please check all fields.';
                    }
                } else if (error.response.data?.error) {
                    errorMessage = error.response.data.error;
                } else if (error.response.data?.message) {
                    errorMessage = error.response.data.message;
                } else {
                    errorMessage = `Server error (${error.response.status})`;
                }
            } else if (error.request) {
                errorMessage = 'No response from server. Please check your connection.';
            } else {
                errorMessage = error.message;
            }

            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    // Helper function to convert file to Base64
    const convertFileToBase64 = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = error => reject(error);
        });
    };
    // Separate function to upload files
    const uploadFiles = async (candidateId, resumeFile, idProofFile) => {
        try {
            const uploadPromises = [];

            if (resumeFile) {
                const resumeFormData = new FormData();
                resumeFormData.append('file', resumeFile);

                uploadPromises.push(
                    axiosInstance.post(`/api/admin/candidates/${candidateId}/upload-resume`, resumeFormData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    }).then(() => {
                        console.log('Resume uploaded successfully');
                    }).catch(error => {
                        console.error('Resume upload failed:', error);
                        throw new Error('Resume upload failed');
                    })
                );
            }

            if (idProofFile) {
                const idProofFormData = new FormData();
                idProofFormData.append('file', idProofFile);

                uploadPromises.push(
                    axiosInstance.post(`/api/admin/candidates/${candidateId}/upload-id-proof`, idProofFormData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    }).then(() => {
                        console.log('ID Proof uploaded successfully');
                    }).catch(error => {
                        console.error('ID Proof upload failed:', error);
                        throw new Error('ID Proof upload failed');
                    })
                );
            }

            if (uploadPromises.length > 0) {
                await Promise.all(uploadPromises);
                toast.success('Files uploaded successfully');
            }
        } catch (error) {
            console.error('File upload error:', error);
            toast.error('Files uploaded with errors: ' + error.message);
        }
    };

    // Open delete confirmation modal
    const handleDelete = (candidate) => {
        setCandidateToDelete(candidate);
        setShowDeleteModal(true);
    };

    // Confirm deletion
    const confirmDelete = async () => {
        if (!candidateToDelete) return;
        
        const candidateName = candidateToDelete.name;
        const candidateEmail = candidateToDelete.email;
        
        setLoading(true);
        const loadingToast = toast.loading(`Deleting candidate ${candidateName}...`);
        
        try {
            await axiosInstance.delete(`/api/admin/candidates/${candidateToDelete.id}`);
            
            // Reload candidates from backend to get fresh data
            await loadCandidatesFromBackend();
            
            toast.success(
                `Candidate ${candidateName} (${candidateEmail}) deleted successfully. ` +
                `Their account has been removed.`,
                { id: loadingToast, duration: 4000 }
            );
            
            // Refresh daily summary
            loadDailySummary();
        } catch (error) {
            console.error('Delete error:', error);
            const errorMessage = error.response?.data?.error || 
                                error.response?.data?.message || 
                                error.message || 
                                'Unknown error occurred';
            toast.error(`Failed to delete candidate: ${errorMessage}`, { id: loadingToast });
        } finally {
            setLoading(false);
            setShowDeleteModal(false);
            setCandidateToDelete(null);
        }
    };

    // Export to Excel - Only works when candidates data is available
    const exportToExcel = async () => {
        // Check if there are candidates to export
        if (allCandidates.length === 0) {
            toast.error('No candidate data available to export');
            return;
        }

        setExportLoading(true);
        try {
            // Build query parameters from current filters
            const params = new URLSearchParams();
            if (filters.qualification) params.append('qualification', filters.qualification);
            if (filters.occupationStatus) params.append('occupationStatus', filters.occupationStatus);
            if (filters.location) params.append('location', filters.location);

            const response = await axiosInstance.get(`/api/admin/candidates/export-excel?${params}`, {
                responseType: 'blob'
            });

            // Create download link for the Excel file
            const url = window.URL.createObjectURL(response.data);
            const link = document.createElement('a');
            link.href = url;

            // Use .xlsx extension for Excel file
            const today = new Date().toISOString().split('T')[0];
            link.setAttribute('download', `candidates_export_${today}.xlsx`);

            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.success('Candidates exported to Excel successfully');
        } catch (error) {
            console.error('Export error:', error);

            let errorMessage = 'Failed to export candidates';
            if (error.response?.status === 404) {
                errorMessage = 'Export feature is not available on the server';
            } else if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            }

            toast.error(errorMessage);
        } finally {
            setExportLoading(false);
        }
    };

    // Import from Excel
    const handleImportExcel = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        // Check if file is Excel format
        const validExtensions = ['.xlsx', '.xls'];
        const fileExtension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));

        if (!validExtensions.includes(fileExtension)) {
            toast.error('Please select a valid Excel file (.xlsx or .xls)');
            return;
        }

        // Check file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
            toast.error('File size too large. Please select a file smaller than 10MB.');
            return;
        }

        setImportLoading(true);
        const loadingToast = toast.loading('Importing candidates from Excel...');

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await axiosInstance.post('/api/admin/candidates/import-excel', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (response.data) {
                // Check response format
                if (response.data.success) {
                    const importedCount = response.data.importedCount || 0;
                    toast.success(`Successfully imported ${importedCount} candidates`, {
                        id: loadingToast
                    });
                } else if (response.data.message) {
                    toast.success(response.data.message, {
                        id: loadingToast
                    });
                } else {
                    toast.success('Candidates imported successfully', {
                        id: loadingToast
                    });
                }

                // Refresh data from backend after import
                await loadCandidatesFromBackend();
                await loadDailySummary();
            }
        } catch (error) {
            console.error('Import error:', error);
            let errorMessage = 'Failed to import candidates. ';

            if (error.response?.data?.message) {
                errorMessage += error.response.data.message;
            } else if (error.response?.data?.error) {
                errorMessage += error.response.data.error;
            } else {
                errorMessage += 'Please check the file format and try again.';
            }

            toast.error(errorMessage, {
                id: loadingToast,
                duration: 6000
            });
        } finally {
            setImportLoading(false);
            // Reset file input
            event.target.value = '';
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
                                Manage all candidate profiles and data
                            </p>
                        </div>
                        <div>
                            <button
                                className="btn btn-success me-2"
                                onClick={exportToExcel}
                                disabled={exportLoading || loading || allCandidates.length === 0}
                                title={allCandidates.length === 0 ? "No candidates available to export" : "Export to Excel"}
                            >
                                {exportLoading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                        Exporting...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-file-earmark-excel me-2"></i>
                                        Export to Excel
                                    </>
                                )}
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

            {/* Statistics Cards */}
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
                                        {allCandidates.filter(c => c.occupationStatus === "Available").length}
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
                                    <h6 className="card-title">Today's Registrations — {dailySummary.date || new Date().toISOString().split('T')[0]}</h6>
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
                                        {allCandidates.filter(c => c.resume === "Uploaded" && c.idProof === "Uploaded").length}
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

            {/* Export/Import Actions Card */}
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
                                    disabled={exportLoading || loading || allCandidates.length === 0}
                                    title={allCandidates.length === 0 ? "No candidates available to export" : "Export to Excel"}
                                >
                                    {exportLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                            Exporting...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-file-earmark-excel me-2"></i>
                                            Export to Excel
                                        </>
                                    )}
                                </button>
                                <small className="text-muted">
                                    {allCandidates.length === 0
                                        ? "Export available when candidates data is present"
                                        : "Exports filtered data to Excel format (.xlsx)"
                                    }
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
                                            Import from Excel
                                        </>
                                    )}
                                </button>
                                <input
                                    id="excel-import-input"
                                    type="file"
                                    accept=".xlsx,.xls"
                                    onChange={handleImportExcel}
                                    style={{ display: 'none' }}
                                />
                                <small className="text-muted">
                                    Bulk import candidates from Excel file
                                </small>
                            </div>
                        </div>
                    </div>
                    <div className="row mt-3">
                        <div className="col-12">
                            <div className="alert alert-info">
                                <small>
                                    <i className="bi bi-info-circle me-1"></i>
                                    <strong>Import Template:</strong> Download the export file first to see the required format.
                                    Identity proof numbers are automatically generated by the system.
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
                            Add Candidate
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
                                            <th>ID Proof Number</th>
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
                                                    <small>{candidate.identityProofNumber}</small>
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
                <div className="modal fade show d-block" tabIndex="-1" role="dialog" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-lg" role="document">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">{isEditing ? 'Edit Candidate' : 'Add Candidate'}</h5>
                                <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowFormModal(false)}></button>
                            </div>
                            <form onSubmit={handleSubmitForm}>
                                <div className="modal-body">
                                    <div className="row g-3">
                                        {/* Basic Information */}
                                        <div className="col-md-6">
                                            <label className="form-label">Full Name <span className="text-danger">*</span></label>
                                            <input
                                                name="fullName"
                                                value={formData.fullName}
                                                onChange={handleFormChange}
                                                required
                                                className="form-control"
                                                placeholder="Enter full name"
                                            />
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label">Age <span className="text-danger">*</span></label>
                                            <input
                                                name="age"
                                                value={formData.age}
                                                onChange={handleFormChange}
                                                type="number"
                                                min="18"
                                                max="100"
                                                required
                                                className="form-control"
                                                placeholder="Age"
                                            />
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label">Mobile <span className="text-danger">*</span></label>
                                            <input
                                                name="mobileNumber"
                                                value={formData.mobileNumber}
                                                onChange={handleFormChange}
                                                className="form-control"
                                                placeholder="10-digit mobile"
                                                maxLength="10"
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Email <span className="text-danger">*</span></label>
                                            <input
                                                name="email"
                                                value={formData.email}
                                                onChange={handleFormChange}
                                                type="email"
                                                className="form-control"
                                                placeholder="email@example.com"
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Qualification <span className="text-danger">*</span></label>
                                            <input
                                                name="qualification"
                                                value={formData.qualification}
                                                onChange={handleFormChange}
                                                className="form-control"
                                                placeholder="e.g., Graduate, Post Graduate"
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Location <span className="text-danger">*</span></label>
                                            <input
                                                name="location"
                                                value={formData.location}
                                                onChange={handleFormChange}
                                                className="form-control"
                                                placeholder="City or State"
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Occupation Status <span className="text-danger">*</span></label>
                                            <select
                                                name="occupationStatus"
                                                value={formData.occupationStatus}
                                                onChange={handleFormChange}
                                                className="form-select"
                                                required
                                            >
                                                <option value="Available">Available</option>
                                                <option value="Working">Working</option>
                                                <option value="Not Available">Not Available</option>
                                                <option value="Not Looking">Not Looking</option>
                                            </select>
                                        </div>

                                        {/* File Upload Section */}
                                        <div className="col-12">
                                            <hr />
                                            <h6>Document Uploads (Optional)</h6>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label">
                                                Upload Resume
                                                {resumeFile && <span className="text-success ms-2"><i className="bi bi-check-circle-fill"></i> Selected</span>}
                                            </label>
                                            <input
                                                type="file"
                                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                                className="form-control"
                                                onChange={(e) => handleFileChange(e, 'resume')}
                                            />
                                            <small className="text-muted">Accepted formats: PDF, DOC, DOCX, JPG, JPEG, PNG (Max: 10MB)</small>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label">
                                                Upload ID Proof
                                                {idProofFile && <span className="text-success ms-2"><i className="bi bi-check-circle-fill"></i> Selected</span>}
                                            </label>
                                            <input
                                                type="file"
                                                accept=".jpg,.jpeg,.png,.pdf"
                                                className="form-control"
                                                onChange={(e) => handleFileChange(e, 'idProof')}
                                            />
                                            <small className="text-muted">Accepted formats: JPG, JPEG, PNG, PDF (Max: 10MB)</small>
                                        </div>

                                        {!isEditing && (
                                            <div className="col-12">
                                                <div className="alert alert-info">
                                                    <small>
                                                        <i className="bi bi-info-circle me-1"></i>
                                                        <strong>Note:</strong> Identity proof number will be automatically generated by the system.
                                                        Files will be uploaded separately after candidate creation.
                                                    </small>
                                                </div>
                                            </div>
                                        )}

                                        <div className="col-12">
                                            <small className="text-muted">
                                                <span className="text-danger">*</span> Required fields
                                            </small>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowFormModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={loading}>
                                        {loading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                                {isEditing ? 'Updating...' : 'Adding...'}
                                            </>
                                        ) : (
                                            isEditing ? 'Update Candidate' : 'Add Candidate'
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="modal fade show d-block" tabIndex="-1" role="dialog" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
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
                                <button className="btn btn-danger" onClick={confirmDelete} disabled={loading}>
                                    {loading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                            Deleting...
                                        </>
                                    ) : (
                                        'Delete'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;