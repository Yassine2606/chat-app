import axios, { AxiosInstance } from 'axios';
import * as SecureStore from 'expo-secure-store';

// Configure base URL from environment or use fallback
const BASE_URL = 'http://192.168.1.xxx:5000/api';

const client: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // 30 seconds timeout for slower connections
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to attach auth token
client.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error retrieving auth token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor for error handling
client.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle common errors
    if (error.response?.status === 401) {
      // Unauthorized - redirect to login would be handled by app
      console.error('Unauthorized - please log in');
    }
    if (error.response?.status === 403) {
      console.error('Forbidden - access denied');
    }
    if (error.response?.status === 404) {
      console.error('Not found');
    }
    return Promise.reject(error);
  }
);

export default client;
