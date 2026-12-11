export interface RolePreset {
  id: string;
  label: string;
  jdSample: string;
}

export const SAMPLE_RESUME = `ALEX MERCER
Backend & Platform Engineer | Seattle, WA

SUMMARY
Software engineer with 4 years of experience building backend services, REST APIs, and relational databases. Focused on reliability, clean code, and predictable deployments.

SKILLS
Languages & Frameworks: Python, TypeScript, Node.js, SQL, PostgreSQL, Docker
Tools & Practices: Git, Linux, CI/CD, Unit Testing, REST APIs

EXPERIENCE
Backend Engineer — Northstar Commerce (2023 – Present)
- Built and maintained Node.js and TypeScript microservices handling order processing and inventory updates.
- Designed PostgreSQL schemas and tuned slow queries, cutting average read latency by 28%.
- Automated build and test pipelines with CI/CD workflows and added unit testing for core billing modules.

Junior Software Engineer — Harbor Logistics (2022 – 2023)
- Developed Python data ingestion scripts and internal REST APIs for shipment tracking.
- Containerized worker services with Docker and collaborated on Linux server maintenance.`;

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: 'backend-platform',
    label: 'Backend / Platform Eng',
    jdSample: `Senior Backend Engineer — Cloud & Platform

We are looking for a Backend Engineer to architect scalable distributed services, automate infrastructure, and improve observability across production systems.

Responsibilities:
- Architect and deploy resilient microservices in Python or TypeScript / Node.js.
- Manage Kubernetes clusters and Terraform infrastructure-as-code across staging and production.
- Optimize PostgreSQL and Redis caching layers for high-throughput workloads.
- Benchmark service performance, enforce automated testing, and streamline CI/CD pipelines.

Requirements:
- Strong experience with Python, TypeScript, or Node.js and relational databases such as PostgreSQL.
- Hands-on experience with Kubernetes, Docker, Terraform, and CI/CD.
- Proven track record of incident response, system reliability, and cross-team collaboration.`,
  },
  {
    id: 'security-eng',
    label: 'Security / AppSec Eng',
    jdSample: `Application & Cloud Security Engineer

Join our security team to strengthen access control, automate threat detection, and guide engineering teams through secure design reviews.

Responsibilities:
- Perform threat modeling and code/architecture reviews for cloud and web services.
- Implement identity, least-privilege access control, and secrets management.
- Support incident response and log analysis to reduce mean-time-to-detect.

Requirements:
- Experience securing Linux and cloud environments (AWS or Kubernetes).
- Familiarity with vulnerability management, CI/CD security checks, and API security.`,
  },
  {
    id: 'data-eng',
    label: 'Data / Pipeline Eng',
    jdSample: `Data Platform Engineer

Build reliable batch and streaming data pipelines that power analytics and machine learning workflows.

Responsibilities:
- Design and maintain ETL/ELT pipelines in Python and SQL.
- Model analytical datasets in PostgreSQL or data warehouses and monitor data quality.
- Collaborate with product and engineering teams on schema evolution and performance tuning.`,
  },
];