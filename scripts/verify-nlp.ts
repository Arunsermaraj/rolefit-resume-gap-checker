import assert from 'node:assert/strict';
import { analyzeGap } from '../src/lib/nlpEngine';

const sampleTechResume = `
ARUN SERMARAJ B
SUMMARY
Cybersecurity and full-stack software engineer experienced in Python, TypeScript, and Next.js.

TECHNICAL SKILLS
Python, TypeScript, Next.js, SQLite, NetworkX

PROJECTS
ReaperSeal FraudNet
• Architected a multi-tier supply-chain anomaly detection pipeline in Python and NetworkX.
• Built a TypeScript and Next.js dashboard for visualizing risk scores.
`;

console.log('--- Running RoleFit NLP Calibration & False-Positive Suite ---\n');

// Test 1: Negative Control (Unrelated clinical domain must score < 15%)
const unrelatedJd = `
Registered Clinical Nurse
Requirements:
- Patient triage, IV cannulation, telemetry monitoring, pharmacology, wound care, bedside assessment.
`;
const negativeRes = analyzeGap(sampleTechResume, unrelatedJd);
console.log(`1. Negative Control Score (Unrelated JD): ${negativeRes.overallScore}%`);
assert(
  negativeRes.overallScore < 15,
  `FAIL [Test 1]: False positive detected — unrelated JD scored ${negativeRes.overallScore}% (expected < 15%)`
);

// Test 2: Substring Trap ("Java" in JD must NOT match "JavaScript" or "TypeScript")
const substringJd = `
Senior Enterprise Backend Developer
Requirements:
- Java, Spring Boot, Hibernate, Oracle DB.
`;
const substringRes = analyzeGap(sampleTechResume, substringJd);
const javaItem = substringRes.results.find((r) => r.term.toLowerCase() === 'java');
console.log(`2. Substring Boundary Check ("Java" status): ${javaItem?.status ?? 'not extracted'}`);
assert(
  !javaItem || javaItem.status === 'missing',
  `FAIL [Test 2]: Substring collision — "Java" was falsely marked as "${javaItem?.status}"`
);

// Test 3: Evidence Weighting (Proven project bullets >= Skills-Only list)
const targetJd = `
Python Data & Graph Engineer
Requirements:
- Python, NetworkX, Docker, Kubernetes.
`;
const skillsOnlyResume = `
TECHNICAL SKILLS
Python, NetworkX, Docker, Kubernetes
`;
const provenResume = `
PROJECTS
• Engineered distributed graph pipelines using Python, NetworkX, Docker, and Kubernetes.
`;
const skillsOnlyScore = analyzeGap(skillsOnlyResume, targetJd).overallScore;
const provenScore = analyzeGap(provenResume, targetJd).overallScore;
console.log(`3. Evidence Weighting (Skills-Only: ${skillsOnlyScore}% vs. Proven: ${provenScore}%)`);
assert(
  provenScore >= skillsOnlyScore,
  `FAIL [Test 3]: Expected proven experience (${provenScore}%) >= skills-only (${skillsOnlyScore}%)`
);

// Test 4: Monotonicity (Adding missing required skills must raise the score)
const baseScore = analyzeGap(sampleTechResume, targetJd).overallScore;
const improvedResume = `${sampleTechResume}\n• Containerized microservices with Docker and Kubernetes.`;
const boostedScore = analyzeGap(improvedResume, targetJd).overallScore;
console.log(`4. Monotonicity Check (Base: ${baseScore}% -> With Docker & Kubernetes: ${boostedScore}%)`);
assert(
  boostedScore > baseScore,
  `FAIL [Test 4]: Expected score to increase after adding missing skills (${baseScore}% -> ${boostedScore}%)`
);

console.log('\nPASS: All 4 NLP calibration and false-positive checks succeeded.');