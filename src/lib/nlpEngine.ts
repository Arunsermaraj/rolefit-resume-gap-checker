import synonyms from '@/data/synonyms.json';
import stopwords from '@/data/stopwords.json';
import taxonomy from '@/data/skillsTaxonomy.json';
import actionVerbs from '@/data/actionVerbs.json';
import { splitJdSections, splitResumeSections } from '@/lib/sectionDetector';

export type KeywordCategory = 'hard_skill' | 'domain_term' | 'action_verb';
export type KeywordStatus = 'strong_match' | 'skills_only' | 'missing';

export interface KeywordResult {
  term: string;
  domain?: string;
  category: KeywordCategory;
  jdCount: number;
  priorityJdCount: number;
  resumeExperienceCount: number;
  resumeSkillsCount: number;
  weight: number;
  status: KeywordStatus;
}

export interface GapAnalysisResult {
  overallScore: number;
  breakdown: {
    hardSkillScore: number;
    domainScore: number;
    verbScore: number;
  };
  summaryCounts: {
    strongMatch: number;
    skillsOnly: number;
    missing: number;
    highPriorityMissing: number;
  };
  results: KeywordResult[];
}

const STOPWORD_SET = new Set(stopwords.map((w) => w.toLowerCase()));
const ACTION_VERB_SET = new Set(actionVerbs.map((v) => v.toLowerCase()));

// Build reverse lookup for synonyms: alias -> canonical term
const ALIAS_MAP = new Map<string, string>();
Object.entries(synonyms).forEach(([canonical, aliases]) => {
  const canonLower = canonical.toLowerCase();
  ALIAS_MAP.set(canonLower, canonLower);
  aliases.forEach((alias) => {
    ALIAS_MAP.set(alias.toLowerCase(), canonLower);
  });
});

const HARD_SKILL_DOMAIN_MAP = new Map<string, string>();
Object.entries(taxonomy).forEach(([domain, skills]) => {
  skills.forEach((skill) => {
    const canonical = ALIAS_MAP.get(skill.toLowerCase()) || skill.toLowerCase();
    HARD_SKILL_DOMAIN_MAP.set(canonical, domain);
  });
});

const CORE_CLOUD_AND_DEVOPS_SKILLS = [
  'docker',
  'kubernetes',
  'aws',
  'azure',
  'gcp',
  'terraform',
  'ansible',
  'jenkins',
  'github actions',
  'ci/cd',
  'linux',
  'nginx',
  'postgresql',
  'mysql',
  'mongodb',
  'redis',
  'elasticsearch',
  'kafka',
  'graphql',
  'rest api',
];

CORE_CLOUD_AND_DEVOPS_SKILLS.forEach((skill) => {
  const canonical = ALIAS_MAP.get(skill) || skill;
  if (!HARD_SKILL_DOMAIN_MAP.has(canonical)) {
    HARD_SKILL_DOMAIN_MAP.set(canonical, 'cloud_and_devops');
  }
});

export function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/c\+\+/g, ' cplusplus ')
    .replace(/c#/g, ' csharp ')
    .replace(/\.net/g, ' dotnet ')
    .replace(/node\.js/g, ' nodejs ')
    .replace(/next\.js/g, ' nextjs ')
    .replace(/react\.js/g, ' reactjs ')
    .replace(/[^a-z0-9\s/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractNGrams(normalizedText: string): Map<string, number> {
  if (!normalizedText) return new Map();

  const tokens = normalizedText
    .split(' ')
    .map((t) => t.replace(/^[-/]+|[-/]+$/g, ''))
    .filter((t) => t.length > 1 && !STOPWORD_SET.has(t));

  const counts = new Map<string, number>();

  const addTerm = (rawTerm: string) => {
    if (!rawTerm) return;
    const canonical = ALIAS_MAP.get(rawTerm) || rawTerm;
    if (!STOPWORD_SET.has(canonical)) {
      counts.set(canonical, (counts.get(canonical) || 0) + 1);
    }
  };

  // 1-grams
  for (let i = 0; i < tokens.length; i++) {
    addTerm(tokens[i]);
  }

  // 2-grams (only keep known skills, synonyms, or domain multi-word terms)
  for (let i = 0; i < tokens.length - 1; i++) {
    const bigram = `${tokens[i]} ${tokens[i + 1]}`;
    const mappedBigram = ALIAS_MAP.get(bigram);
    if (mappedBigram) {
      addTerm(mappedBigram);
    } else if (HARD_SKILL_DOMAIN_MAP.has(bigram)) {
      addTerm(bigram);
    }
  }

  return counts;
}

export function analyzeGap(resumeText: string, jdText: string): GapAnalysisResult {
  const jdSections = splitJdSections(jdText);
  const resumeSections = splitResumeSections(resumeText);

  const priorityJdCounts = extractNGrams(normalizeText(jdSections.priorityText));
  const standardJdCounts = extractNGrams(normalizeText(jdSections.standardText));

  const totalJdCounts = new Map<string, number>();
  const allJdTerms = new Set<string>([
    ...priorityJdCounts.keys(),
    ...standardJdCounts.keys(),
  ]);

  allJdTerms.forEach((term) => {
    const pCount = priorityJdCounts.get(term) || 0;
    const sCount = standardJdCounts.get(term) || 0;
    totalJdCounts.set(term, pCount + sCount);
  });

  const hasExplicitSections =
    Boolean(resumeSections.skillsText.trim()) || Boolean(resumeSections.experienceText.trim());

  const expSource = hasExplicitSections
    ? `${resumeSections.experienceText}\n${resumeSections.otherText}`
    : resumeSections.otherText;

  const skillsSource = hasExplicitSections
    ? resumeSections.skillsText
    : resumeSections.otherText;

  const expCounts = extractNGrams(normalizeText(expSource));
  const skillsCounts = extractNGrams(normalizeText(skillsSource));

  const results: KeywordResult[] = [];

  totalJdCounts.forEach((jdCount, term) => {
    const priorityCount = priorityJdCounts.get(term) || 0;
    let category: KeywordCategory | null = null;
    let domain: string | undefined;

    if (HARD_SKILL_DOMAIN_MAP.has(term)) {
      category = 'hard_skill';
      domain = HARD_SKILL_DOMAIN_MAP.get(term);
    } else if (ACTION_VERB_SET.has(term)) {
      category = 'action_verb';
    } else if (jdCount >= 2 && term.length > 3) {
      category = 'domain_term';
    }

    if (!category) return;

    const inExpCount = expCounts.get(term) || 0;
    const inSkillsCount = skillsCounts.get(term) || 0;

    let status: KeywordStatus = 'missing';
    if (inExpCount > 0) {
      status = 'strong_match';
    } else if (inSkillsCount > 0) {
      status = 'skills_only';
    }

    // 1.5x for priority JD sections + modest 1.15x boost when mentioned repeatedly in the JD
    const sectionMultiplier = priorityCount > 0 ? 1.5 : 1.0;
    const frequencyMultiplier = jdCount >= 2 ? 1.15 : 1.0;
    const weight = Number((sectionMultiplier * frequencyMultiplier).toFixed(2));

    results.push({
      term,
      domain,
      category,
      jdCount,
      priorityJdCount: priorityCount,
      resumeExperienceCount: inExpCount,
      resumeSkillsCount: inSkillsCount,
      weight,
      status,
    });
  });

  const statusRank: Record<KeywordStatus, number> = {
    missing: 0,
    skills_only: 1,
    strong_match: 2,
  };

  results.sort((a, b) => {
    const rankDiff = statusRank[a.status] - statusRank[b.status];
    if (rankDiff !== 0) return rankDiff;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return b.jdCount - a.jdCount;
  });

  const calcWeightedRate = (cat: KeywordCategory): { score: number; hasItems: boolean } => {
    const items = results.filter((r) => r.category === cat);
    if (items.length === 0) return { score: 0, hasItems: false };

    let earned = 0;
    let total = 0;

    for (const item of items) {
      total += item.weight;
      if (item.status === 'strong_match') {
        earned += item.weight;
      } else if (item.status === 'skills_only') {
        earned += item.weight * 0.65;
      }
    }

    return {
      score: Math.round((earned / total) * 100),
      hasItems: true,
    };
  };

  const hard = calcWeightedRate('hard_skill');
  const domain = calcWeightedRate('domain_term');
  const verb = calcWeightedRate('action_verb');

  // Redistribute weights across only the categories actually present in the JD
  const activeWeight =
    (hard.hasItems ? 0.6 : 0) +
    (domain.hasItems ? 0.25 : 0) +
    (verb.hasItems ? 0.15 : 0);

  const weightedSum =
    (hard.hasItems ? hard.score * 0.6 : 0) +
    (domain.hasItems ? domain.score * 0.25 : 0) +
    (verb.hasItems ? verb.score * 0.15 : 0);

  const overallScore = activeWeight > 0 ? Math.round(weightedSum / activeWeight) : 0;

  const strongMatch = results.filter((r) => r.status === 'strong_match').length;
  const skillsOnly = results.filter((r) => r.status === 'skills_only').length;
  const missing = results.filter((r) => r.status === 'missing').length;
  const highPriorityMissing = results.filter(
    (r) => r.status === 'missing' && (r.priorityJdCount > 0 || r.jdCount >= 2)
  ).length;

  return {
    overallScore,
    breakdown: {
      hardSkillScore: hard.score,
      domainScore: domain.score,
      verbScore: verb.score,
    },
    summaryCounts: {
      strongMatch,
      skillsOnly,
      missing,
      highPriorityMissing,
    },
    results,
  };
}