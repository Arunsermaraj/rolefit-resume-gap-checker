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
We are seeking a Senior Backend Engineer to architect and scale high-throughput distributed services.
Requirements:
- 3+ years of production experience in Python, Go, or Node.js
- Deep expertise in PostgreSQL, Redis, query optimization, and relational data modeling
- Hands-on experience deploying microservices with Docker, Kubernetes, and AWS
- Strong background in REST APIs, GraphQL, event-driven messaging (Kafka/RabbitMQ), and CI/CD pipelines
- Experience with observability, distributed tracing, automated testing, and incident response`,
  },
  {
    id: 'frontend-engineer',
    label: 'Frontend Engineer (React & Next.js)',
    category: 'Software Engineering',
    jdSample: `Frontend Engineer (React & Next.js)
Build responsive, accessible, high-performance web applications used by thousands of daily customers.
Requirements:
- Strong proficiency in TypeScript, React, Next.js (App Router), and modern CSS / Tailwind CSS
- Experience optimizing Core Web Vitals, bundle size, and client-side state management
- Solid understanding of REST/GraphQL integration, Web Accessibility (WCAG), and cross-browser compatibility
- Familiarity with Playwright or Cypress end-to-end testing, Git workflows, and design systems`,
  },
  {
    id: 'fullstack-engineer',
    label: 'Full Stack Software Engineer',
    category: 'Software Engineering',
    jdSample: `Full Stack Software Engineer
Own end-to-end product features from database schema design to interactive frontend interfaces.
Requirements:
- Proficiency in TypeScript, React, Next.js, and Node.js or Python
- Experience designing PostgreSQL or MongoDB schemas, caching layers, and authentication flows (OAuth2/JWT)
- Hands-on deployment experience with Docker, Vercel, or AWS (EC2, S3, RDS)
- Strong debugging, unit/integration testing, and agile collaboration skills`,
  },
  {
    id: 'mobile-engineer',
    label: 'Mobile App Developer (iOS / Android)',
    category: 'Software Engineering',
    jdSample: `Mobile App Developer (iOS & Android)
Develop and ship smooth, offline-capable mobile experiences across iOS and Android platforms.
Requirements:
- Production experience with React Native, Flutter, Swift, or Kotlin
- Strong understanding of mobile UI performance, local storage (SQLite), push notifications, and REST APIs
- Experience publishing apps to the Apple App Store and Google Play Console with CI/CD pipelines
- Knowledge of mobile security best practices, crash analytics, and automated UI testing`,
  },
  {
    id: 'systems-engineer',
    label: 'Systems & Embedded Software Engineer',
    category: 'Software Engineering',
    jdSample: `Systems & Embedded Software Engineer
Design low-latency system software, device drivers, and network-level services on Linux.
Requirements:
- Strong programming skills in C, C++, or Rust with multithreading and memory management expertise
- Deep knowledge of Linux kernel internals, POSIX sockets, TCP/IP networking, and IPC
- Experience with GDB, Valgrind, CMake, Git, and automated hardware/software regression testing
- Familiarity with embedded protocols (UART, SPI, I2C) and performance profiling`,
  },
  {
    id: 'qa-automation-engineer',
    label: 'QA & Test Automation Engineer',
    category: 'Software Engineering',
    jdSample: `QA & Test Automation Engineer
Build reliable automated test frameworks and quality gates across web and API platforms.
Requirements:
- Hands-on experience with Playwright, Cypress, Selenium, or PyTest
- Strong scripting skills in TypeScript, JavaScript, or Python
- Experience testing REST APIs, validating SQL data integrity, and integrating tests into GitHub Actions CI/CD
- Proven track record in regression testing, bug triage, and performance/load testing (k6/JMeter)`,
  },
  {
    id: 'cyber-security-analyst',
    label: 'Cyber Security Analyst (SOC & Incident Response)',
    category: 'Cyber Security & Networks',
    jdSample: `Cyber Security Analyst — SOC & Incident Response
Monitor, detect, investigate, and respond to security threats across enterprise cloud and network environments.
Requirements:
- Hands-on experience with SIEM platforms (Splunk, Microsoft Sentinel, ELK), IDS/IPS, and EDR tooling
- Strong knowledge of MITRE ATT&CK, incident response playbooks, log correlation, and phishing/malware triage
- Solid grasp of TCP/IP networking, DNS, HTTP/TLS, firewalls, and Windows/Linux endpoint forensics
- Scripting skills in Python or PowerShell for alert enrichment and security automation`,
  },
  {
    id: 'vapt-appsec-engineer',
    label: 'Application Security & VAPT Engineer',
    category: 'Cyber Security & Networks',
    jdSample: `Application Security & VAPT Engineer
Perform vulnerability assessments, penetration testing, and secure code reviews across web apps and APIs.
Requirements:
- Deep expertise in OWASP Top 10, API security, Burp Suite, Nmap, Metasploit, and Wireshark
- Experience conducting SAST/DAST scans, threat modeling, and CVSS risk prioritization
- Strong understanding of authentication protocols (OAuth2, OIDC, JWT), cryptography, and Linux/Windows hardening
- Ability to partner with engineering teams to remediate vulnerabilities and write clear technical reports`,
  },
  {
    id: 'cloud-security-architect',
    label: 'Cloud Security Engineer',
    category: 'Cyber Security & Networks',
    jdSample: `Cloud Security Engineer
Secure multi-account AWS/Azure infrastructure through least-privilege IAM, network segmentation, and policy-as-code.
Requirements:
- Strong experience with AWS Security (IAM, KMS, GuardDuty, Security Hub, WAF, VPC)
- Proficiency in Infrastructure as Code (Terraform, CloudFormation) and container/Kubernetes security
- Experience implementing Zero Trust architecture, secrets management, and compliance auditing (ISO 27001, SOC 2)
- Scripting proficiency in Python or Bash for automated compliance checks`,
  },
  {
    id: 'network-engineer',
    label: 'Network & Infrastructure Engineer',
    category: 'Cyber Security & Networks',
    jdSample: `Network & Infrastructure Engineer
Architect, configure, and troubleshoot enterprise LAN/WAN, data center, and hybrid-cloud networks.
Requirements:
- Strong knowledge of routing and switching protocols (BGP, OSPF, VLANs, STP, Dual Stack IPv4/IPv6)
- Hands-on experience configuring Cisco routers/switches, next-gen firewalls, VPNs, and load balancers
- Proficiency in packet analysis (Wireshark, tcpdump), latency/packet-loss diagnostics, and FMECA reliability analysis
- Experience with network monitoring (SNMP, NetFlow) and Python network automation`,
  },
  {
    id: 'data-scientist',
    label: 'Data Scientist',
    category: 'Data, ML & AI',
    jdSample: `Data Scientist
Turn large behavioral and operational datasets into predictive models, experiments, and actionable product insights.
Requirements:
- Strong proficiency in Python (pandas, NumPy, scikit-learn, SciPy) and SQL
- Hands-on experience in statistical modeling, hypothesis testing, A/B experimentation, and feature engineering
- Experience building classification, clustering, anomaly detection, or forecasting models
- Ability to communicate findings clearly using data visualization and reproducible notebooks`,
  },
  {
    id: 'data-engineer',
    label: 'Data Engineer',
    category: 'Data, ML & AI',
    jdSample: `Data Engineer
Design and maintain scalable ETL/ELT pipelines, data warehouses, and streaming ingestion architectures.
Requirements:
- Strong expertise in SQL, Python, Apache Spark, and workflow orchestration (Apache Airflow / dbt)
- Hands-on experience with cloud data warehouses (Snowflake, BigQuery, Redshift) and data lakes
- Knowledge of dimensional data modeling, schema evolution, data quality validation, and Kafka streaming
- Experience deploying containerized pipelines on AWS or GCP with CI/CD`,
  },
  {
    id: 'ml-engineer',
    label: 'Machine Learning Engineer',
    category: 'Data, ML & AI',
    jdSample: `Machine Learning Engineer
Train, optimize, deploy, and monitor machine learning models in low-latency production environments.
Requirements:
- Strong proficiency in Python, PyTorch or TensorFlow, scikit-learn, and hyperparameter optimization
- Experience packaging and serving models with FastAPI, Docker, Kubernetes, and ONNX/Triton
- Hands-on knowledge of MLOps, experiment tracking (MLflow), model drift monitoring, and feature stores
- Solid software engineering fundamentals in Git, Linux, and distributed training`,
  },
  {
    id: 'ai-llm-engineer',
    label: 'AI & LLM Applications Engineer',
    category: 'Data, ML & AI',
    jdSample: `AI & LLM Applications Engineer
Build production retrieval-augmented generation (RAG) systems, agentic workflows, and evaluation pipelines.
Requirements:
- Strong hands-on experience in Python and TypeScript for LLM orchestration and API integration
- Expertise in Retrieval-Augmented Generation (RAG), embeddings, semantic search, and vector databases (pgvector, Pinecone, Qdrant)
- Experience designing automated evaluation benchmarks, prompt engineering, guardrails, and latency optimization
- Familiarity with Docker, Next.js, and streaming server responses`,
  },
  {
    id: 'data-analyst',
    label: 'Business Intelligence & Data Analyst',
    category: 'Data, ML & AI',
    jdSample: `Business Intelligence & Data Analyst
Analyze business KPIs, build executive dashboards, and uncover revenue and retention opportunities.
Requirements:
- Advanced SQL querying (CTEs, window functions, joins) and Microsoft Excel / Google Sheets modeling
- Hands-on experience building interactive dashboards in Power BI, Tableau, or Looker
- Strong statistical reasoning, cohort analysis, funnel metrics, and stakeholder storytelling
- Familiarity with Python or R for automated data cleaning and reporting`,
  },
  {
    id: 'devops-sre',
    label: 'DevOps & Site Reliability Engineer (SRE)',
    category: 'Cloud & DevOps',
    jdSample: `DevOps & Site Reliability Engineer (SRE)
Automate cloud infrastructure, improve deployment velocity, and guarantee high availability across production clusters.
Requirements:
- Strong hands-on experience with Kubernetes, Docker, Terraform, and AWS or GCP
- Expertise building CI/CD pipelines (GitHub Actions, GitLab CI, Jenkins) and GitOps workflows
- Deep knowledge of observability stacks (Prometheus, Grafana, OpenTelemetry, ELK) and SLO/SLA management
- Proficiency in Linux administration, Bash, and Python scripting`,
  },
  {
    id: 'cloud-architect',
    label: 'Cloud Solutions Architect',
    category: 'Cloud & DevOps',
    jdSample: `Cloud Solutions Architect
Design resilient, secure, and cost-optimized cloud architectures for enterprise workloads.
Requirements:
- Deep expertise across AWS core services (VPC, EC2, ECS/EKS, Lambda, RDS, S3, IAM, CloudFront)
- Experience with Infrastructure as Code (Terraform), serverless architectures, and multi-region disaster recovery
- Strong background in cloud cost optimization (FinOps), microservices migration, and security governance
- Excellent technical documentation, architecture diagramming, and client advisory skills`,
  },
  {
    id: 'database-admin',
    label: 'Database Administrator (DBA)',
    category: 'Cloud & DevOps',
    jdSample: `Database Administrator (DBA)
Manage, tune, and safeguard high-volume relational and NoSQL databases in production.
Requirements:
- Deep operational experience with PostgreSQL, MySQL, or SQL Server
- Expertise in query execution plans, indexing strategies, partitioning, replication, and failover clustering
- Proven experience with automated backups, point-in-time recovery, database migrations, and security auditing
- Familiarity with cloud managed databases (AWS RDS/Aurora) and Python/Bash automation`,
  },
  {
    id: 'product-manager',
    label: 'Product Manager (Technical)',
    category: 'Product & Design',
    jdSample: `Technical Product Manager
Define product strategy, prioritize high-impact roadmaps, and partner with engineering and design to ship customer value.
Requirements:
- Proven track record owning product discovery, PRDs, user stories, and agile sprint backlogs
- Strong analytical fluency in SQL, product analytics (Amplitude/Mixpanel), and A/B testing
- Ability to translate customer pain points into clear technical requirements and measurable KPIs
- Experience working closely with software engineers, UX designers, and executive stakeholders`,
  },
  {
    id: 'ui-ux-designer',
    label: 'UI/UX & Product Designer',
    category: 'Product & Design',
    jdSample: `UI/UX & Product Designer
Craft intuitive user flows, interactive prototypes, and cohesive design systems across web and mobile products.
Requirements:
- Expert proficiency in Figma, component libraries, design tokens, and interactive prototyping
- Strong foundation in typography, visual hierarchy, responsive grid systems, and WCAG accessibility
- Experience conducting user interviews, usability testing, and translating research into wireframes
- Familiarity with HTML, CSS, and frontend handoff workflows`,
  },
  {
    id: 'technical-program-manager',
    label: 'Technical Program / Project Manager',
    category: 'Product & Design',
    jdSample: `Technical Program / Project Manager
Lead complex cross-functional engineering programs from planning through on-time production delivery.
Requirements:
- Experience managing Agile/Scrum delivery, sprint planning, dependency tracking, and risk mitigation
- Proficiency in Jira, Confluence, roadmap forecasting, and executive status reporting
- Strong technical fluency in cloud software development lifecycles, APIs, and release management
- Exceptional stakeholder communication and structured problem-solving skills`,
  },
  {
    id: 'business-analyst',
    label: 'Business Analyst',
    category: 'Business, Finance & Ops',
    jdSample: `Business Analyst
Bridge business stakeholders and technical teams through process analysis, requirements specification, and KPI tracking.
Requirements:
- Strong experience gathering business requirements, writing functional specifications, and mapping workflows
- Proficiency in SQL, Excel (pivot tables, financial/variance models), and BI dashboards
- Experience conducting gap analysis, UAT coordination, and ROI/cost-benefit evaluations
- Clear written and verbal communication across operations, finance, and engineering teams`,
  },
  {
    id: 'financial-analyst',
    label: 'Financial & Quantitative Analyst',
    category: 'Business, Finance & Ops',
    jdSample: `Financial & Quantitative Analyst
Build financial models, evaluate investment and pricing scenarios, and deliver variance and margin insights.
Requirements:
- Strong expertise in financial modeling, DCF valuation, budgeting, forecasting, and P&L variance analysis
- Advanced proficiency in Microsoft Excel, SQL, and Python (pandas/NumPy) for quantitative analysis
- Experience analyzing equity/market data, risk metrics, and unit economics
- Ability to present concise financial recommendations to senior leadership`,
  },
  {
    id: 'digital-marketing-specialist',
    label: 'Digital Marketing & Growth Specialist',
    category: 'Business, Finance & Ops',
    jdSample: `Digital Marketing & Growth Specialist
Drive customer acquisition, search visibility, and conversion rate optimization across digital channels.
Requirements:
- Hands-on experience managing SEO, Google Ads (SEM), paid social campaigns, and email lifecycle funnels
- Proficiency in Google Analytics 4, Google Search Console, A/B landing page testing, and attribution tracking
- Strong copywriting, content strategy, and CAC/LTV funnel optimization skills
- Experience using Excel/Sheets or SQL to report campaign ROI`,
  },
  {
    id: 'operations-supply-chain-analyst',
    label: 'Supply Chain & Operations Analyst',
    category: 'Business, Finance & Ops',
    jdSample: `Supply Chain & Operations Analyst
Optimize inventory levels, vendor performance, and fulfillment workflows using data-driven forecasting.
Requirements:
- Experience in demand forecasting, inventory optimization, procurement analytics, and ERP systems
- Strong proficiency in SQL, Excel, and Python or Power BI for operational dashboards
- Knowledge of Lean Six Sigma, SLA tracking, logistics routing, and invoice/vendor reconciliation
- Strong cross-functional coordination with procurement, warehouse, and finance teams`,
  },
  {
    id: 'technical-support-engineer',
    label: 'Technical Support & Solutions Engineer',
    category: 'Business, Finance & Ops',
    jdSample: `Technical Support & Solutions Engineer
Diagnose complex customer technical issues, debug API integrations, and guide enterprise onboarding.
Requirements:
- Strong troubleshooting skills across Linux/Windows environments, REST APIs, networking (DNS/HTTP/SSL), and SQL
- Experience reading application logs, reproducing bugs, and writing clear knowledge-base documentation
- Proficiency in Python or Bash scripting to automate diagnostics and customer data migrations
- Empathetic, clear communication under SLA response targets`,
  },
];