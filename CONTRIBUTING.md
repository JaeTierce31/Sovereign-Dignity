# Contributing to HMIS Platform

We welcome contributions to the HMIS Platform! To ensure a smooth and collaborative development process, please follow these guidelines.

## How to Contribute

1.  **Fork the repository:** Start by forking the `JaeTierce31/hmis-platform` repository to your GitHub account.
2.  **Clone your fork:** Clone your forked repository to your local machine.
    ```bash
    git clone https://github.com/your-username/hmis-platform.git
    cd hmis-platform
    ```
3.  **Create a new branch:** Create a new branch for your feature or bug fix. Use a descriptive name (e.g., `feature/add-offline-sync`, `bugfix/fix-login-issue`).
    ```bash
    git checkout -b feature/your-feature-name
    ```
4.  **Make your changes:** Implement your changes, ensuring they adhere to the project's coding standards and best practices.
5.  **Test your changes:** Write and run tests to ensure your changes work as expected and don't introduce regressions.
6.  **Commit your changes:** Write clear and concise commit messages. Follow the Conventional Commits specification (e.g., `feat(module): add new feature`, `fix(bug): resolve issue`).
7.  **Push to your fork:** Push your local branch to your forked repository on GitHub.
    ```bash
    git push origin feature/your-feature-name
    ```
8.  **Create a Pull Request (PR):** Open a pull request from your branch to the `develop` branch of the main `JaeTierce31/hmis-platform` repository. Provide a detailed description of your changes.

## Code Style and Standards

-   **Rust:** Follow Rust's official style guidelines (`rustfmt`).
-   **TypeScript/React Native:** Adhere to standard TypeScript and React Native best practices. Use Prettier and ESLint for formatting and linting.
-   **Terraform:** Follow HashiCorp's Terraform style conventions.
-   **Specifications:** Ensure all specifications (OpenAPI, JSON Schema, AsyncAPI) are valid and well-documented.

## Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for our commit messages. This helps us maintain a clear and consistent commit history, which is essential for generating changelogs and understanding project evolution.

Examples:

-   `feat(module): add new feature`
-   `fix(bug): resolve issue with login`
-   `docs(readme): update getting started section`
-   `refactor(service): improve performance of X`

## Issue Tracking

Please use the GitHub Issues tracker to report bugs, suggest features, or discuss potential improvements. Before opening a new issue, please check if a similar one already exists.

## Code of Conduct

We expect all contributors to adhere to our Code of Conduct. Please be respectful and considerate of others.

Thank you for contributing to the HMIS Platform!
