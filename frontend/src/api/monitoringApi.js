import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('cmrg_token')}` }
});

// ==========================================
// APPLICANT MONITORING
// ==========================================

export const fetchApplicantProjects = async (userId = 1) => {
    try {
        const response = await axios.get(`${API_URL}/api/monitoring/applicant/projects`, {
            params: { user_id: userId },
            ...getAuthHeaders()
        });
        return response.data;
    } catch (error) {
        console.error("Error fetching applicant projects:", error);
        throw error;
    }
};

export const submitQuarterlyReport = async (projectId, formData) => {
    try {
        const response = await axios.post(`${API_URL}/api/monitoring/applicant/projects/${projectId}/reports`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
                Authorization: `Bearer ${localStorage.getItem('cmrg_token')}`,
            }
        });
        return response.data;
    } catch (error) {
        console.error("Error submitting quarterly report:", error);
        throw error;
    }
};

// ==========================================
// ADMIN MONITORING
// ==========================================

export const fetchAdminProjects = async () => {
    try {
        const response = await axios.get(`${API_URL}/api/monitoring/admin/projects`, getAuthHeaders());
        return response.data;
    } catch (error) {
        console.error("Error fetching admin projects:", error);
        throw error;
    }
};

export const submitAnnualReview = async (projectId, year, remarks) => {
    try {
        const response = await axios.post(`${API_URL}/api/monitoring/admin/projects/${projectId}/review`, {
            year, remarks
        }, getAuthHeaders());
        return response.data;
    } catch (error) {
        console.error("Error submitting annual review:", error);
        throw error;
    }
};

export const closeoutProject = async (projectId, patentsGenerated, productsDeveloped) => {
    try {
        const response = await axios.post(`${API_URL}/api/monitoring/admin/projects/${projectId}/closeout`, {
            patents_generated: patentsGenerated,
            products_developed: productsDeveloped
        }, getAuthHeaders());
        return response.data;
    } catch (error) {
        console.error("Error closing out project:", error);
        throw error;
    }
};

// ==========================================
// PUBLIC SUCCESS STORIES
// ==========================================

export const fetchSuccessStories = async () => {
    try {
        const response = await axios.get(`${API_URL}/api/monitoring/success-stories`);
        return response.data;
    } catch (error) {
        console.error("Error fetching success stories:", error);
        throw error;
    }
};
