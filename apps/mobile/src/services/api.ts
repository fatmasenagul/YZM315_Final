import axios, { AxiosInstance, AxiosError } from 'axios';

// Android Emulator'dan host makinedeki API'ye erişim için 10.0.2.2 kullanılır
// Fiziksel cihaz için bilgisayarınızın gerçek IP adresini kullanın
const API_URL = 'http://10.0.2.2:3000/api/v1';

class ApiClient {
    private client: AxiosInstance;
    private authToken: string | null = null;

    constructor() {
        this.client = axios.create({
            baseURL: API_URL,
            headers: {
                'Content-Type': 'application/json',
            },
            timeout: 15000,
        });

        this.client.interceptors.request.use((config) => {
            if (this.authToken) {
                config.headers.Authorization = `Bearer ${this.authToken}`;
            }
            return config;
        });

        this.client.interceptors.response.use(
            (response) => response.data,
            (error: AxiosError) => {
                console.log('API Error:', error.message, error.response?.data, error.code);
                if (error.response?.status === 401) {
                    this.authToken = null;
                }
                return Promise.reject(error);
            }
        );
    }

    setAuthToken(token: string | null) {
        this.authToken = token;
    }

    get(url: string, config?: object) {
        return this.client.get(url, config);
    }

    post(url: string, data?: object, config?: object) {
        return this.client.post(url, data, config);
    }

    put(url: string, data?: object, config?: object) {
        return this.client.put(url, data, config);
    }

    delete(url: string, config?: object) {
        return this.client.delete(url, config);
    }

    async uploadScanResult(sessionId: string, scanData: object) {
        return this.client.post(`/optical/sessions/${sessionId}/results`, scanData);
    }
}

export const api = new ApiClient();

export const courseApi = {
    getCourses: () => api.get('/courses'),
    getCourse: (id: string) => api.get(`/courses/${id}`),
    getModules: (courseId: string) => api.get(`/courses/${courseId}/modules`),
};

export const examApi = {
    getExams: () => api.get('/exams'),
    getExam: (id: string) => api.get(`/exams/${id}`),
    startExam: (examId: string) => api.post(`/exams/${examId}/start`),
    submitAnswer: (examId: string, attemptId: string, answer: object) =>
        api.post(`/exams/${examId}/attempts/${attemptId}/answer`, answer),
    submitExam: (examId: string, attemptId: string) =>
        api.post(`/exams/${examId}/attempts/${attemptId}/submit`),
};

export const opticalApi = {
    getSessions: () => api.get('/optical/sessions'),
    createSession: (data: object) => api.post('/optical/sessions', data),
    uploadResult: (sessionId: string, result: object) =>
        api.post(`/optical/sessions/${sessionId}/results`, result),
    syncResults: (sessionId: string) =>
        api.post(`/optical/sessions/${sessionId}/sync`),
};

export default api;
