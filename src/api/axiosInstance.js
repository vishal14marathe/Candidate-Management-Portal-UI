// // src/api/axiosInstance.js
// import axios from "axios";

// const axiosInstance = axios.create({
//   baseURL: "http://localhost:8080", // replace with your backend API base URL
//   headers: {
//     "Content-Type": "application/json",
//   },
// });

// // Request interceptor - add authentication token
// axiosInstance.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem("token");
//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`;
//     }
//     return config;
//   },
//   (error) => Promise.reject(error)
// );

// // Response interceptor - handle authentication errors
// axiosInstance.interceptors.response.use(
//   (response) => {
//     // If response is successful, just return it
//     return response;
//   },
//   (error) => {
//     // Handle authentication/authorization errors
//     if (error.response) {
//       const status = error.response.status;

//       // Handle 401 Unauthorized - token invalid or user deleted
//       if (status === 401) {
//         const role = localStorage.getItem("role");
//         const currentPath = window.location.pathname;

//         console.log("401 Unauthorized - Account deleted or session expired");

//         // Clear authentication data
//         localStorage.removeItem("token");
//         localStorage.removeItem("role");

//         // Let the component handle candidate redirects (they show a message first)
//         // Only use window.location for admin or other cases
//         if (currentPath.includes("/candidate") || role === "ROLE_USER" || role === "ROLE_CANDIDATE") {
//           // Candidate - let the component handle the redirect to show message
//           console.log("Candidate 401 - component will handle redirect");
//           // Don't redirect here, let the component show the message and redirect
//         } else {
//           // Admin or other users - redirect immediately
//           if (currentPath.includes("/admin") || role === "ROLE_ADMIN") {
//             if (!currentPath.includes("/admin/login")) {
//               console.log("Redirecting admin to login");
//               window.location.href = "/admin/login";
//             }
//           } else {
//             // Default fallback
//             console.log("Redirecting to home");
//             window.location.href = "/";
//           }
//         }
//       }

//       // Handle 403 Forbidden - insufficient permissions
//       if (status === 403) {
//         console.error("Access forbidden - insufficient permissions");
//       }
//     }

//     return Promise.reject(error);
//   }
// );

// export default axiosInstance;

// api/axiosInstance.js
import axios from "axios";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 60000,
});

// console.log("Base API URL:", import.meta.env.VITE_API_URL);

// Request interceptor to add auth token
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      console.log("FormData detected, removing Content-Type header");
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      window.location.href = "/admin/login";
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
