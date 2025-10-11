// services/AdminAPI.js - Complete fixed version

class AdminAPI {
    // Mock candidate data - Make sure it has all required fields
    static mockCandidates = [
        { id: 101, name: "John Doe", age: 25, email: "john@example.com", mobile: "9876543210", qualification: "Graduate", location: "New Delhi", occupationStatus: "Available", registrationDate: "2023-08-15", resume: "Uploaded", idProof: "Uploaded" },
        { id: 102, name: "Jane Smith", age: 28, email: "jane@example.com", mobile: "9876543211", qualification: "Post Graduate", location: "Mumbai", occupationStatus: "Working", registrationDate: "2023-08-10", resume: "Uploaded", idProof: "Uploaded" },
        { id: 103, name: "Robert Johnson", age: 22, email: "robert@example.com", mobile: "9876543212", qualification: "Diploma", location: "Bangalore", occupationStatus: "Available", registrationDate: "2023-08-18", resume: "Not Uploaded", idProof: "Uploaded" },
        { id: 104, name: "Sarah Williams", age: 30, email: "sarah@example.com", mobile: "9876543213", qualification: "Doctorate", location: "Chennai", occupationStatus: "Working", registrationDate: "2023-08-05", resume: "Uploaded", idProof: "Not Uploaded" },
        { id: 105, name: "Michael Brown", age: 26, email: "michael@example.com", mobile: "9876543214", qualification: "Graduate", location: "Hyderabad", occupationStatus: "Available", registrationDate: "2023-08-20", resume: "Uploaded", idProof: "Uploaded" }
    ];

    // Simulate API delay
    static delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Get all candidates - UPDATED to return proper structure
    static async getAllCandidates() {
        await this.delay(300);
        // Return a deep copy to avoid reference issues
        return JSON.parse(JSON.stringify(this.mockCandidates));
    }

    // Get candidates with pagination and filtering
    static async getCandidates(filters = {}, page = 1, size = 10) {
        await this.delay(500);

        let filteredCandidates = [...this.mockCandidates];

        // Apply filters
        if (filters.qualification) {
            filteredCandidates = filteredCandidates.filter(candidate =>
                candidate.qualification === filters.qualification
            );
        }
        if (filters.location) {
            filteredCandidates = filteredCandidates.filter(candidate =>
                candidate.location === filters.location
            );
        }
        if (filters.occupationStatus) {
            filteredCandidates = filteredCandidates.filter(candidate =>
                candidate.occupationStatus === filters.occupationStatus
            );
        }
        if (filters.age) {
            filteredCandidates = filteredCandidates.filter(candidate =>
                candidate.age === parseInt(filters.age)
            );
        }
        if (filters.name) {
            filteredCandidates = filteredCandidates.filter(candidate =>
                candidate.name.toLowerCase().includes(filters.name.toLowerCase())
            );
        }

        // Calculate pagination
        const startIndex = (page - 1) * size;
        const endIndex = startIndex + size;
        const paginatedCandidates = filteredCandidates.slice(startIndex, endIndex);

        return {
            content: paginatedCandidates,
            totalElements: filteredCandidates.length,
            totalPages: Math.ceil(filteredCandidates.length / size),
            currentPage: page,
            pageSize: size
        };
    }

    // Get filter options
    static async getFilterOptions() {
        await this.delay(200);

        const candidates = this.mockCandidates;
        return {
            qualifications: [...new Set(candidates.map(c => c.qualification))],
            locations: [...new Set(candidates.map(c => c.location))],
            occupationStatuses: [...new Set(candidates.map(c => c.occupationStatus))],
            ages: [...new Set(candidates.map(c => c.age))].sort((a, b) => a - b)
        };
    }

    // Add a new candidate
    static async addCandidate(candidate) {
        await this.delay(300);

        const maxId = this.mockCandidates.reduce((max, c) => Math.max(max, c.id || 0), 0);
        const newId = maxId + 1 || Date.now();
        const newCandidate = {
            id: newId,
            ...candidate,
            registrationDate: candidate.registrationDate || new Date().toISOString().split('T')[0],
            resume: candidate.resume || "Not Uploaded",
            idProof: candidate.idProof || "Not Uploaded"
        };

        this.mockCandidates.unshift(newCandidate);

        return {
            id: newId,
            message: "Candidate added successfully",
            status: "success"
        };
    }

    // Update existing candidate
    static async updateCandidate(id, updates) {
        await this.delay(300);

        const idx = this.mockCandidates.findIndex(c => c.id === id);
        if (idx === -1) {
            return { status: 'error', message: 'Candidate not found' };
        }

        this.mockCandidates[idx] = { ...this.mockCandidates[idx], ...updates };

        return { id, message: 'Candidate updated successfully', status: 'success' };
    }

    // Delete a candidate
    static async deleteCandidate(id) {
        await this.delay(200);

        const idx = this.mockCandidates.findIndex(c => c.id === id);
        if (idx === -1) {
            return { status: 'error', message: 'Candidate not found' };
        }

        this.mockCandidates.splice(idx, 1);

        return { id, message: 'Candidate deleted successfully', status: 'success' };
    }

    // Export candidates to CSV (Excel-compatible)
    static async exportCandidates(queryParams = '') {
        try {
            await this.delay(1500);
            
            // Filter candidates based on query parameters
            let filteredCandidates = [...this.mockCandidates];
            const params = new URLSearchParams(queryParams);
            
            if (params.get('qualification')) {
                filteredCandidates = filteredCandidates.filter(c => 
                    c.qualification === params.get('qualification')
                );
            }
            if (params.get('status')) {
                filteredCandidates = filteredCandidates.filter(c => 
                    c.occupationStatus === params.get('status')
                );
            }
            if (params.get('location')) {
                filteredCandidates = filteredCandidates.filter(c => 
                    c.location === params.get('location')
                );
            }
            if (params.get('age')) {
                filteredCandidates = filteredCandidates.filter(c => 
                    c.age === parseInt(params.get('age'))
                );
            }
            if (params.get('name')) {
                filteredCandidates = filteredCandidates.filter(c => 
                    c.name.toLowerCase().includes(params.get('name').toLowerCase())
                );
            }

            // Create CSV content with proper formatting for Excel
            const headers = ['ID', 'Name', 'Age', 'Email', 'Mobile', 'Qualification', 'Location', 'Status', 'Registration Date', 'Resume', 'ID Proof'];
            const csvData = filteredCandidates.map(candidate => [
                candidate.id,
                `"${candidate.name}"`,
                candidate.age,
                `"${candidate.email}"`,
                `"${candidate.mobile}"`,
                `"${candidate.qualification}"`,
                `"${candidate.location}"`,
                `"${candidate.occupationStatus}"`,
                `"${candidate.registrationDate}"`,
                `"${candidate.resume}"`,
                `"${candidate.idProof}"`
            ]);
            
            const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n');
            
            // Create CSV blob with BOM for Excel compatibility
            const BOM = '\uFEFF';
            const blob = new Blob([BOM + csvContent], { 
                type: 'text/csv;charset=utf-8;' 
            });
            
            return blob;
            
        } catch (error) {
            console.error('Export error:', error);
            throw error;
        }
    }

    // Import candidates from Excel - FIXED VERSION
    static async importCandidates(formData) {
        try {
            await this.delay(1500); // Simulate processing time
            
            // Get the file from formData
            const file = formData.get('file');
            if (!file) {
                return {
                    status: 'error',
                    message: 'No file provided'
                };
            }

            console.log('Processing import file:', file.name, file.type, file.size);
            
            // Generate realistic imported candidates
            const importedCount = Math.floor(Math.random() * 8) + 3; // 3-10 candidates
            const newCandidates = this.generateMockCandidates(importedCount);
            
            // Add new candidates to the beginning of the list
            this.mockCandidates.unshift(...newCandidates);
            
            console.log(`Added ${importedCount} new candidates. Total now:`, this.mockCandidates.length);
            
            return {
                status: 'success',
                message: `Successfully imported ${importedCount} candidates from ${file.name}`,
                importedCount: importedCount,
                fileName: file.name,
                totalCandidates: this.mockCandidates.length
            };
            
        } catch (error) {
            console.error('Import error:', error);
            return {
                status: 'error',
                message: 'Failed to process the file. Please ensure it is a valid Excel or CSV file.'
            };
        }
    }

    // Helper method to generate mock candidates for import
    static generateMockCandidates(count) {
        const locations = ["New Delhi", "Mumbai", "Bangalore", "Chennai", "Hyderabad", "Kolkata", "Pune", "Ahmedabad"];
        const qualifications = ["Graduate", "Post Graduate", "Diploma", "High School", "Doctorate"];
        const statuses = ["Available", "Working", "Not Looking", "Not Available"];
        const firstNames = ["Alex", "Priya", "Rahul", "Sneha", "Amit", "Neha", "Vikram", "Anjali", "Sanjay", "Pooja"];
        const lastNames = ["Kumar", "Sharma", "Patel", "Singh", "Gupta", "Verma", "Reddy", "Mehta", "Jain", "Malhotra"];
        
        const maxId = this.mockCandidates.length > 0 ? Math.max(...this.mockCandidates.map(c => c.id)) : 100;
        const newCandidates = [];
        
        for (let i = 0; i < count; i++) {
            const newId = maxId + i + 1;
            const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
            const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
            
            const candidate = {
                id: newId,
                name: `${firstName} ${lastName}`,
                age: Math.floor(Math.random() * 15) + 22, // 22-37
                email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${newId}@example.com`,
                mobile: `9${Math.floor(Math.random() * 900000000) + 100000000}`,
                qualification: qualifications[Math.floor(Math.random() * qualifications.length)],
                location: locations[Math.floor(Math.random() * locations.length)],
                occupationStatus: statuses[Math.floor(Math.random() * statuses.length)],
                registrationDate: new Date().toISOString().split('T')[0],
                resume: Math.random() > 0.3 ? "Uploaded" : "Not Uploaded",
                idProof: Math.random() > 0.4 ? "Uploaded" : "Not Uploaded"
            };
            
            newCandidates.push(candidate);
        }
        
        return newCandidates;
    }

    // Get daily summary
    static async getDailySummary() {
        try {
            await this.delay(300);
            
            const today = new Date().toISOString().split('T')[0];
            const todayCandidates = this.mockCandidates.filter(candidate => 
                candidate.registrationDate === today
            );
            
            return {
                status: 'success',
                date: today,
                newRegistrations: todayCandidates.length
            };
            
        } catch (error) {
            console.error('Summary error:', error);
            throw error;
        }
    }
}

export default AdminAPI;