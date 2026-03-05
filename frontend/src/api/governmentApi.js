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
 * Fetch proposals that have completed the Screening phase and are ready for Final Decision.
 */
export const fetchGovernmentProposals = async () => {
    const res = await api.get(`/api/government/proposals`);
    return res.data;
};

/**
 * Submit final decision (Approve/Reject) along with the Sanction Order PDF if approved.
 */
export const makeFinalDecision = async (proposalId, formData) => {
    const res = await api.post(`/api/government/proposals/${proposalId}/decision`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return res.data;
};
