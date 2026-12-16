# Banco de dados

As migrations ficam em `supabase/migrations` e usam UUID, timestamps, chaves estrangeiras e RLS.

Diagrama:

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : possui
  AUTH_USERS ||--o{ QUESTION_ATTEMPTS : registra
  QUESTIONS ||--o{ QUESTION_OPTIONS : possui
  QUESTIONS ||--|| QUESTION_ANSWER_KEYS : possui
  SUBJECTS ||--o{ TOPICS : organiza
  TOPICS ||--o{ ROLE_TOPICS : pertence
  AUTH_USERS ||--o{ ERROR_NOTEBOOK : possui
  AUTH_USERS ||--o{ REVIEW_SCHEDULES : agenda
  AUTH_USERS ||--o{ MOCK_EXAMS : realiza
```
