export interface ExtendedRolePreset {
  id: string;
  label: string;
  category: string;
  jdSample: string;
}

export const ALL_ROLE_PRESETS: ExtendedRolePreset[] = [
  {
    id: 'backend-engineer',
    label: 'Senior Backend Engineer',
    category: 'Software Engineering',
    jdSample: `Senior Backend Engineer
Role Overview:
We are seeking a Senior Backend Engineer to architect, build, and scale high-throughput distributed backend services and APIs.
Key Responsibilities:
- Design and maintain fault-tolerant microservices and low-latency REST and GraphQL APIs
- Optimize relational database schemas, indexing strategies, and high-volume SQL queries
- Automate build, test, and container deployment pipelines in cloud production environments
Required Qualifications:
- 3+ years of production experience in Python, Go, or Node.js
- Deep expertise in PostgreSQL, Redis, query optimization, and relational data modeling
- Hands-on experience deploying microservices with Docker, Kubernetes, and AWS
- Strong background in event-driven messaging (Kafka, RabbitMQ), CI/CD pipelines, distributed tracing, and automated testing`,
  },
  {
    id: 'frontend-engineer',
    label: 'Frontend Engineer (React & Next.js)',
    category: 'Software Engineering',
    jdSample: `Frontend Engineer (React & Next.js)
Role Overview:
Build responsive, accessible, high-performance web applications used by thousands of daily customers.
Key Responsibilities:
- Architect reusable UI component libraries and responsive layouts across desktop and mobile viewports
- Optimize Core Web Vitals, bundle splitting, client caching, and rendering performance
- Collaborate closely with product designers and backend engineers on API contracts
Required Qualifications:
- Strong proficiency in TypeScript, React, Next.js (App Router), HTML5, and Tailwind CSS
- Experience with client-side state management, REST/GraphQL integration, and Web Accessibility (WCAG)
- Familiarity with Playwright or Cypress end-to-end testing, Git workflows, and design systems`,
  },
  {
    id: 'fullstack-engineer',
    label: 'Full Stack Software Engineer',
    category: 'Software Engineering',
    jdSample: `Full Stack Software Engineer
Role Overview:
Own end-to-end product features from database schema design and server APIs to interactive frontend interfaces.
Key Responsibilities:
- Build full-stack web features, authentication flows, and real-time dashboards
- Design clean data models, background workers, and secure API endpoints
- Own testing, deployment, observability, and iterative product improvements
Required Qualifications:
- Proficiency in TypeScript, React, Next.js, and Node.js or Python
- Experience designing PostgreSQL or MongoDB schemas, Redis caching, and OAuth2/JWT authentication
- Hands-on deployment experience with Docker, Vercel, or AWS (EC2, S3, RDS) and CI/CD`,
  },
  {
    id: 'mobile-engineer',
    label: 'Mobile App Developer (iOS / Android)',
    category: 'Software Engineering',
    jdSample: `Mobile App Developer (iOS & Android)
Role Overview:
Develop and ship smooth, offline-capable mobile applications across iOS and Android devices.
Key Responsibilities:
- Build responsive mobile screens, smooth gesture animations, and local offline data sync
- Integrate push notifications, secure biometric authentication, and REST/GraphQL backends
- Manage release pipelines, crash monitoring, and store submissions
Required Qualifications:
- Production experience with React Native, Flutter, Swift, or Kotlin
- Strong understanding of mobile UI performance, SQLite local storage, and REST APIs
- Experience publishing apps to the Apple App Store and Google Play Console with CI/CD`,
  },
  {
    id: 'systems-engineer',
    label: 'Systems & Embedded Software Engineer',
    category: 'Software Engineering',
    jdSample: `Systems & Embedded Software Engineer
Role Overview:
Design low-latency system software, device drivers, and network-level services on Linux.
Key Responsibilities:
- Implement deterministic multithreaded services, memory-safe buffers, and IPC mechanisms
- Profile CPU, memory, and I/O bottlenecks across embedded and server hardware
- Build automated hardware-in-the-loop and regression test suites
Required Qualifications:
- Strong programming skills in C, C++, or Rust with multithreading and memory management expertise
- Deep knowledge of Linux kernel internals, POSIX sockets, TCP/IP networking, and shell scripting
- Experience with GDB, Valgrind, CMake, Git, and embedded protocols (UART, SPI, I2C)`,
  },
  {
    id: 'qa-automation-engineer',
    label: 'QA & Test Automation Engineer',
    category: 'Software Engineering',
    jdSample: `QA & Test Automation Engineer
Role Overview:
Build reliable automated test frameworks and quality gates across web, mobile, and API platforms.
Key Responsibilities:
- Design end-to-end browser, API contract, and performance regression suites
- Integrate automated quality gates into CI/CD pull-request workflows
- Reproduce defects, verify SQL data integrity, and track release readiness metrics
Required Qualifications:
- Hands-on experience with Playwright, Cypress, Selenium, or PyTest
- Strong scripting skills in TypeScript, JavaScript, or Python
- Experience testing REST APIs, validating SQL databases, and running load tests (k6, JMeter) in GitHub Actions`,
  },
  {
    id: 'cyber-security-analyst',
    label: 'Cyber Security Analyst (SOC & Incident Response)',
    category: 'Cyber Security & Networks',
    jdSample: `Cyber Security Analyst — SOC & Incident Response
Role Overview:
Monitor, detect, investigate, and respond to security threats across enterprise cloud and network environments.
Key Responsibilities:
- Triage SIEM alerts, investigate anomalous authentication and network traffic, and execute incident response playbooks
- Perform malware/phishing analysis, endpoint forensics, and threat hunting mapped to MITRE ATT&CK
- Build automated alert enrichment scripts and tune detection rules to reduce false positives
Required Qualifications:
- Hands-on experience with SIEM platforms (Splunk, Microsoft Sentinel, ELK), IDS/IPS, and EDR tooling
- Solid grasp of TCP/IP networking, DNS, HTTP/TLS, firewalls, and Windows/Linux forensics
- Scripting skills in Python or PowerShell for security automation`,
  },
  {
    id: 'vapt-appsec-engineer',
    label: 'Application Security & VAPT Engineer',
    category: 'Cyber Security & Networks',
    jdSample: `Application Security & VAPT Engineer
Role Overview:
Perform vulnerability assessments, penetration testing, and secure code reviews across web apps, APIs, and cloud services.
Key Responsibilities:
- Execute manual and automated penetration tests against web applications, REST/GraphQL APIs, and mobile backends
- Conduct threat modeling, SAST/DAST pipeline integration, and CVSS risk prioritization
- Deliver actionable remediation guidance and verify security patches with engineering teams
Required Qualifications:
- Deep expertise in OWASP Top 10, API security, Burp Suite, Nmap, Metasploit, and Wireshark
- Strong understanding of OAuth2, OIDC, JWT, cryptography, and Linux/Windows hardening
- Proficiency in Python or Bash for exploit verification and automated scanning`,
  },
  {
    id: 'cloud-security-architect',
    label: 'Cloud Security Engineer',
    category: 'Cyber Security & Networks',
    jdSample: `Cloud Security Engineer
Role Overview:
Secure multi-account AWS/Azure infrastructure through least-privilege IAM, network segmentation, and policy-as-code.
Key Responsibilities:
- Architect VPC network isolation, WAF rules, KMS encryption, and automated threat detection
- Embed security guardrails into Terraform Infrastructure-as-Code and Kubernetes deployments
- Support compliance audits (ISO 27001, SOC 2) and secrets rotation workflows
Required Qualifications:
- Strong experience with AWS Security (IAM, KMS, GuardDuty, Security Hub, WAF, VPC)
- Proficiency in Terraform, CloudFormation, and container/Kubernetes security
- Experience implementing Zero Trust controls and Python/Bash compliance automation`,
  },
  {
    id: 'network-engineer',
    label: 'Network & Infrastructure Engineer',
    category: 'Cyber Security & Networks',
    jdSample: `Network & Infrastructure Engineer
Role Overview:
Architect, configure, and troubleshoot enterprise LAN/WAN, data center, and hybrid-cloud networks.
Key Responsibilities:
- Configure dynamic routing, VLAN segmentation, site-to-site VPNs, and dual-stack IPv4/IPv6 topologies
- Diagnose packet loss, latency spikes, and routing loops using packet capture and flow telemetry
- Maintain high-availability failover, SLA performance metrics, and FMECA reliability documentation
Required Qualifications:
- Strong knowledge of BGP, OSPF, VLANs, STP, TCP/IP, and Dual Stack IPv4/IPv6
- Hands-on experience with Cisco routers/switches, next-gen firewalls, Wireshark, and tcpdump
- Experience with SNMP/NetFlow monitoring and Python network automation`,
  },
  {
    id: 'data-scientist',
    label: 'Data Scientist',
    category: 'Data, ML & AI',
    jdSample: `Data Scientist
Role Overview:
Turn large behavioral and operational datasets into predictive models, experiments, and actionable product insights.
Key Responsibilities:
- Formulate statistical hypotheses, design A/B experiments, and analyze user conversion and retention funnels
- Build and validate classification, clustering, anomaly detection, and forecasting models
- Present data-backed recommendations and interactive visual reports to product and engineering leaders
Required Qualifications:
- Strong proficiency in Python (pandas, NumPy, scikit-learn, SciPy) and SQL
- Hands-on experience in statistical modeling, feature engineering, and experimental design
- Familiarity with Jupyter notebooks, Git, and data visualization libraries`,
  },
  {
    id: 'data-engineer',
    label: 'Data Engineer',
    category: 'Data, ML & AI',
    jdSample: `Data Engineer
Role Overview:
Design and maintain scalable ETL/ELT pipelines, cloud data warehouses, and real-time streaming ingestion architectures.
Key Responsibilities:
- Build fault-tolerant batch and streaming data pipelines with automated schema and data-quality checks
- Model dimensional star/snowflake tables for fast analytical querying across BI and ML consumers
- Optimize Spark jobs, warehouse partitioning, and cloud compute costs
Required Qualifications:
- Strong expertise in SQL, Python, Apache Spark, and workflow orchestration (Apache Airflow, dbt)
- Hands-on experience with Snowflake, BigQuery, or Redshift and Kafka streaming
- Experience deploying containerized data pipelines on AWS or GCP with CI/CD`,
  },
  {
    id: 'ml-engineer',
    label: 'Machine Learning Engineer',
    category: 'Data, ML & AI',
    jdSample: `Machine Learning Engineer
Role Overview:
Train, optimize, deploy, and monitor machine learning models in low-latency production environments.
Key Responsibilities:
- Develop end-to-end model training, hyperparameter optimization, and cross-validation pipelines
- Package and serve models behind high-throughput FastAPI/gRPC endpoints with containerized autoscaling
- Monitor model drift, latency SLAs, and automated retraining triggers
Required Qualifications:
- Strong proficiency in Python, PyTorch or TensorFlow, scikit-learn, and hyperparameter tuning
- Experience deploying models with FastAPI, Docker, Kubernetes, and ONNX
- Hands-on knowledge of MLOps, MLflow experiment tracking, Git, and Linux`,
  },
  {
    id: 'ai-llm-engineer',
    label: 'AI & LLM Applications Engineer',
    category: 'Data, ML & AI',
    jdSample: `AI & LLM Applications Engineer
Role Overview:
Build production retrieval-augmented generation (RAG) systems, agentic workflows, and automated evaluation pipelines.
Key Responsibilities:
- Architect hybrid semantic + keyword retrieval pipelines, document chunking, and vector indexing
- Build structured tool-calling workflows, latency-optimized streaming responses, and output guardrails
- Create automated evaluation harnesses to measure accuracy, hallucination rate, and cost per query
Required Qualifications:
- Strong hands-on experience in Python and TypeScript for LLM orchestration and API integration
- Expertise in RAG, embeddings, and vector databases (pgvector, Pinecone, Qdrant)
- Familiarity with Docker, Next.js, and automated benchmark evaluation`,
  },
  {
    id: 'data-analyst',
    label: 'Business Intelligence & Data Analyst',
    category: 'Data, ML & AI',
    jdSample: `Business Intelligence & Data Analyst
Role Overview:
Analyze business KPIs, build executive dashboards, and uncover revenue, retention, and operational opportunities.
Key Responsibilities:
- Write complex SQL queries to model cohorts, churn drivers, and unit economics
- Design self-serve executive dashboards with clear metric definitions and automated refreshes
- Partner with finance, marketing, and product teams on weekly KPI reviews
Required Qualifications:
- Advanced SQL querying (CTEs, window functions, joins) and Microsoft Excel / Google Sheets modeling
- Hands-on experience building interactive dashboards in Power BI, Tableau, or Looker
- Familiarity with Python or R for automated data cleaning and statistical analysis`,
  },
  {
    id: 'devops-sre',
    label: 'DevOps & Site Reliability Engineer (SRE)',
    category: 'Cloud & DevOps',
    jdSample: `DevOps & Site Reliability Engineer (SRE)
Role Overview:
Automate cloud infrastructure, accelerate CI/CD release velocity, and guarantee high availability across production clusters.
Key Responsibilities:
- Manage multi-environment Kubernetes clusters, Terraform modules, and zero-downtime deployment pipelines
- Build comprehensive observability dashboards, distributed tracing, and SLO/SLA alerting
- Lead incident blameless postmortems, capacity planning, and disaster recovery drills
Required Qualifications:
- Strong hands-on experience with Kubernetes, Docker, Terraform, and AWS or GCP
- Expertise in GitHub Actions, GitLab CI, or Jenkins and GitOps workflows
- Deep knowledge of Prometheus, Grafana, OpenTelemetry, Linux administration, Bash, and Python`,
  },
  {
    id: 'cloud-architect',
    label: 'Cloud Solutions Architect',
    category: 'Cloud & DevOps',
    jdSample: `Cloud Solutions Architect
Role Overview:
Design resilient, secure, and cost-optimized cloud architectures for enterprise workloads.
Key Responsibilities:
- Produce reference architectures, migration roadmaps, and high-availability multi-region designs
- Establish cloud governance, least-privilege IAM, network topology, and FinOps cost controls
- Guide engineering teams through serverless and container modernization
Required Qualifications:
- Deep expertise across AWS core services (VPC, EC2, ECS/EKS, Lambda, RDS, S3, IAM, CloudFront)
- Experience with Terraform Infrastructure-as-Code, microservices migration, and disaster recovery
- Strong technical documentation, architecture diagramming, and stakeholder advisory skills`,
  },
  {
    id: 'database-admin',
    label: 'Database Administrator (DBA)',
    category: 'Cloud & DevOps',
    jdSample: `Database Administrator (DBA)
Role Overview:
Manage, tune, and safeguard high-volume relational and NoSQL databases in production.
Key Responsibilities:
- Analyze slow query execution plans, design composite indexes, and manage table partitioning
- Configure high-availability replication, automated backups, and point-in-time recovery
- Execute zero-downtime schema migrations and database access auditing
Required Qualifications:
- Deep operational experience with PostgreSQL, MySQL, or SQL Server
- Expertise in query tuning, connection pooling, replication, and failover clustering
- Familiarity with AWS RDS/Aurora and Python or Bash automation`,
  },
  {
    id: 'product-manager',
    label: 'Product Manager (Technical)',
    category: 'Product & Design',
    jdSample: `Technical Product Manager
Role Overview:
Define product strategy, prioritize high-impact roadmaps, and partner with engineering and design to ship customer value.
Key Responsibilities:
- Conduct customer discovery, write clear PRDs and user stories, and manage prioritized sprint backlogs
- Define product success metrics, run A/B experiments, and analyze adoption funnels
- Align engineering, design, and go-to-market stakeholders around quarterly milestones
Required Qualifications:
- Proven track record shipping web or SaaS products from discovery to launch
- Strong analytical fluency in SQL, product analytics (Amplitude, Mixpanel), and A/B testing
- Ability to translate customer pain points into clear technical specifications and KPIs`,
  },
  {
    id: 'ui-ux-designer',
    label: 'UI/UX & Product Designer',
    category: 'Product & Design',
    jdSample: `UI/UX & Product Designer
Role Overview:
Craft intuitive user flows, interactive prototypes, and cohesive design systems across web and mobile products.
Key Responsibilities:
- Design end-to-end wireframes, high-fidelity UI screens, and interactive prototypes
- Maintain scalable design tokens, typography scales, and accessible component libraries
- Conduct usability testing sessions and collaborate with frontend engineers on implementation polish
Required Qualifications:
- Expert proficiency in Figma, component libraries, design tokens, and interactive prototyping
- Strong foundation in typography, visual hierarchy, responsive grid systems, and WCAG accessibility
- Familiarity with HTML, CSS, Tailwind CSS, and frontend developer handoff`,
  },
  {
    id: 'technical-program-manager',
    label: 'Technical Program / Project Manager',
    category: 'Product & Design',
    jdSample: `Technical Program / Project Manager
Role Overview:
Lead complex cross-functional engineering programs from planning through on-time production delivery.
Key Responsibilities:
- Coordinate multi-team sprint planning, cross-team dependencies, and release milestones
- Identify delivery risks early, unblock engineering bottlenecks, and maintain executive status dashboards
- Standardize Agile/Scrum ceremonies, documentation, and post-release retrospectives
Required Qualifications:
- Experience managing Agile/Scrum software delivery, roadmap forecasting, and risk mitigation
- Proficiency in Jira, Confluence, and project tracking tools
- Strong technical fluency in cloud software development lifecycles, APIs, and QA release gates`,
  },
  {
    id: 'business-analyst',
    label: 'Business Analyst',
    category: 'Business, Finance & Ops',
    jdSample: `Business Analyst
Role Overview:
Bridge business stakeholders and technical teams through process analysis, requirements specification, and KPI tracking.
Key Responsibilities:
- Elicit business requirements, document functional specifications, and map as-is / to-be workflows
- Perform gap analysis, cost-benefit modeling, and user acceptance testing (UAT) coordination
- Build recurring operational and variance reports for leadership
Required Qualifications:
- Strong experience gathering requirements, writing functional specs, and process mapping
- Proficiency in SQL, Microsoft Excel (pivot tables, lookup/variance models), and BI dashboards
- Clear written and verbal communication across operations, finance, and engineering teams`,
  },
  {
    id: 'financial-analyst',
    label: 'Financial & Quantitative Analyst',
    category: 'Business, Finance & Ops',
    jdSample: `Financial & Quantitative Analyst
Role Overview:
Build financial models, evaluate investment and pricing scenarios, and deliver variance and margin insights.
Key Responsibilities:
- Construct three-statement financial models, DCF valuations, and quarterly budget forecasts
- Analyze equity/market trends, unit economics, gross margins, and sensitivity scenarios
- Automate recurring ledger reconciliations and portfolio risk reports
Required Qualifications:
- Strong expertise in financial modeling, valuation, budgeting, forecasting, and P&L variance analysis
- Advanced proficiency in Microsoft Excel, SQL, and Python (pandas, NumPy)
- Ability to present concise financial recommendations to senior leadership`,
  },
  {
    id: 'digital-marketing-specialist',
    label: 'Digital Marketing & Growth Specialist',
    category: 'Business, Finance & Ops',
    jdSample: `Digital Marketing & Growth Specialist
Role Overview:
Drive customer acquisition, organic search visibility, and conversion rate optimization across digital channels.
Key Responsibilities:
- Plan and optimize SEO content strategy, Google Ads (SEM), paid social campaigns, and email lifecycle flows
- Run landing page A/B tests to improve signup conversion rates and lower customer acquisition cost (CAC)
- Track multi-touch attribution, ROAS, and cohort LTV across acquisition channels
Required Qualifications:
- Hands-on experience managing SEO, Google Ads, paid social, and email automation
- Proficiency in Google Analytics 4, Google Search Console, and A/B testing tools
- Experience using Excel/Sheets or SQL to analyze funnel performance and campaign ROI`,
  },
  {
    id: 'operations-supply-chain-analyst',
    label: 'Supply Chain & Operations Analyst',
    category: 'Business, Finance & Ops',
    jdSample: `Supply Chain & Operations Analyst
Role Overview:
Optimize inventory levels, vendor performance, and multi-tier fulfillment workflows using data-driven forecasting.
Key Responsibilities:
- Analyze demand forecasts, safety stock thresholds, order lead times, and carrier SLA compliance
- Reconcile vendor invoices, detect billing anomalies, and evaluate supplier scorecards
- Build automated supply-chain visibility dashboards for procurement and logistics teams
Required Qualifications:
- Experience in demand forecasting, inventory optimization, procurement analytics, and ERP systems
- Strong proficiency in SQL, Microsoft Excel, and Python or Power BI
- Knowledge of Lean Six Sigma, SLA tracking, and vendor/invoice reconciliation`,
  },
  {
    id: 'technical-support-engineer',
    label: 'Technical Support & Solutions Engineer',
    category: 'Business, Finance & Ops',
    jdSample: `Technical Support & Solutions Engineer
Role Overview:
Diagnose complex customer technical issues, debug API integrations, and guide enterprise onboarding.
Key Responsibilities:
- Troubleshoot API errors, webhook failures, authentication issues, and network connectivity tickets within SLA
- Reproduce bugs with minimal test cases, inspect application logs, and escalate root causes to engineering
- Author clear troubleshooting guides and diagnostic scripts for customers
Required Qualifications:
- Strong troubleshooting skills across Linux/Windows environments, REST APIs, DNS/HTTP/SSL, and SQL
- Proficiency in Python or Bash scripting to automate log analysis and customer data checks
- Clear, empathetic technical communication under SLA response targets`,
  },
];