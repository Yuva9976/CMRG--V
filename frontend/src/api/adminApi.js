// src/api/adminApi.js
import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
    timeout: 15_000,
});

// Attach token to every request automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('cmrg_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

/** Fetch all proposals for Admin scrutiny queue */
export const fetchProposals = (params = {}) =>
    api.get('/proposals', { params });

/** Update a proposal's status */
export const updateStatus = (id, status, remarks = '') =>
    api.put(`/status/${id}`, { status, remarks });

/** Fetch documents for a proposal */
export const fetchDocuments = (id) =>
    api.get(`/proposals/${id}/documents`);

export default api;
