// src/api/expertApi.js
import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
    timeout: 30_000,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('cmrg_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

/** Fetch proposals assigned to a given expert */
export const fetchExpertProposals = (expertId = 1) =>
    api.get('/api/expert/proposals', { params: { expert_id: expertId } });

/** Submit evaluation scores for a proposal */
export const submitEvaluation = (proposalId, payload) =>
    api.post(`/api/expert/proposals/${proposalId}/evaluate`, payload);

export default api;
