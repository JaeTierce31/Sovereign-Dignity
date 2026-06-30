# HMIS Platform Monorepo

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
