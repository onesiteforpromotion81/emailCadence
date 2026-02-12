# Email Cadence Monorepo

Monorepo for an **email cadence** app: define multi-step email sequences (cadences), enroll contacts, and run steps on a schedule via **Temporal** workflows.

---

## Install and run

1. **Install dependencies:** `npm install`
2. **Temporal:** Assume Temporal.io is available (e.g. run `temporal server start-dev` locally). Configure via environment:

   | Variable | Description | Example |
   |----------|-------------|--------|
   | `TEMPORAL_ADDRESS` | Temporal server address | `localhost:7233` |
   | `TEMPORAL_NAMESPACE` | Namespace | `default` |
   | `TEMPORAL_TASK_QUEUE` | Task queue name | `email-cadence` |

   Set in `apps/worker/.env` and `apps/api/.env` (or export in the shell).

3. **Start all apps:** `npm run dev` (runs web + api + worker via Turbo). Or run individually:
   - `npm run dev:web` – Next.js (http://localhost:3000)
   - `npm run dev:api` – NestJS API (http://localhost:3001)
   - `npm run dev:worker` – Temporal worker (connects to Temporal server)

---

## Example API calls

Base URL: `http://localhost:3001`

**Create cadence**
```bash
curl -X POST http://localhost:3001/cadences -H "Content-Type: application/json" -d "{\"name\":\"Welcome Flow\",\"steps\":[{\"id\":\"1\",\"type\":\"SEND_EMAIL\",\"subject\":\"Welcome\",\"body\":\"Hello there\"},{\"id\":\"2\",\"type\":\"WAIT\",\"seconds\":10},{\"id\":\"3\",\"type\":\"SEND_EMAIL\",\"subject\":\"Follow up\",\"body\":\"Checking in\"}]}"
```

**Get cadence**
```bash
curl http://localhost:3001/cadences/:id
```

**Update cadence**
```bash
curl -X PUT http://localhost:3001/cadences/:id -H "Content-Type: application/json" -d "{\"steps\":[{\"id\":\"1\",\"type\":\"SEND_EMAIL\",\"subject\":\"Updated\",\"body\":\"Updated body\"}]}"
```

**Start workflow (enroll contact)**
```bash
curl -X POST http://localhost:3001/enrollments -H "Content-Type: application/json" -d "{\"cadenceId\":\"<cadence-id>\",\"contactEmail\":\"user@example.com\"}"
```

**Get enrollment state**
```bash
curl http://localhost:3001/enrollments/:id
```

**Update running workflow**
```bash
curl -X POST http://localhost:3001/enrollments/:id/update-cadence -H "Content-Type: application/json" -d "{\"steps\":[{\"id\":\"1\",\"type\":\"SEND_EMAIL\",\"subject\":\"New step\",\"body\":\"New body\"}]}"
```

---

## How the project is structured

| Package | Role |
|--------|------|
| **@emailcadence/shared** | Shared TypeScript types and DTOs (Cadence, Enrollment, etc.). Used by api, web, and worker. |
| **api** | NestJS REST API. CRUD for cadences and enrollments; starts Temporal workflows when you enroll a contact. |
| **web** | Next.js 14 app. UI to create/edit cadences and enroll contacts. Calls the API. |
| **worker** | Temporal worker. Runs the email-cadence workflow and activities (e.g. sending emails). |

**Flow:** Web → API → Temporal → Worker. The API stores cadences/enrollments in memory and starts a workflow; the worker executes the workflow steps (activities).

---

## Where to edit what

- **Shared types / DTOs** → `apps/shared/src/types/` (e.g. `cadence.ts`, `enrollment.ts`, `email.ts`). Run `npm run dev` so shared is rebuilt; api, web, and worker use it.
- **API routes and logic** → `apps/api/src/` (controllers in `cadence/`, `enrollment/`, services in `storage/`, `temporal/`).
- **Web UI** → `apps/web/src/` (App Router: `app/`, components in `components/`).
- **Workflow and activities** → `apps/worker/src/workflows/`, `apps/worker/src/activities/`. Change steps or “send email” behavior here.

---

## Common tasks

| Task | What to do |
|------|------------|
| Add/change a cadence or enrollment field | Edit types in `apps/shared`, then update API + web (and worker if the workflow uses it). |
| Add a new API endpoint | Add controller method in `apps/api/src`, register in `app.module.ts`. |
| Change the UI (cadences or enrollments) | Edit `apps/web/src/components/CadenceManager.tsx` or `EnrollmentManager.tsx`. |
| Change workflow steps or timing | Edit `apps/worker/src/workflows/email-cadence.workflow.ts` and/or `activities/email.activities.ts`. |
| Point web at another API | Set `NEXT_PUBLIC_API_URL` (e.g. in `.env` in `apps/web`) or when building. |
| Run only API + web (no Temporal) | Use `npm run dev:no-worker`. |

---

## Full stack dev (API + Web + Worker with Temporal)

### 1. Install Temporal CLI (one-time, Windows)

1. Download: [Windows amd64](https://temporal.download/cli/archive/latest?platform=windows&arch=amd64) (or [arm64](https://temporal.download/cli/archive/latest?platform=windows&arch=arm64)).
2. Extract the ZIP and add the folder containing `temporal.exe` to your [PATH](https://docs.temporal.io/cli/setup-cli).
3. In a new terminal: `temporal --version` to confirm.

### 2. Start Temporal server

In **Terminal 1** (leave it open):

```bash
temporal server start-dev
```

- Temporal gRPC: `localhost:7233`
- Web UI: http://localhost:8233

### 3. Run the app

In **Terminal 2**:

```bash
cd D:\works\emailCardence_monorepo
npm run dev
```

All four packages (shared, api, web, worker) run. Worker connects to Temporal.

### 4. URLs

| Service    | URL                    |
|-----------|------------------------|
| Web app   | http://localhost:3000  |
| API       | http://localhost:3001  |
| Temporal UI | http://localhost:8233 |

---

## Run without the worker (no Temporal)

If you only need API + web:

```bash
npm run dev:no-worker
```

---

## Scripts

| Script              | Description                                      |
|---------------------|--------------------------------------------------|
| `npm run dev`       | Full stack — requires Temporal server (see above) |
| `npm run dev:no-worker` | API + web only, no Temporal needed           |
| `npm run build`     | Build all packages (order: shared → api, web, worker) |
| `npm run clean`     | Remove build outputs (dist, .next, etc.)        |
| `npm run format`     | Format code with Prettier                        |

---

## User interface guide

Open **http://localhost:3000**. You get one page with two tabs: **Cadences** and **Enrollments**.

---

### Cadences tab

**Purpose:** Define email sequences (cadences) that can later be used to enroll contacts.

1. **Create a cadence**
   - **Cadence name:** Any label (e.g. “Welcome Flow”).
   - **Steps (JSON):** A JSON array of steps. Each step has:
     - `id` – unique string (e.g. `"1"`, `"2"`).
     - `type` – either `"SEND_EMAIL"` or `"WAIT"`.
     - For **SEND_EMAIL:** `subject` and `body` (strings).
     - For **WAIT:** `seconds` (number).
   - Example you can paste and edit:
     ```json
     [
       { "id": "1", "type": "SEND_EMAIL", "subject": "Welcome!", "body": "Hi, welcome to our platform!" },
       { "id": "2", "type": "WAIT", "seconds": 10 },
       { "id": "3", "type": "SEND_EMAIL", "subject": "Getting started", "body": "Here's how to get started..." }
     ]
     ```
   - Click **Create Cadence**. The new cadence appears in “Existing Cadences”.

2. **Existing cadences**
   - Each card shows: name, version, number of steps, created date.
   - **Update Steps** – opens a prompt; paste new steps JSON to replace the cadence’s steps (only affects new enrollments or when you “Update running cadence” in Enrollments).
   - **View Steps** – expand to see the full steps JSON.

---

### Enrollments tab

**Purpose:** Add a contact to a cadence (start a workflow) and optionally update the steps for a running workflow.

1. **Enroll a contact**
   - **Select Cadence:** Choose one of the cadences you created.
   - **Contact Email:** Enter the recipient’s email.
   - Click **Start Workflow**. An enrollment is created and the workflow runs in the background. The new enrollment appears in “Active Enrollments” and its status is polled every 2 seconds.

2. **Active enrollments**
   - Each card shows: cadence name, contact email, **status** (RUNNING / COMPLETED / FAILED), **progress** (step X of Y), and **version**.
   - A progress bar and “View Current State” (expandable) show workflow progress and current state.

3. **Update a running cadence**
   - In **New Steps (JSON)** enter a new steps array (same format as when creating a cadence).
   - Click **Apply Update** on the enrollment card you want to update. Only enrollments with status RUNNING can be updated; the workflow continues with the new steps.

4. **Resume Polling**
   - If status stops updating, click **Resume Polling** on that enrollment to start polling again.

---

### Summary

| Tab         | You do this |
|------------|-------------|
| **Cadences**   | Create cadences (name + JSON steps), update steps, view existing cadences. |
| **Enrollments**| Pick a cadence + email and “Start Workflow”; watch status/progress; optionally “Update running cadence” with new JSON steps or “Resume Polling”. |

The worker (and Temporal) execute the steps: send emails and wait according to the cadence. The UI only creates cadences and enrollments and shows state from the API.

---

## Quick reference

- **Daily workflow (full stack):** Terminal 1: `temporal server start-dev`. Terminal 2: `npm run dev`. Open http://localhost:3000 and http://localhost:3001.
- **API + web only:** `npm run dev:no-worker` (no Temporal needed).
- **Adding a dependency:** From repo root, `npm install <pkg> -w api` (or `-w web`, `-w worker`, `-w @emailcadence/shared`) so the package is added to that app. Or `cd apps/api` and `npm install <pkg>`.
- **Lint/format:** Prettier is configured (`.prettierrc`); Husky runs pre-commit checks. Run `npm run format` before committing if needed.
