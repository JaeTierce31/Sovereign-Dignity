# Sovereign-Dignity — HMIS Platform Monorepo

> Part of the **Sovereign Ecosystem** — the Housing / HUD NSPIRE inspection domain on
> the shared `@sovereign/kernel` verification substrate. This repository is the
> continuation of the earlier `hmis-platform` repo (its scaffold became this repo's
> first real commit; all work since lands here). See
> [`docs/ECOSYSTEM.md`](docs/ECOSYSTEM.md) for this repo's place in the ecosystem and
> [`Sovereign-Dominion/docs/ECOSYSTEM.md`](https://github.com/JaeTierce31/Sovereign-Dominion/blob/main/docs/ECOSYSTEM.md)
> for the full six-repo map.

## Project Overview

The HMIS Platform is a comprehensive solution for managing Housing Management Information System data, focusing on inspection, evidence collection, reporting, and cryptographic verification. This monorepo encapsulates all components of the platform, including mobile applications, backend services, shared libraries, infrastructure definitions, and formal specifications.

### Vision

To provide a secure, transparent, and verifiable platform for housing inspections and data management, ensuring data integrity and compliance with regulatory standards.

### Mission

To empower housing inspectors with efficient tools for data collection, streamline reporting processes, and establish an immutable ledger of inspection events through advanced cryptographic techniques.

## Architecture

The platform adopts a microservices architecture with a mobile-first approach. Key components include:

- **Mobile Application (Inspector Mobile):** A React Native application for on-site data collection, offline capabilities, and cryptographic evidence hashing.
- **Backend Services:** Rust-based microservices (API Gateway, Ledger, Verifier, Report Generator) handling API requests, ledger management, cryptographic verification, and report generation.
- **Database:** Supabase (PostgreSQL, Authentication, Storage) for robust data persistence and real-time capabilities.
- **Infrastructure:** Kubernetes for container orchestration and Terraform for infrastructure as code.
- **Shared Packages:** Reusable TypeScript and Rust libraries for common functionalities like cryptography and data types.
- **Specifications:** Formal definitions of APIs, data schemas, and system behavior using OpenAPI, JSON Schema, AsyncAPI, TLA+, and Alloy.

## Getting Started

This section will be expanded as the project progresses. Currently, the monorepo is being bootstrapped with foundational files and specifications.

## Kernel Integration

This platform is the **Housing** domain in a merge with the sibling
`Sovereign-Dominion` structural-compliance platform: both submit `Intent`s
through the same shared verification kernel (`@sovereign/kernel`) —
`Intent → Gate → Verify → Execute → Observe → Seal` — differing only in the
handlers and invariants each domain registers. See
[`docs/adr/004-kernel-integration.md`](docs/adr/004-kernel-integration.md) for
why and how, [`docs/adr/005-trust-model-no-zk.md`](docs/adr/005-trust-model-no-zk.md)
for why this domain ships on signatures + Merkle and deliberately scopes
zero-knowledge out (it has no client PII to hide),
[`constitution/`](constitution/) for this platform's
machine-checkable invariants, and `Sovereign-Dominion`'s
[`docs/UNIFICATION.md`](https://github.com/JaeTierce31/Sovereign-Dominion/blob/main/docs/UNIFICATION.md)
for the full merge spec. `constitution/`'s invariants aren't just prose:
`packages/shared-types/src/charter-compiler.ts` compiles them into real,
tested predicates (`npm test --prefix packages/shared-types`).

## Development Model: Specification-First

We adhere to a specification-first development model, where formal specifications drive the implementation. This ensures clarity, consistency, and verifiability across all components.

## Versioning

- **HMIS Canonical Specification:** v1.0.0 (Frozen)
- **HMIS Platform Implementation:** v0.1.0-alpha (Golden Path)

## Technology Stack

| Component             | Technology                          |
|-----------------------|-------------------------------------|
| Mobile                | React Native + TypeScript           |
| Backend               | Rust                                |
| Database              | Supabase (PostgreSQL + Storage + Auth) |
| Infrastructure        | Kubernetes + Terraform              |
| CI/CD                 | GitHub Actions                      |
| Cryptography          | SHA-256, Ed25519, Merkle Trees      |
| Formal Verification   | TLA+, Alloy                         |
