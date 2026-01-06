import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    timeout: 10000,
});

// Request interceptor - add auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth APIs
export const authAPI = {
    login: (data) => api.post('/auth/login', data),
    register: (data) => api.post('/auth/register', data),
    getMe: () => api.get('/auth/me'),
};

// Zones APIs
export const zonesAPI = {
    getAll: () => api.get('/zones/'),
    getById: (id) => api.get(`/zones/${id}`),
    create: (data) => api.post('/zones/', data),
    update: (id, data) => api.put(`/zones/${id}`, data),
    delete: (id) => api.delete(`/zones/${id}`),
};

// Crops APIs
export const cropsAPI = {
    getAll: () => api.get('/crops/'),
    getById: (id) => api.get(`/crops/${id}`),
    create: (data) => api.post('/crops/', data),
    update: (id, data) => api.put(`/crops/${id}`, data),
    delete: (id) => api.delete(`/crops/${id}`),
};

// Cycles APIs
export const cyclesAPI = {
    getAll: (params) => api.get('/cycles/', { params }),
    getById: (id) => api.get(`/cycles/${id}`),
    create: (data) => api.post('/cycles/', data),
    update: (id, data) => api.put(`/cycles/${id}`, data),
    delete: (id) => api.delete(`/cycles/${id}`),
};

// Tasks APIs
export const tasksAPI = {
    getAll: (params) => api.get('/tasks/', { params }),
    getCalendar: (month, year) => api.get('/tasks/calendar', { params: { month, year } }),
    getById: (id) => api.get(`/tasks/${id}`),
    create: (data) => api.post('/tasks/', data),
    update: (id, data) => api.put(`/tasks/${id}`, data),
    delete: (id) => api.delete(`/tasks/${id}`),
    uploadPhoto: (id, file) => {
        const formData = new FormData();
        formData.append('file', file);
        return api.post(`/tasks/${id}/photos`, formData);
    },
};

// Inventory APIs
export const inventoryAPI = {
    getAll: (params) => api.get('/inventory/', { params }),
    getLowStock: () => api.get('/inventory/low-stock'),
    getById: (id) => api.get(`/inventory/${id}`),
    create: (data) => api.post('/inventory/', data),
    update: (id, data) => api.put(`/inventory/${id}`, data),
    addTransaction: (id, data) => api.post(`/inventory/${id}/transaction`, data),
    delete: (id) => api.delete(`/inventory/${id}`),
    // Harvests
    getHarvests: (params) => api.get('/inventory/harvests/', { params }),
    createHarvest: (data) => api.post('/inventory/harvests/', data),
};

// Dashboard APIs
export const dashboardAPI = {
    getStats: () => api.get('/dashboard/stats'),
    getAlerts: () => api.get('/dashboard/alerts'),
    getCyclesProgress: () => api.get('/dashboard/cycles-progress'),
    getWeather: (lat, lon) => api.get('/dashboard/weather', { params: { lat, lon } }),
    getUpcomingTasks: (days = 7) => api.get('/dashboard/upcoming-tasks', { params: { days } }),
};

export default api;
