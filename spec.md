# HerIdea — Product & Technical Specification

**Tagline:** Learn from her. Grow with her. Empower each other.

**Status:** Draft v0.1 — implementation မစခင် team alignment အတွက်

## 1. Product definition

HerIdea သည် အမျိုးသမီးများ၏ လက်ရှိရှိပြီးသား skills များကို professional learning, supportive community, portfolio နှင့် practical opportunities များဖြင့် income-generating opportunities အဖြစ် တိုးတက်စေရန် တည်ဆောက်မည့် mobile-first web platform ဖြစ်သည်။

### Three pillars

1. **Community — Connect:** posts, discussions, success stories, support and networking.
2. **Academy — Learn:** professional-led courses, lessons, assignments, feedback and progress.
3. **Opportunity — Grow:** skill portfolios, collaboration requests and opportunity listings.

### Product principles

- Human-led and transparent; AI-dependent recommendation မသုံးပါ။
- Burmese-first, English-ready; language and low-bandwidth usage ကို ဦးစားပေးပါ။
- Practical evidence ကို formal qualification ထက်တန်ဖိုးထားပါ။
- Anonymous participation, moderation, reporting နှင့် privacy ကို core feature အဖြစ် သတ်မှတ်ပါ။
- MVP တွင် feature အနည်းငယ်ကို end-to-end အလုပ်လုပ်အောင် ပြီးစီးစေပြီး နောက်ပိုင်းတွင် တိုးချဲ့ပါ။

## 2. Goals and success criteria

### MVP goals

- User တစ်ဦးသည် register/login ပြုလုပ်ပြီး profile, skills, interests, availability နှင့် goals ဖြည့်နိုင်ရမည်။
- Community feed တွင် post ဖတ်/ရေး၊ comment, like နှင့် report ပြုလုပ်နိုင်ရမည်။
- Learner သည် rule-based recommendation ဖြင့် course ရွေး၊ enroll, lesson ပြီးမြောက်၊ assignment တင်နိုင်ရမည်။
- Instructor သည် course/lesson/assignment ဖန်တီးပြီး learner submission ကို feedback ပေးနိုင်ရမည်။
- Learner သည် progress နှင့် completion certificate status ကိုမြင်နိုင်ရမည်။
- Learner သည် portfolio, work sample နှင့် completed project များ ဖန်တီးနိုင်ရမည်။
- User သည် collaboration request နှင့် opportunity listing များကို ရှာဖွေ/တင်နိုင်ရမည်။
- Admin သည် instructor verification, content report, course/opportunity approval ကို စီမံနိုင်ရမည်။

### MVP success metrics

- Registration မှ profile completion အထိ funnel.
- Course enrollment, lesson completion, assignment submission, course completion.
- Community meaningful interactions: comments, reports resolved, success stories.
- Published portfolios and accepted collaboration requests.
- Opportunity views and applications.

Metrics များကို user activity မှသာ စုဆောင်းမည်။ မရှိသေးသော usage statistics ကို မတီထွင်ပါ။

## 3. Roles and permissions

| Role | Main permissions |
|---|---|
| User | Profile, skills, enrollments, lessons, assignments, portfolio, posts, comments, collaboration and opportunity actions |
| Professional | Learner permissions + instructor profile, course/lesson/assignment CRUD, submission feedback |
| Admin | User/instructor verification, moderation, report resolution, course/opportunity approval, taxonomy management |

Permission စစ်ဆေးမှုကို UI တွင်သာ မထားဘဲ server-side တွင် အမြဲ enforce လုပ်ရမည်။

## 4. MVP user journeys

### User journey

`Register → Profile setup → Select existing skills/interests → View recommendations → Enroll → Learn → Submit assignment → Receive feedback → Complete course → Publish portfolio → Find opportunity/collaborator`

### Professional journey

`Apply as instructor → Admin verification → Create course → Add lessons/assignments → Publish → Review submissions → Give feedback`

### Admin journey

`Admin login → Review instructor applications/reports → Approve or reject → Moderate content → Review course/opportunity listings → View impact metrics`

## 5. Functional requirements

### 5.1 Authentication and onboarding

- Email/password authentication in MVP; social login is future scope.
- Passwords must never be stored directly by the application.
- User chooses preferred language: Burmese or English.
- Onboarding fields: display name, occupation/background, existing skills, learning interests, availability, career/business goal.
- User may edit profile and privacy visibility after onboarding.
- Session cookies must be `HttpOnly`, `Secure` in production, and use CSRF-safe mutations.

### 5.2 Profile and skills

- Skills are selected from an admin-managed taxonomy and may include a free-text pending skill suggestion.
- Skill records distinguish `existing`, `learning`, and `developed` states.
- Profile visibility: `public`, `members_only`, or `private`.
- Portfolio visibility is independently configurable.
- User can add bio, work samples, completed courses and projects to portfolio.

### 5.3 Community

- Feed supports posts, success stories and discussion-room posts.
- MVP discussion rooms: Career Café, Business Corner, Mother's Corner, Student Lounge, Women's Wellness, Safe Space, Casual Corner.
- Post/comment supports public identity or anonymous display.
- Anonymous identity is hidden from normal users but remains auditable by admins.
- Users can like, comment, report and block.
- Report reasons: harassment, hate/abuse, spam/scam, misinformation, privacy violation, other.
- Admin can hide content, resolve report, suspend user, and record moderation reason.
- Peer advice must display a clear disclaimer that it is not professional/legal/medical advice.

### 5.4 Academy

- Course fields: title, summary, description, category, language, level, estimated duration, instructor, cover image, status.
- Course status: `draft`, `pending_review`, `published`, `archived`.
- Lesson types: text, video URL, audio URL, image/resource, external link.
- A course may contain ordered lessons and practical assignments.
- Learner can enroll in published courses and mark lessons complete.
- Assignment fields: instructions, due date (optional), accepted submission type, rubric.
- Learner can submit text and/or file metadata; instructor can review and provide feedback.
- Progress is derived from completed lessons and assignment status; it must not be manually editable by learners.
- Certificate in MVP is a platform-generated completion record/printable page. Verifiable public certificate URL is future scope.

### 5.5 Rule-based recommendations

Recommendations must be explainable and deterministic. Initial course score:

| Factor | Weight |
|---|---:|
| Desired skill relevance | 40% |
| Career/business goal alignment | 30% |
| Skill-level fit | 15% |
| Preferred language | 10% |
| Availability fit | 5% |

`score = Σ(normalized_factor × weight)` and display as a percentage rounded to the nearest whole number.

Implementation rules:

- Skill/category/goal matching uses normalized taxonomy IDs, not free-text equality only.
- Every recommendation stores a short reason, e.g. “Matches your digital marketing interest and Burmese preference.”
- Missing profile fields reduce only the relevant factor; they must not cause an exception.
- Ties are resolved by published date descending, then course ID ascending.
- The same scoring service should later support opportunities and collaborators with a separate weight configuration.

### 5.6 Opportunity and collaboration

- Opportunity types: internship, freelance, part-time, remote, workshop, training, business collaboration, entrepreneurship program.
- Listing fields: title, description, type, required skills, location/remote mode, language, availability, deadline, external/apply URL, owner, status.
- Opportunity status: `draft`, `pending_review`, `published`, `closed`, `rejected`.
- For the hackathon, demonstration listings must be visibly marked as `Demo data`.
- Collaboration request fields: title, idea, description, required skills, availability, preferred working arrangement, status.
- Members can express interest, view public portfolios and send connection requests.
- Private messaging is a post-MVP feature; MVP may use an external contact/action link or connection request only.

### 5.7 Admin and moderation

- Admin dashboard must show pending instructor applications, reports, courses and opportunities.
- Every admin action stores actor, target, action, reason and timestamp in an audit log.
- Soft-delete user-generated content; preserve moderation/audit records.
- Rate-limit post creation, comments, reports and login attempts.

## 6. Routes and API boundary

### Web routes

```text
/                         Landing / authenticated home
/auth/login               Login
/auth/register            Registration
/onboarding               Profile setup
/community                Feed and rooms
/community/rooms/[slug]   Discussion room
/academy                  Course catalog
/academy/[courseId]       Course detail
/academy/[courseId]/learn Lesson player and progress
/opportunities            Opportunity board
/collaborate              Collaboration board
/members/[userId]         Public member/portfolio profile
/portfolio                Own portfolio
/dashboard                Learner dashboard
/instructor               Instructor workspace
/admin                    Admin workspace
```

### API conventions

- Next.js Route Handlers under `/api/*` are the default API boundary for MVP.
- Server Actions may be used for same-app mutations only when authorization remains explicit and testable.
- JSON errors use `{ "error": { "code": "...", "message": "..." } }`.
- Every mutation validates input on the server with a shared schema library.
- Pagination uses cursor pagination for feeds and lists where possible.
- API responses must never expose password hashes, private email addresses, anonymous author identities, or internal moderation notes.

## 7. Technical architecture

### Stack

- **Frontend/full-stack:** Next.js with TypeScript, App Router, React.
- **UI:** Tailwind CSS and an accessible component system agreed by the team before implementation.
- **Database:** Neon Lakebase Postgres.
- **ORM/migrations:** Drizzle ORM + Drizzle Kit (proposed default; team may approve Prisma before coding starts).
- **Validation:** Zod or equivalent shared schema validation.
- **Authentication:** Better Auth-compatible implementation; exact provider is an ADR decision before auth code. Do not expose database credentials to the browser.
- **Files:** Object storage abstraction; local filesystem only for development. Do not depend on container disk in production.
- **Runtime:** Node.js LTS inside a multi-stage Docker image.
- **Testing:** Vitest for unit/integration tests, Playwright for critical browser flows.

### Application shape

```text
Browser
  ↓
Next.js UI / Server Components / Route Handlers
  ↓
Domain services (auth, matching, academy, community, moderation)
  ↓
Drizzle repositories → Neon Postgres
  ↓
Object storage adapter (work samples and course assets)
```

Rules:

- Keep database queries in repository/data-access modules; do not scatter raw SQL through UI components.
- Keep recommendation logic as a pure, unit-testable domain service.
- Keep storage behind an adapter so local, Render and AWS storage providers can be swapped.
- Use pooled `DATABASE_URL` for normal application traffic and a direct/migration URL only where the migration tool requires it.
- No database access from client components.

## 8. Initial data model

Table names are provisional; migrations are the source of truth after implementation begins.

```text
users
profiles
roles / user_roles
skills
user_skills
goals
availability_preferences
instructor_applications
instructor_profiles

discussion_rooms
posts
comments
post_likes
reports
blocks
moderation_actions

course_categories
courses
course_lessons
course_assignments
enrollments
lesson_progress
assignment_submissions
instructor_feedback
certificates

portfolios
portfolio_items
work_samples
collaboration_requests
collaboration_interests
connections

opportunities
opportunity_skills
opportunity_applications

notifications
audit_logs
```

Common conventions:

- UUID primary keys, UTC timestamps, `created_at` and `updated_at`.
- `deleted_at` for soft deletion where moderation or audit history matters.
- Foreign keys and unique constraints are mandatory for ownership and duplicate-prevention rules.
- User-generated text is stored as plain text/structured JSON only; do not render unsanitized HTML.
- Index foreign keys, published/status fields, feed timestamps, and matching join tables.

## 9. Security, privacy and accessibility

- Validate and authorize every server mutation.
- Apply least-privilege database credentials; secrets exist only in environment variables.
- Sanitize uploaded file names, verify MIME/type and size, and store files outside the app container.
- Do not allow executable uploads. Generate safe object keys.
- Use secure headers, CSP where practical, HTTPS in production, and dependency/security scanning in CI.
- Provide account deletion/export policy before launch; define retention for reports and audit logs.
- Anonymous posts hide display identity from members while preserving admin auditability.
- Use semantic HTML, keyboard navigation, visible focus states, accessible labels, adequate contrast and responsive layouts.
- Burmese and English strings must come from an i18n layer; do not hard-code UI text in components.
- Optimize images, use pagination, lazy loading and lightweight pages for slower connections.

## 10. Environments and configuration

Environments:

```text
local       developer machine / Docker Compose where useful
preview     pull request or feature branch
staging     shared QA environment
production  live service
```

Required configuration names (values must never be committed):

```text
DATABASE_URL
DATABASE_URL_DIRECT          # migrations, if required by chosen driver
AUTH_SECRET
APP_URL
STORAGE_ENDPOINT             # provider-specific, optional in local
STORAGE_BUCKET
STORAGE_ACCESS_KEY
STORAGE_SECRET_KEY
```

Commit `.env.example`; ignore `.env`, `.env.local`, secrets, build output and uploaded files.

## 11. Docker and deployment

### Docker requirements

- Multi-stage build: dependencies → build → minimal runtime.
- Pin the Node major version and package manager version.
- Run as a non-root user.
- Expose the application port through `PORT` and bind to `0.0.0.0`.
- Add a health endpoint such as `/api/health` that checks application readiness without leaking secrets.
- Do not run destructive migrations automatically on container startup. Use a reviewed migration step in CI/CD or the platform pre-deploy phase.

### Render target

- Deploy the repository Dockerfile as a Render Web Service.
- Configure environment variables in Render, not in git.
- Configure health check path `/api/health`.
- Use a pre-deploy migration command only after the migration workflow is agreed and tested.
- Persistent local disk is not the source of truth for user uploads; use the storage adapter.

### AWS target

- Build the same image and push it to Amazon ECR.
- Run it with ECS/Fargate behind an Application Load Balancer, or use the team's approved equivalent.
- Store secrets in AWS Secrets Manager/Parameter Store and inject them at runtime.
- Use CloudWatch logs and a health check against `/api/health`.
- Keep Neon as the database unless the team explicitly approves a migration; hosting provider and database provider are decoupled.

## 12. Testing and quality gates

Before merging:

- Typecheck passes.
- Lint and formatting checks pass.
- Unit tests cover recommendation scoring, authorization policies and progress calculation.
- Integration tests cover registration/profile, enrollment/progress, submission/feedback and moderation.
- Playwright covers the main demonstration workflow.
- Migration applies to a clean database and can be checked on an isolated Neon branch.
- No secrets, debug logs or demo-only bypasses are committed.

Definition of done for a feature:

1. Requirements and acceptance criteria are written.
2. UI, server validation, authorization and database migration are complete.
3. Burmese/English labels and empty/loading/error states exist.
4. Tests cover the important success and failure paths.
5. Reviewer can run it from README instructions.
6. Accessibility and security checks are completed for the affected flow.

## 13. Suggested implementation phases

### Phase 0 — Foundation

Repository conventions, Next.js bootstrap, Docker, environment validation, CI, database connection, migrations, i18n and design tokens.

### Phase 1 — Identity and profile

Auth, roles, onboarding, skill taxonomy, profile visibility and learner dashboard shell.

### Phase 2 — Academy core

Course catalog, course detail, enrollment, lessons, assignments, progress and instructor feedback.

### Phase 3 — Community and safety

Feed, rooms, posts/comments/likes, anonymous mode, reports, blocks and admin moderation.

### Phase 4 — Opportunity journey

Portfolio, work samples, collaboration requests, opportunity board and deterministic recommendations.

### Phase 5 — Demo hardening

Certificate page, seed/demo data, responsive/accessibility pass, E2E workflow, Render deployment and AWS deployment notes.

## 14. Explicitly out of MVP scope

- AI/LLM-based recommendations or chat.
- Real-time chat, voice/video calls and notifications push.
- Payment, paid courses, payroll or job-placement guarantees.
- Fully automated instructor identity verification.
- Advanced moderation/classification.
- Native iOS/Android apps.
- Public certificate verification service.
- Full marketplace transaction workflow.

## 15. Open decisions before coding

These must be recorded as ADRs before the related feature is implemented:

- Authentication provider and exact session model.
- Drizzle vs Prisma; default proposal is Drizzle.
- Object storage provider and image/video processing approach.
- Whether opportunity applications stay internal or link to an external destination.
- Whether private messaging is included in the hackathon demo.
- Primary Neon region, based on team/deployment location and enabled services.
- Exact visual design system and translation ownership.

## 16. Demo acceptance checklist

The hackathon demo is accepted when a judge can follow this without manual database edits:

`Register as Thandar → choose cooking + digital marketing goal → see explainable course recommendations → enroll → complete a lesson → submit a practical assignment → receive instructor feedback → see progress/certificate status → add work sample to portfolio → discover a collaborator/opportunity → observe community safety/report flow.`

---

## References

- Neon documentation: <https://neon.com/docs/>
- Render Next.js deployment: <https://render.com/docs/deploy-nextjs-app>
- Render Docker deployment: <https://render.com/docs/docker>
- AWS ECS container image workflow: <https://docs.aws.amazon.com/AmazonECS/latest/developerguide/create-container-image.html>
