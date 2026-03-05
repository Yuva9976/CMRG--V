// src/api/proposalApi.js
import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
    timeout: 30_000,
});

/**
 * Submit a full research proposal (multipart/form-data).
 * @param {FormData} formData
 */
export const submitProposal = (formData) =>
    api.post('/apply', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });

export default api;
