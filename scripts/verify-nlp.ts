import assert from 'node:assert/strict';
import { analyzeGap, getTermVariants } from '../src/lib/nlpEngine';
import { splitJdSections, splitResumeSections } from '../src/lib/sectionDetector';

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

// Test 5: C++ / C# / .NET / C must survive normalization and count as hard skills
const cppResume = `EXPERIENCE
- Built C++ and C# services on .NET, with low-level C libraries.`;
const cppJd = `Systems Engineer
Requirements:
- C++ and C# and .NET.
- C programming.`;
const cppRes = analyzeGap(cppResume, cppJd);
const cppTerms = cppRes.results.map((r) => `${r.term}:${r.category}:${r.status}`);
console.log(`5. C-family skills: ${cppTerms.join(', ')}`);
assert(
  ['c++', 'c#', '.net', 'c'].every((term) =>
    cppRes.results.some(
      (r) => r.term === term && r.category === 'hard_skill' && r.status === 'strong_match'
    )
  ),
  `FAIL [Test 5]: C-family skills were dropped or misclassified: ${cppTerms.join(', ')}`
);

// Test 6: Summary-only keywords must NOT be reported as proven experience
const summaryOnlyResume = `SUMMARY
Kubernetes expert with Terraform and Redis experience.

TECHNICAL SKILLS
Python`;
const summaryJd = `Platform Engineer
Requirements:
- Kubernetes, Terraform, Redis, Python.`;
const summaryRes = analyzeGap(summaryOnlyResume, summaryJd);
console.log(
  `6. Summary-only evidence: ${summaryRes.results.map((r) => `${r.term}:${r.status}`).join(', ')}`
);
assert(
  // "terraform" is canonicalised to "infrastructure as code"
  ['kubernetes', 'infrastructure as code', 'redis'].every((term) =>
    summaryRes.results.some((r) => r.term === term && r.status === 'missing')
  ),
  'FAIL [Test 6]: A keyword mentioned only in a summary was scored as proven experience'
);

// Test 7: Title Case headers on their own lines must be detected (PDF extraction fix)
const titleCaseResume = `Alex Mercer
Summary
Backend engineer.

Technical Skills
Python, Kubernetes, Terraform, Redis

Experience
- Built REST APIs in Python.`;
const buckets = splitResumeSections(titleCaseResume);
console.log(
  `7. Title Case sections: skills=${JSON.stringify(buckets.skillsText)} experience=${JSON.stringify(buckets.experienceText)}`
);
assert(buckets.skillsText.includes('Kubernetes'), 'FAIL [Test 7]: Title Case skills header was not detected');
assert(buckets.experienceText.includes('REST APIs'), 'FAIL [Test 7]: Title Case experience header was not detected');
const titleCaseRes = analyzeGap(titleCaseResume, summaryJd);
assert(
  titleCaseRes.results.some((r) => r.term === 'kubernetes' && r.status === 'skills_only'),
  'FAIL [Test 7]: Skills-list terms were scored as proven experience'
);

// Test 8: JD intro before "About Us" must not receive the priority multiplier
const introJd = `Acme Corp builds Python products worldwide.
About Us
We like Python.
Requirements:
- Python and Redis.`;
const jdSections = splitJdSections(introJd);
console.log(`8. JD priority bucket: ${JSON.stringify(jdSections.priorityText)}`);
assert(
  !jdSections.priorityText.includes('Acme Corp'),
  'FAIL [Test 8]: Company intro was boosted as a priority requirement'
);

// Test 9: ALL-CAPS words inside prose must not create fake sections
const proseResume = `EXPERIENCE
- Delivered measurable PROJECTS outcomes and improved EDUCATION programs for 3 teams.`;
const proseBuckets = splitResumeSections(proseResume);
console.log(`9. Prose integrity: ${JSON.stringify(proseBuckets.experienceText)}`);
assert(
  proseBuckets.experienceText.includes('PROJECTS outcomes'),
  'FAIL [Test 9]: Inline ALL-CAPS header words split an ordinary bullet line'
);

// Test 10: Alias variants are available for the annotated preview
const awsVariants = getTermVariants('amazon web services');
const k8sVariants = getTermVariants('kubernetes');
const cppVariants = getTermVariants('c++');
console.log(
  `10. Alias variants: aws=${awsVariants.includes('aws')} k8s=${k8sVariants.includes('k8s')} cplusplus=${cppVariants.includes('cplusplus')}`
);
assert(
  awsVariants.includes('aws') &&
    k8sVariants.includes('k8s') &&
    cppVariants.includes('cplusplus'),
  'FAIL [Test 10]: Canonical terms are missing their real-world spellings'
);

// Test 11: priority + repetition weight must be exactly 1.73 (not 1.72)
const weightedRes = analyzeGap('EXPERIENCE\n- Python services.', introJd);
const pythonItem = weightedRes.results.find((r) => r.term === 'python');
console.log(`11. Repeated priority term weight: ${pythonItem?.weight}`);
assert(
  pythonItem?.weight === 1.73,
  `FAIL [Test 11]: Expected weight 1.73, got ${pythonItem?.weight}`
);

// Test 12: A sectionless keyword dump must not be reported as proven experience
const sectionlessRes = analyzeGap('Kubernetes Terraform Redis Python', summaryJd);
console.log(
  `12. Sectionless fallback: ${sectionlessRes.results.map((r) => `${r.term}:${r.status}`).join(', ')}`
);
assert(
  sectionlessRes.results.every((r) => r.status !== 'strong_match'),
  'FAIL [Test 12]: Unstructured prose/keywords were scored as proven experience'
);
// A bullet-style line without headers is still genuine experience evidence.
const sectionlessBulletRes = analyzeGap('• Built Python APIs with Redis.', summaryJd);
assert(
  sectionlessBulletRes.results.some((r) => r.term === 'python' && r.status === 'strong_match'),
  'FAIL [Test 12]: A real sectionless experience bullet was under-credited'
);

console.log('\nPASS: All 12 NLP calibration and regression checks succeeded.');