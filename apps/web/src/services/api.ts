import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1'

class ApiClient {
    private client: AxiosInstance
    private accessToken: string | null = null

    constructor() {
        this.client = axios.create({
            baseURL: API_URL,
            headers: {
                'Content-Type': 'application/json',
            },
            timeout: 10000,
        })

        this.client.interceptors.request.use((config) => {
            const token = this.getAccessToken()
            if (token) {
                config.headers.Authorization = `Bearer ${token}`
            }
            return config
        })

        this.client.interceptors.response.use(
            (response) => response,
            async (error: AxiosError) => {
                if (error.response?.status === 401) {
                    try {
                        await this.refreshToken()
                        const originalRequest = error.config as AxiosRequestConfig
                        return this.client(originalRequest)
                    } catch {
                        this.logout()
                        if (typeof window !== 'undefined') {
                            window.location.href = '/login'
                        }
                    }
                }
                return Promise.reject(error)
            }
        )
    }

    setAccessToken(token: string) {
        this.accessToken = token
        if (typeof window !== 'undefined') {
            localStorage.setItem('accessToken', token)
        }
    }

    getAccessToken(): string | null {
        if (typeof window !== 'undefined' && !this.accessToken) {
            this.accessToken = localStorage.getItem('accessToken')
        }
        return this.accessToken
    }

    async refreshToken() {
        const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null
        if (!refreshToken) throw new Error('No refresh token')

        const response = await this.client.post('/auth/refresh', { refreshToken })
        this.setAccessToken(response.data.data.accessToken)
        return response.data
    }

    logout() {
        this.accessToken = null
        if (typeof window !== 'undefined') {
            localStorage.removeItem('accessToken')
            localStorage.removeItem('refreshToken')
        }
    }

    async get<T>(url: string, config?: AxiosRequestConfig) {
        const response = await this.client.get<T>(url, config)
        return response.data
    }

    async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
        const response = await this.client.post<T>(url, data, config)
        return response.data
    }

    async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
        const response = await this.client.put<T>(url, data, config)
        return response.data
    }

    async patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig) {
        const response = await this.client.patch<T>(url, data, config)
        return response.data
    }

    async delete<T>(url: string, config?: AxiosRequestConfig) {
        const response = await this.client.delete<T>(url, config)
        return response.data
    }
}

export const api = new ApiClient()

export const authApi = {
    login: (email: string, password: string) =>
        api.post('/auth/login', { email, password }),
    register: (data: { email: string; password: string; firstName: string; lastName: string }) =>
        api.post('/auth/register', data),
    logout: () => api.post('/auth/logout'),
    forgotPassword: (email: string) =>
        api.post('/auth/forgot-password', { email }),
    resetPassword: (token: string, password: string) =>
        api.post('/auth/reset-password', { token, password }),
    verifyEmail: (token: string) =>
        api.post('/auth/verify-email', { token }),
    enable2FA: () => api.post('/auth/2fa/enable'),
    verify2FA: (code: string) => api.post('/auth/2fa/verify', { code }),
    disable2FA: (code: string) => api.post('/auth/2fa/disable', { code }),
}

export const userApi = {
    getMe: () => api.get('/users/me'),
    updateMe: (data: { firstName?: string; lastName?: string; phone?: string }) =>
        api.put('/users/me', data),
    changePassword: (currentPassword: string, newPassword: string) =>
        api.put('/users/me/password', { currentPassword, newPassword }),
    getUsers: (params?: { page?: number; limit?: number; role?: string }) =>
        api.get('/users', { params }),
    getUser: (id: string) => api.get(`/users/${id}`),
    updateUser: (id: string, data: unknown) => api.put(`/users/${id}`, data),
    deleteUser: (id: string) => api.delete(`/users/${id}`),
}

export const courseApi = {
    getCourses: (params?: { page?: number; limit?: number; category?: string }) =>
        api.get('/courses', { params }),
    getFeatured: () => api.get('/courses/featured'),
    getCourse: (id: string) => api.get(`/courses/${id}`),
    createCourse: (data: {
        code: string
        title: string
        description?: string
        categoryId?: string
    }) => api.post('/courses', data),
    updateCourse: (id: string, data: unknown) => api.put(`/courses/${id}`, data),
    deleteCourse: (id: string) => api.delete(`/courses/${id}`),
    publishCourse: (id: string) => api.post(`/courses/${id}/publish`),
    getModules: (courseId: string) => api.get(`/courses/${courseId}/modules`),
    createModule: (courseId: string, data: { title: string; description?: string }) =>
        api.post(`/courses/${courseId}/modules`, data),
    updateModule: (courseId: string, moduleId: string, data: unknown) =>
        api.put(`/courses/${courseId}/modules/${moduleId}`, data),
    addContent: (courseId: string, moduleId: string, data: unknown) =>
        api.post(`/courses/${courseId}/modules/${moduleId}/contents`, data),
    enroll: (courseId: string) => api.post(`/courses/${courseId}/enroll`),
    updateProgress: (courseId: string, contentId: string, progress: number) =>
        api.post(`/courses/${courseId}/progress`, { contentId, progress }),
    getStudents: (courseId: string) => api.get(`/courses/${courseId}/students`),
}

export const examApi = {
    getExams: (params?: { page?: number; courseId?: string }) =>
        api.get('/exams', { params }),
    getExam: (id: string) => api.get(`/exams/${id}`),
    createExam: (data: {
        title: string
        courseId?: string
        durationMinutes: number
        passingScore?: number
    }) => api.post('/exams', data),
    updateExam: (id: string, data: unknown) => api.put(`/exams/${id}`, data),
    deleteExam: (id: string) => api.delete(`/exams/${id}`),
    publishExam: (id: string) => api.post(`/exams/${id}/publish`),
    addQuestions: (examId: string, questionIds: string[]) =>
        api.post(`/exams/${examId}/questions`, { questionIds }),
    removeQuestion: (examId: string, questionId: string) =>
        api.delete(`/exams/${examId}/questions/${questionId}`),
    startExam: (examId: string) => api.post(`/exams/${examId}/start`),
    submitAnswer: (examId: string, attemptId: string, answer: unknown) =>
        api.post(`/exams/${examId}/attempts/${attemptId}/answer`, answer),
    submitExam: (examId: string, attemptId: string) =>
        api.post(`/exams/${examId}/attempts/${attemptId}/submit`),
    getReview: (examId: string, attemptId: string) =>
        api.get(`/exams/${examId}/attempts/${attemptId}/review`),
    getResults: (examId: string) => api.get(`/exams/${examId}/results`),
    gradeAttempt: (examId: string, attemptId: string, grades: unknown) =>
        api.post(`/exams/${examId}/attempts/${attemptId}/grade`, grades),
}

export const questionApi = {
    getQuestions: (params?: { page?: number; categoryId?: string; type?: string }) =>
        api.get('/questions', { params }),
    getTypes: () => api.get('/questions/types'),
    getQuestion: (id: string) => api.get(`/questions/${id}`),
    createQuestion: (data: {
        questionType: string
        content: string
        options?: unknown
        correctAnswer?: unknown
        points?: number
    }) => api.post('/questions', data),
    updateQuestion: (id: string, data: unknown) => api.put(`/questions/${id}`, data),
    deleteQuestion: (id: string) => api.delete(`/questions/${id}`),
    duplicateQuestion: (id: string) => api.post(`/questions/${id}/duplicate`),
    importQuestions: (file: File) => {
        const formData = new FormData()
        formData.append('file', file)
        return api.post('/questions/import', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    getCategories: () => api.get('/questions/categories'),
    createCategory: (data: { name: string; description?: string }) =>
        api.post('/questions/categories', data),
    executeCode: (questionId: string, code: string) =>
        api.post(`/questions/${questionId}/execute`, { code }),
}

export const opticalApi = {
    getTemplates: () => api.get('/optical/templates'),
    getTemplate: (id: string) => api.get(`/optical/templates/${id}`),
    createTemplate: (data: unknown) => api.post('/optical/templates', data),
    getSessions: (params?: { page?: number }) =>
        api.get('/optical/sessions', { params }),
    getSession: (id: string) => api.get(`/optical/sessions/${id}`),
    createSession: (data: { name: string; templateId: string; answerKey: unknown }) =>
        api.post('/optical/sessions', data),
    uploadScans: (sessionId: string, files: FileList) => {
        const formData = new FormData()
        Array.from(files).forEach((file) => formData.append('scans', file))
        return api.post(`/optical/sessions/${sessionId}/upload`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    processSession: (sessionId: string) =>
        api.post(`/optical/sessions/${sessionId}/process`),
    getResults: (sessionId: string) =>
        api.get(`/optical/sessions/${sessionId}/results`),
    getResult: (id: string) => api.get(`/optical/results/${id}`),
    updateResult: (id: string, data: unknown) => api.put(`/optical/results/${id}`, data),
    matchStudent: (resultId: string, studentId: string) =>
        api.post(`/optical/results/${resultId}/match-student`, { studentId }),
    resolveIssue: (issueId: string, data: unknown) =>
        api.put(`/optical/issues/${issueId}/resolve`, data),
    exportSession: (sessionId: string) =>
        api.get(`/optical/sessions/${sessionId}/export`),
    syncToExam: (sessionId: string, examId: string) =>
        api.post(`/optical/sessions/${sessionId}/sync-exam`, { examId }),
    scanExam: (file: File) => {
        const formData = new FormData()
        formData.append('image', file)
        return api.post('/optical/scan', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
}

export default api
