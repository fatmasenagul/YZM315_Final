/**
 * Swagger API Documentation Configuration
 */

export const swaggerSpec = {
    openapi: '3.0.0',
    info: {
        title: 'LMS-2025 API',
        version: '1.0.0',
        description: 'Öğrenme Yönetim Sistemi Backend API Dokümantasyonu',
        contact: {
            name: 'LMS-2025 Team',
            email: 'support@lms2025.com',
        },
        license: {
            name: 'MIT',
            url: 'https://opensource.org/licenses/MIT',
        },
    },
    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Development Server',
        },
        {
            url: 'https://api.lms2025.com',
            description: 'Production Server',
        },
    ],
    tags: [
        { name: 'Auth', description: 'Authentication endpoints' },
        { name: 'Users', description: 'User management' },
        { name: 'Courses', description: 'Course management' },
        { name: 'Exams', description: 'Exam management' },
        { name: 'Optical', description: 'Optical Mark Recognition (OMR)' },
    ],
    paths: {
        '/api/auth/register': {
            post: {
                tags: ['Auth'],
                summary: 'Kullanıcı kaydı',
                description: 'Yeni kullanıcı oluşturur',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password', 'name'],
                                properties: {
                                    email: { type: 'string', format: 'email', example: 'user@example.com' },
                                    password: { type: 'string', minLength: 6, example: 'password123' },
                                    name: { type: 'string', example: 'John Doe' },
                                    role: { type: 'string', enum: ['student', 'instructor', 'admin'], default: 'student' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    '201': {
                        description: 'Kullanıcı başarıyla oluşturuldu',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/AuthResponse' },
                            },
                        },
                    },
                    '400': { description: 'Geçersiz istek' },
                    '409': { description: 'Email zaten kayıtlı' },
                },
            },
        },
        '/api/auth/login': {
            post: {
                tags: ['Auth'],
                summary: 'Kullanıcı girişi',
                description: 'Email ve şifre ile giriş yapar',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password'],
                                properties: {
                                    email: { type: 'string', format: 'email' },
                                    password: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    '200': {
                        description: 'Başarılı giriş',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/AuthResponse' },
                            },
                        },
                    },
                    '401': { description: 'Geçersiz kimlik bilgileri' },
                },
            },
        },
        '/api/courses': {
            get: {
                tags: ['Courses'],
                summary: 'Tüm dersleri listele',
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
                    { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
                ],
                responses: {
                    '200': {
                        description: 'Ders listesi',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        data: { type: 'array', items: { $ref: '#/components/schemas/Course' } },
                                        pagination: { $ref: '#/components/schemas/Pagination' },
                                    },
                                },
                            },
                        },
                    },
                },
            },
            post: {
                tags: ['Courses'],
                summary: 'Yeni ders oluştur',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: { $ref: '#/components/schemas/CourseCreate' },
                        },
                    },
                },
                responses: {
                    '201': { description: 'Ders oluşturuldu' },
                    '401': { description: 'Yetkisiz erişim' },
                },
            },
        },
        '/api/courses/{id}': {
            get: {
                tags: ['Courses'],
                summary: 'Ders detayı',
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
                ],
                responses: {
                    '200': {
                        description: 'Ders bilgileri',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/Course' },
                            },
                        },
                    },
                    '404': { description: 'Ders bulunamadı' },
                },
            },
        },
        '/api/exams': {
            get: {
                tags: ['Exams'],
                summary: 'Tüm sınavları listele',
                security: [{ bearerAuth: [] }],
                responses: {
                    '200': {
                        description: 'Sınav listesi',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'array',
                                    items: { $ref: '#/components/schemas/Exam' },
                                },
                            },
                        },
                    },
                },
            },
        },
        '/api/exams/{id}/submit': {
            post: {
                tags: ['Exams'],
                summary: 'Sınav cevaplarını gönder',
                security: [{ bearerAuth: [] }],
                parameters: [
                    { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
                ],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    answers: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                questionId: { type: 'string' },
                                                selectedOption: { type: 'string' },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                responses: {
                    '200': { description: 'Sınav gönderildi' },
                    '400': { description: 'Geçersiz cevaplar' },
                },
            },
        },
        '/api/optical/scan': {
            post: {
                tags: ['Optical'],
                summary: 'Optik form tara',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'multipart/form-data': {
                            schema: {
                                type: 'object',
                                properties: {
                                    image: { type: 'string', format: 'binary' },
                                    sessionId: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    '200': {
                        description: 'Tarama sonucu',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/OMRResult' },
                            },
                        },
                    },
                },
            },
        },
        '/health': {
            get: {
                summary: 'Health check',
                responses: {
                    '200': {
                        description: 'API sağlık durumu',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        status: { type: 'string', example: 'ok' },
                                        timestamp: { type: 'string', format: 'date-time' },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },
    },
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
            },
        },
        schemas: {
            AuthResponse: {
                type: 'object',
                properties: {
                    success: { type: 'boolean' },
                    data: {
                        type: 'object',
                        properties: {
                            user: { $ref: '#/components/schemas/User' },
                            accessToken: { type: 'string' },
                            refreshToken: { type: 'string' },
                        },
                    },
                },
            },
            User: {
                type: 'object',
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    email: { type: 'string', format: 'email' },
                    name: { type: 'string' },
                    role: { type: 'string', enum: ['student', 'instructor', 'admin'] },
                    createdAt: { type: 'string', format: 'date-time' },
                },
            },
            Course: {
                type: 'object',
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    code: { type: 'string', example: 'CS101' },
                    title: { type: 'string' },
                    description: { type: 'string' },
                    instructorId: { type: 'string', format: 'uuid' },
                    thumbnailUrl: { type: 'string', format: 'uri' },
                    isPublished: { type: 'boolean' },
                    createdAt: { type: 'string', format: 'date-time' },
                },
            },
            CourseCreate: {
                type: 'object',
                required: ['code', 'title'],
                properties: {
                    code: { type: 'string' },
                    title: { type: 'string' },
                    description: { type: 'string' },
                },
            },
            Exam: {
                type: 'object',
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    title: { type: 'string' },
                    courseId: { type: 'string', format: 'uuid' },
                    duration: { type: 'integer', description: 'Duration in minutes' },
                    startTime: { type: 'string', format: 'date-time' },
                    endTime: { type: 'string', format: 'date-time' },
                    isActive: { type: 'boolean' },
                },
            },
            OMRResult: {
                type: 'object',
                properties: {
                    success: { type: 'boolean' },
                    formId: { type: 'string' },
                    studentId: { type: 'string' },
                    answers: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                questionNumber: { type: 'integer' },
                                selectedOption: { type: 'string' },
                                confidence: { type: 'number' },
                            },
                        },
                    },
                    confidence: { type: 'number' },
                    processingTime: { type: 'number' },
                },
            },
            Pagination: {
                type: 'object',
                properties: {
                    page: { type: 'integer' },
                    limit: { type: 'integer' },
                    total: { type: 'integer' },
                    totalPages: { type: 'integer' },
                },
            },
        },
    },
};

// HTML template for Swagger UI
export const swaggerHtml = `
<!DOCTYPE html>
<html>
<head>
    <title>LMS-2025 API Documentation</title>
    <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
</head>
<body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
        window.onload = function() {
            SwaggerUIBundle({
                url: '/api/docs/spec',
                dom_id: '#swagger-ui',
                presets: [SwaggerUIBundle.presets.apis, SwaggerUIBundle.SwaggerUIStandalonePreset],
                layout: 'BaseLayout'
            });
        }
    </script>
</body>
</html>
`;
