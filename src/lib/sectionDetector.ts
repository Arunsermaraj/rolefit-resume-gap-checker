export interface ResumeSections {
  skillsText: string;
  experienceText: string;
  otherText: string;
}

export interface JdSections {
  priorityText: string; // Requirements, Qualifications, Responsibilities
  standardText: string; // About Us, Benefits, Overview
}

const RESUME_SKILLS_HEADERS =
  /^(?:technical\s+skills|core\s+skills|skills|technologies|tech\s+stack|tools\s*(?:&|and)\s*technologies|competencies)\b[:\s-]*/i;

const RESUME_EXPERIENCE_HEADERS =
  /^(?:work\s+experience|professional\s+experience|experience|employment\s+history|projects|key\s+projects|personal\s+projects|academic\s+projects)\b[:\s-]*/i;

const RESUME_OTHER_HEADERS =
  /^(?:summary|professional\s+summary|objective|profile|education|certifications|licenses|awards|publications|volunteer|interests)\b[:\s-]*/i;

const JD_PRIORITY_HEADERS =
  /^(?:requirements|required\s+qualifications|qualifications|minimum\s+qualifications|what\s+you(?:'ll|\s+will)\s+(?:do|bring)|responsibilities|key\s+responsibilities|essential\s+duties|must\s+have|who\s+you\s+are)\b[:\s-]*/i;

const JD_LOW_PRIORITY_HEADERS =
  /^(?:about\s+us|about\s+the\s+company|benefits|perks|compensation|what\s+we\s+offer|equal\s+opportunity|eeo|why\s+join\s+us)\b[:\s-]*/i;

/**
 * Splits resume text into Skills, Experience/Projects, and Other buckets.
 * Also handles single-line PDF extractions where section headers appear inline.
 */
export function splitResumeSections(rawResume: string): ResumeSections {
  // Insert line breaks before common ALL-CAPS or Title-Case headers in case PDF extraction flattened lines
  const normalizedLines = rawResume
    .replace(
      /\b(TECHNICAL SKILLS|CORE SKILLS|SKILLS|WORK EXPERIENCE|PROFESSIONAL EXPERIENCE|EXPERIENCE|PROJECTS & EDUCATION|PROJECTS|EDUCATION|SUMMARY|CERTIFICATIONS)\b/g,
      '\n$1\n'
    )
    .split(/\r?\n/);

  let currentBucket: 'skills' | 'experience' | 'other' = 'other';
  const buckets = {
    skills: [] as string[],
    experience: [] as string[],
    other: [] as string[],
  };

  for (const rawLine of normalizedLines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.length <= 45) {
      if (RESUME_SKILLS_HEADERS.test(line)) {
        currentBucket = 'skills';
        const remainder = line.replace(RESUME_SKILLS_HEADERS, '').trim();
        if (remainder) buckets.skills.push(remainder);
        continue;
      }
      if (RESUME_EXPERIENCE_HEADERS.test(line)) {
        currentBucket = 'experience';
        const remainder = line.replace(RESUME_EXPERIENCE_HEADERS, '').trim();
        if (remainder) buckets.experience.push(remainder);
        continue;
      }
      if (RESUME_OTHER_HEADERS.test(line)) {
        currentBucket = 'other';
        const remainder = line.replace(RESUME_OTHER_HEADERS, '').trim();
        if (remainder) buckets.other.push(remainder);
        continue;
      }
    }

    buckets[currentBucket].push(line);
  }

  return {
    skillsText: buckets.skills.join('\n'),
    experienceText: buckets.experience.join('\n'),
    otherText: buckets.other.join('\n'),
  };
}

/**
 * Splits a job description into high-weight requirements/responsibilities vs. general text.
 */
export function splitJdSections(rawJd: string): JdSections {
  const lines = rawJd.split(/\r?\n/);
  let isPriority = true; // Default top section before "About Us" / "Benefits" counts normally unless marked low-priority
  let explicitPrioritySeen = false;

  const priority: string[] = [];
  const standard: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.length <= 55) {
      if (JD_PRIORITY_HEADERS.test(line)) {
        isPriority = true;
        explicitPrioritySeen = true;
        continue;
      }
      if (JD_LOW_PRIORITY_HEADERS.test(line)) {
        isPriority = false;
        continue;
      }
    }

    if (isPriority) {
      priority.push(line);
    } else {
      standard.push(line);
    }
  }

  // If no explicit priority header was found, treat everything as standard so nothing gets artificially inflated
  if (!explicitPrioritySeen) {
    return {
      priorityText: '',
      standardText: [...priority, ...standard].join('\n'),
    };
  }

  return {
    priorityText: priority.join('\n'),
    standardText: standard.join('\n'),
  };
}