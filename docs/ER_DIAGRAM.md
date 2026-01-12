# LMS-2025 Veritabanı ER Diyagramı

Bu belge, LMS-2025 veritabanı şemasının varlık-ilişki (ER) diyagramını içerir.

## Diyagram

```mermaid
erDiagram
    %% Kullanıcı Yönetimi
    users {
        uuid id PK
        varchar email UK
        varchar username UK
        varchar password_hash
        varchar first_name
        varchar last_name
        enum role
        enum status
        boolean two_factor_enabled
        timestamp created_at
    }
    
    user_profiles {
        uuid id PK
        uuid user_id FK
        varchar student_number
        varchar department
        varchar faculty
        date birth_date
    }
    
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        varchar token_hash
        inet ip_address
        timestamp expires_at
    }
    
    login_history {
        uuid id PK
        uuid user_id FK
        inet ip_address
        boolean success
        timestamp created_at
    }

    %% Kurs Yönetimi
    categories {
        uuid id PK
        varchar name
        varchar slug UK
        uuid parent_id FK
    }
    
    courses {
        uuid id PK
        varchar code UK
        varchar title
        varchar slug UK
        uuid category_id FK
        uuid instructor_id FK
        boolean is_published
        decimal price
    }
    
    course_modules {
        uuid id PK
        uuid course_id FK
        varchar title
        int sort_order
        boolean is_published
    }
    
    course_contents {
        uuid id PK
        uuid module_id FK
        varchar title
        enum content_type
        varchar content_url
        int duration_seconds
    }
    
    course_prerequisites {
        uuid id PK
        uuid course_id FK
        uuid required_course_id FK
        decimal minimum_grade
    }
    
    course_instructors {
        uuid id PK
        uuid course_id FK
        uuid user_id FK
        varchar role
    }
    
    enrollments {
        uuid id PK
        uuid user_id FK
        uuid course_id FK
        decimal progress_percentage
        timestamp completed_at
    }
    
    content_progress {
        uuid id PK
        uuid user_id FK
        uuid content_id FK
        decimal progress_percentage
        int watch_time_seconds
    }

    %% Sınav Sistemi
    question_categories {
        uuid id PK
        varchar name
        uuid parent_id FK
        uuid course_id FK
    }
    
    questions {
        uuid id PK
        uuid category_id FK
        uuid created_by FK
        enum question_type
        text content
        jsonb options
        jsonb correct_answer
        decimal points
        int difficulty_level
    }
    
    exams {
        uuid id PK
        uuid course_id FK
        uuid created_by FK
        varchar title
        int duration_minutes
        decimal passing_score
        enum status
    }
    
    exam_questions {
        uuid id PK
        uuid exam_id FK
        uuid question_id FK
        int sort_order
        decimal points_override
    }
    
    exam_attempts {
        uuid id PK
        uuid exam_id FK
        uuid user_id FK
        int attempt_number
        timestamp started_at
        timestamp submitted_at
        decimal score
        boolean passed
    }
    
    exam_answers {
        uuid id PK
        uuid attempt_id FK
        uuid question_id FK
        jsonb answer_data
        decimal points_earned
        boolean is_correct
    }

    %% Optik Okuyucu
    optical_form_templates {
        uuid id PK
        varchar name
        int question_count
        int options_per_question
        jsonb layout_config
    }
    
    optical_scan_sessions {
        uuid id PK
        uuid exam_id FK
        uuid template_id FK
        uuid created_by FK
        varchar name
        jsonb answer_key
        enum status
    }
    
    optical_scan_results {
        uuid id PK
        uuid session_id FK
        uuid student_id FK
        varchar student_number
        jsonb raw_json_output
        jsonb processed_answers
        decimal score
        enum status
    }
    
    optical_scan_issues {
        uuid id PK
        uuid result_id FK
        varchar issue_type
        int question_number
        boolean resolved
    }

    %% Diğer
    notifications {
        uuid id PK
        uuid user_id FK
        varchar title
        text message
        varchar type
        timestamp read_at
    }
    
    audit_logs {
        uuid id PK
        uuid user_id FK
        varchar action
        varchar entity_type
        uuid entity_id
        jsonb old_values
        jsonb new_values
    }

    %% İlişkiler
    users ||--o| user_profiles : "has"
    users ||--o{ refresh_tokens : "has"
    users ||--o{ login_history : "has"
    users ||--o{ courses : "teaches"
    users ||--o{ enrollments : "enrolled in"
    users ||--o{ questions : "creates"
    users ||--o{ exams : "creates"
    users ||--o{ exam_attempts : "takes"
    users ||--o{ notifications : "receives"
    users ||--o{ audit_logs : "performs"
    
    categories ||--o{ categories : "parent of"
    categories ||--o{ courses : "contains"
    
    courses ||--o{ course_modules : "contains"
    courses ||--o{ course_prerequisites : "requires"
    courses ||--o{ course_prerequisites : "is required by"
    courses ||--o{ course_instructors : "taught by"
    courses ||--o{ enrollments : "has"
    courses ||--o{ exams : "has"
    courses ||--o{ question_categories : "has"
    
    course_modules ||--o{ course_contents : "contains"
    
    course_contents ||--o{ content_progress : "tracked by"
    
    question_categories ||--o{ question_categories : "parent of"
    question_categories ||--o{ questions : "contains"
    
    questions ||--o{ exam_questions : "used in"
    questions ||--o{ exam_answers : "answered by"
    
    exams ||--o{ exam_questions : "contains"
    exams ||--o{ exam_attempts : "has"
    exams ||--o{ optical_scan_sessions : "linked to"
    
    exam_attempts ||--o{ exam_answers : "contains"
    
    optical_form_templates ||--o{ optical_scan_sessions : "used by"
    
    optical_scan_sessions ||--o{ optical_scan_results : "contains"
    
    optical_scan_results ||--o{ optical_scan_issues : "has"
```

## Tablo İlişkileri Özeti

### Kullanıcı Modülü
- `users` → `user_profiles` (1:1)
- `users` → `refresh_tokens` (1:N)
- `users` → `login_history` (1:N)

### Kurs Modülü
- `categories` → `categories` (Self-referencing, N:1 - Hiyerarşik)
- `courses` → `course_modules` (1:N)
- `course_modules` → `course_contents` (1:N)
- `courses` ↔ `courses` via `course_prerequisites` (M:N - Ön koşullar)
- `courses` ↔ `users` via `course_instructors` (M:N - Eğitmenler)
- `courses` ↔ `users` via `enrollments` (M:N - Kayıtlar)

### Sınav Modülü
- `exams` → `exam_questions` → `questions` (M:N)
- `exams` → `exam_attempts` (1:N)
- `exam_attempts` → `exam_answers` (1:N)
- `questions` → `question_categories` (N:1)

### Optik Okuyucu Modülü
- `optical_form_templates` → `optical_scan_sessions` (1:N)
- `optical_scan_sessions` → `optical_scan_results` (1:N)
- `optical_scan_results` → `optical_scan_issues` (1:N)
- `optical_scan_results` → `users` (N:1 - Öğrenci eşleştirme)

## Veri Türleri

### ENUM Türleri
| ENUM | Değerler |
|------|----------|
| `user_role` | super_admin, manager, instructor, assistant, student, guest |
| `user_status` | active, inactive, suspended, pending_verification |
| `content_type` | video, pdf, scorm, html, audio, interactive, quiz, assignment |
| `question_type` | 12 farklı soru türü |
| `exam_status` | draft, published, active, completed, archived |
| `optical_scan_status` | pending, processing, completed, failed, needs_review |

### JSON Alanları
- `options` - Soru seçenekleri
- `correct_answer` - Doğru cevaplar
- `content_data` - SCORM/interaktif içerik verileri
- `raw_json_output` - Optik okuyucu ham çıktısı
- `answer_key` - Cevap anahtarı
- `layout_config` - Form şablon yapılandırması

## Performans İndeksleri

Önemli sorgular için optimizasyon indeksleri:

```sql
-- Kullanıcı aramaları
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- Kurs sorguları
CREATE INDEX idx_courses_instructor_id ON courses(instructor_id);
CREATE INDEX idx_courses_is_published ON courses(is_published);

-- Kayıt kontrolleri
CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX idx_enrollments_course_id ON enrollments(course_id);

-- Soru aramaları
CREATE INDEX idx_questions_tags ON questions USING GIN(tags);

-- Sınav sorguları
CREATE INDEX idx_exam_attempts_user_id ON exam_attempts(user_id);
CREATE INDEX idx_exam_attempts_exam_id ON exam_attempts(exam_id);
```
