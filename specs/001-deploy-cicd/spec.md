# Feature Specification: Free Deployment & CI/CD Setup

**Feature Branch**: `001-deploy-cicd`
**Created**: 2026-03-05
**Status**: Draft
**Input**: User description: "Suggest free deployment strategies and CI/CD"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Zero-Cost Public Deployment (Priority: P1)

A developer wants to make the sm_note app publicly accessible on the internet at no cost, using a free hosting platform that supports a Node.js server with persistent storage.

**Why this priority**: The app has no value to end users if it cannot be reached publicly. Hosting is the prerequisite for everything else.

**Independent Test**: Can be fully tested by visiting the live public URL of the app and successfully creating and retrieving a note via its hash URL — without any payment or credit card required.

**Acceptance Scenarios**:

1. **Given** the project code exists in a repository, **When** a developer follows the deployment guide, **Then** the app is reachable at a public URL within 30 minutes on a free-tier plan.
2. **Given** the app is deployed, **When** a user creates a note, **Then** the note is accessible via its hash URL from any device on the internet.
3. **Given** the free hosting platform's limits, **When** the app receives low-to-moderate traffic, **Then** the app remains available without incurring charges.

---

### User Story 2 - Automated CI/CD on Code Push (Priority: P2)

A developer wants every change pushed to the main branch to automatically be tested and deployed to the production environment, without manual intervention.

**Why this priority**: Automation reduces human error in deployments and allows the developer to ship changes confidently and quickly.

**Independent Test**: Can be fully tested by pushing a code change to the main branch and observing that the updated app is live at the public URL within a set time window — with no manual deploy step.

**Acceptance Scenarios**:

1. **Given** a code change is pushed to the main branch, **When** the CI/CD pipeline triggers, **Then** automated checks run (linting, type-checking) before deployment proceeds.
2. **Given** automated checks pass, **When** deployment completes, **Then** the live app reflects the new changes within 5 minutes of the push.
3. **Given** a check fails (e.g., type error), **When** the pipeline runs, **Then** deployment is blocked and the developer is notified of the failure reason.
4. **Given** a feature branch is pushed, **When** CI runs, **Then** checks execute but no production deployment occurs.

---

### User Story 3 - Deployment Health Visibility (Priority: P3)

A developer wants to know whether the deployed app is healthy and confirm that deployments succeeded, without logging into the hosting dashboard.

**Why this priority**: Visibility into deployment status reduces time spent debugging silent failures.

**Independent Test**: Can be tested by checking CI/CD pipeline run results after a push and seeing a clear pass/fail indicator linked to the deployment status.

**Acceptance Scenarios**:

1. **Given** a deployment completes successfully, **When** the developer checks the pipeline, **Then** a green status is shown with a link to the live URL.
2. **Given** a deployment fails, **When** the developer checks the pipeline, **Then** a red status is shown with a summary of the failure.

---

### Edge Cases

- What happens when the free-tier hosting platform suspends the app due to inactivity?
- How does the system behave if the CI/CD pipeline runs out of free build minutes?
- What happens if a deployment succeeds but the app crashes on startup?
- How are secrets and environment variables handled securely without a paid secrets manager?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The project MUST include a documented deployment guide covering at least one free hosting platform that supports the app's server and storage requirements.
- **FR-002**: The deployment guide MUST document all required environment variables and configuration steps needed to run the app on the chosen platform.
- **FR-003**: The project MUST include a CI/CD pipeline configuration that triggers automatically on every push to the main branch.
- **FR-004**: The CI/CD pipeline MUST run code quality checks (type-checking and linting) before deploying.
- **FR-005**: The CI/CD pipeline MUST block deployment if any code quality check fails.
- **FR-006**: The CI/CD pipeline MUST deploy the app automatically after all checks pass on the main branch.
- **FR-007**: The CI/CD pipeline MUST NOT deploy to production when checks fail or when the push is to a non-main branch.
- **FR-008**: The deployment setup MUST require zero recurring cost for low-to-moderate traffic (under 1,000 daily active users).
- **FR-009**: The project MUST document how to roll back to a previous deployment in case of a broken release.

### Key Entities

- **Deployment Environment**: The live, publicly accessible instance of the app running on a free hosting platform.
- **CI/CD Pipeline**: The automated workflow that runs on code changes, executes checks, and triggers deployments.
- **Deployment Guide**: Documentation describing how to set up and maintain the hosted app at no cost.
- **Environment Variable**: A named configuration value (e.g., port, mode) that the app reads at runtime, managed securely outside of source code.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new developer can deploy the app from scratch by following the guide in under 30 minutes on their first attempt.
- **SC-002**: After a code push to main, the updated app is live within 5 minutes with no manual steps required.
- **SC-003**: 100% of deployments with failing checks are blocked — no broken code reaches production.
- **SC-004**: Total monthly hosting and CI/CD cost is $0 for a project with under 1,000 daily active users.
- **SC-005**: A developer can identify a failed deployment and its cause within 2 minutes of checking the pipeline dashboard.

## Assumptions

- The app targets low-to-moderate traffic levels (hobbyist/personal use), making free-tier hosting sufficient.
- GitHub Actions is assumed as the CI/CD provider since the project is git-based and GitHub Actions offers a free tier for public repositories.
- The CI/CD pipeline covers type-checking and linting as the minimal quality gate; automated integration tests are out of scope for this feature.
- Secrets and environment variables are managed via the hosting platform's built-in configuration — no third-party secrets manager is required.
- The deployment is for a single production environment; staging environments are out of scope.
