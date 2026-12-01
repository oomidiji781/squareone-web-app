
import axios from 'axios';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Program and semester types
export interface Program {
  id: number;
  name: string;
  code: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface Semester {
  id: number;
  program: number;
  season: string;
  year: number;
}

// Shared filtering parameters
export interface ProgramSemesterFilters {
  program?: number;
  semester?: number;
}

// Paginated API response
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// Support both arrays and paginated responses
export function extractResults<T>(
  data: T[] | PaginatedResponse<T>
): T[] {
  return Array.isArray(data) ? data : data.results;
}

// Request interceptor to add JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');

        if (!refreshToken) {
          throw new Error('No refresh token available.');
        }

        const response = await axios.post(
          `${API_BASE_URL}/api/token/refresh/`,
          {
            refresh: refreshToken,
          }
        );

        const { access, refresh } = response.data;

        localStorage.setItem('access_token', access);

        if (refresh) {
          localStorage.setItem('refresh_token', refresh);
        }

        originalRequest.headers.Authorization = `Bearer ${access}`;

        return apiClient(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');

        window.location.href = '/login';

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Retrieve programs
export async function getPrograms(): Promise<Program[]> {
  const response = await apiClient.get('/programs/');
  return extractResults<Program>(response.data);
}

// Retrieve semesters
export async function getSemesters(
  programId?: number
): Promise<Semester[]> {
  const response = await apiClient.get('/semesters/', {
    params: programId ? { program: programId } : {},
  });

  return extractResults<Semester>(response.data);
}

export default apiClient;
