# 002-cryptographic-evidence

## Title: Cryptographic Evidence for Data Integrity

## Status: Accepted

## Context

In the context of housing inspections and regulatory compliance, the integrity and immutability of collected evidence are paramount. Traditional methods of evidence storage (e.g., photos on a device, documents in a file system) are susceptible to tampering, accidental deletion, or disputes regarding their authenticity and origin. For the HMIS Platform, it is crucial to establish a verifiable chain of custody for all evidence.

## Decision

We will implement **cryptographic evidence hashing and chaining** for all collected data. This involves:

-   **SHA-256 Hashing:** Every piece of evidence (e.g., photo, document, audio) will be hashed using SHA-256 upon collection. This hash acts as a unique digital fingerprint of the evidence.
-   **Ed25519 Signatures:** Key events and ledger entries will be signed using Ed25519 digital signatures to ensure authenticity and non-repudiation.
-   **Merkle Trees/Hash Chains:** Evidence hashes and ledger events will be organized into a verifiable chain (or Merkle tree structure) where each new entry incorporates the hash of the previous one. This creates an immutable, tamper-evident record.

## Consequences

### Positive

-   **Data Integrity:** Guarantees that evidence, once recorded, cannot be altered without detection.
-   **Non-Repudiation:** Digital signatures provide strong proof of origin and prevent parties from falsely denying their actions.
-   **Verifiability:** Allows for independent verification of the entire evidence chain, enhancing trust and transparency.
-   **Compliance:** Meets stringent regulatory requirements for data integrity and audit trails.
-   **Reduced Disputes:** Provides undeniable proof of evidence state at a given time, minimizing disagreements.

### Negative

-   **Increased Complexity:** Adds overhead to the development and operational aspects due to the need for cryptographic libraries, key management, and specialized data structures.
-   **Performance Impact:** Hashing and signing operations can introduce minor latency, especially for large files or high volumes of data.
-   **Key Management:** Secure management of cryptographic keys (public and private) is critical and adds an operational burden.
-   **Storage Overhead:** Storing hashes and signatures alongside evidence might slightly increase storage requirements.

## Alternatives Considered

-   **Simple File Storage with Metadata:** Rejected due to lack of strong integrity guarantees and susceptibility to tampering.
-   **Centralized Database with Audit Logs:** While providing some level of auditability, it still relies on the trust of the central system and does not offer the same level of cryptographic immutability and independent verifiability.

## Conclusion

The benefits of cryptographic evidence, particularly in ensuring data integrity, non-repudiation, and verifiability, are essential for the HMIS Platform's mission. The added complexity and performance considerations are acceptable trade-offs for the enhanced security and trustworthiness provided.
