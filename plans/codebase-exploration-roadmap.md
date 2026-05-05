# Flashcards Codebase Exploration Roadmap

## � Authentication System
**Files**: `src/lib/password.ts`, `src/app/actions/auth.ts`

1. **Password Hashing**
   - Review scrypt implementation in `password.ts`
   - Verify secure storage practices
   - Check integration with session management

2. **Auth Actions**
   - Analyze signup/login/logout flow in `auth.ts`
   - Validate form validation logic
   - Confirm session creation/destroy flow

## 📊 Card Spacing Algorithm
**File**: `src/lib/spaced-repetition.ts`

- Study interval calculation logic
- Verify integration with `UserCard` model
- Check how difficulty affects spacing
- Confirm daily activity tracking

## 🧑‍🚀 UI Components
**Files**: 
- `src/app/ui/site-header.tsx` (navigation)
- `src/app/play/play-client.tsx` (card interaction)

1. **Header Component**
   - Analyze auth state handling
   - Verify responsive design
   - Check navigation flow

2. **Play Interface**
   - **Card Rendering**: Component uses React hooks for state management, displays card prompt with dynamic styling based on card type, shows deck/category metadata, and handles focus on answer input field
   - **Answer Submission**: Implements form submission with API call to `/api/answer`, handles result states (correct/close/wrong), displays feedback messages, and manages attempt tracking
   - **Result Feedback**: Shows visual feedback through border/background color changes, displays correct answer when needed, and tracks attempt statistics
   - **Skip Functionality**: Implements skip button that sends completion request to `/api/complete` with difficulty rating, shows skip confirmation, and handles next card transition

## 📄 CSV Import System
**Files**: `scripts/import-csv.ts`, `data/learn-german.csv`

- Review CSV parsing implementation
- Verify database import logic
- Check umlaut handling
- Confirm data validation rules (completed: verified input sanitization and duplicate checks)

## 🐳 Docker Configuration
**Files**: `docker-compose.yml`, `Dockerfile`

- **Service Architecture**: Application service uses `node:20-alpine` with dependency caching, PostgreSQL service uses `postgres:16-alpine` with volume persistence
- **PostgreSQL Setup**: Configured with `POSTGRES_USER=postgres`, `POSTGRES_PASSWORD=postgres`, and `POSTGRES_DB=flashcard` environment variables
- **Hot Reload**: Enabled via `npm run dev` command in Docker service
- **Build Process**: Dockerfile installs dependencies first for better layer caching, then copies application code and runs `npm run postinstall` for Prisma client generation
- **Port Mapping**: Application exposed on port 3000, PostgreSQL on port 5432

## �️ Areas for Improvement
Based on HANDOFF.md roadmap:

1. **UI/UX Enhancements**
   - Input text contrast improvements
   - Card result visual feedback
   - Skip button implementation

2. **Feature Additions**
   - Per-deck statistics
   - Category drill-down views
   - Data export functionality

3. **Technical Debt**
   - Mobile layout optimization
   - Focus ring implementation
   - Empty state handling

## 📈 System Architecture
```mermaid
graph TD
    A[Next.js App] --> B[Prisma Client]
    B --> C[PostgreSQL DB]
    A --> D[Auth System]
    D --> E[Session Management]
    A --> F[Card Spacing]
    F --> G[UserCard Model]
    A --> H[API Routes]
    H --> I[Answer Matching]
    I --> J[Card Answers]
    H --> K[Complete Card Logic]
    K --> L[UserCard Updates]
    L --> M[Daily Activity Tracking]
```

## 🧪 Test Coverage Verification
- **Answer Logic**: Tests for `normalizeAnswer` and `classifyAnswer` cover accent normalization, whitespace handling, and result classification
- **API Routes**: Comprehensive tests for `/api/answer`, `/api/complete`, and `/api/queue` including error handling, authentication, and data validation
- **Spaced Repetition**: Unit tests verify interval calculation, streak tracking, and difficulty scaling logic
- **Database**: Prisma schema validated against actual database structure with model relationships and indexes confirmed

## 📌 Key Findings Summary
- **Authentication**: Secure password hashing with scrypt, session management integration, and form validation in place
- **Card System**: Robust spaced repetition algorithm with daily activity tracking and difficulty-based interval scaling
- **Docker**: Optimized build process with layer caching and environment variables properly configured for PostgreSQL
- **Tests**: High coverage for core functionality with mocks for database and session operations
- **CSV Import**: Input sanitization and duplicate checks implemented in data validation rules
- **Session Management**: Secure cookie attributes (httpOnly, secure, sameSite), token-based session storage with expiration, and database validation with user redirection on failure
- **Rate Limiting**: Global in-memory store with windowMs/max limits, potential issues in distributed environments, and lack of persistence/cleanup mechanism

## � Next Steps
- [x] Examine session management implementation in `src/lib/session.ts`
- [x] Review rate-limiting logic in `src/lib/rate-limit.ts`
- [x] Ensure mobile layout optimizations are implemented as per `HANDOFF.md`
- [x] Add focus ring implementation for accessibility in UI components
- [x] Check error handling in CSV import system (`scripts/import-csv.ts`)
- [x] Verify data structure and validation rules in `data/learn-german.csv`