import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
    timeout: 30_000,
});

// Attach token to every request automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('cmrg_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

/**
 * Fetch proposals that have completed expert review and are ready for screening.
 */
export const fetchScreeningProposals = async () => {
    const res = await api.get(`/api/screening/proposals`);
    return res.data;
};

/**
 * Save schedule details (date, link, and optionally PPT file).
 */
export const scheduleScreening = async (proposalId, formData) => {
    const res = await api.post(`/api/screening/proposals/${proposalId}/schedule`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return res.data;
};

/**
 * Save combined scores from 4 committee members.
 */
export const submitScreeningScore = async (proposalId, data) => {
    const res = await api.post(`/api/screening/proposals/${proposalId}/score`, data);
    return res.data;
};
