// Mock data for the prototype surfaces. Replaced by real DB-backed data later.

export type ProviderId = 'gpt' | 'claude' | 'gemini' | 'user';

export const PROVIDERS: Record<
  ProviderId,
  { id: ProviderId; label: string; color: string; short: string }
> = {
  gpt:    { id: 'gpt',    label: 'ChatGPT', color: 'var(--p-chatgpt)',  short: 'GPT' },
  claude: { id: 'claude', label: 'Claude',  color: 'var(--p-claude)',   short: 'CLD' },
  gemini: { id: 'gemini', label: 'Gemini',  color: 'var(--p-gemini)',   short: 'GEM' },
  user:   { id: 'user',   label: 'You',     color: 'var(--vermillion)', short: 'YOU' },
};

export const NAV: { section: string; items: { id: string; label: string; ico: string; badge: string; href: string }[] }[] = [
  {
    section: 'Workspace',
    items: [
      { id: 'dashboard',   label: 'Dashboard',     ico: '◰', badge: '',    href: '/dashboard' },
      { id: 'wiki',        label: 'Wiki',          ico: '☰', badge: '247', href: '/wiki' },
      { id: 'search',      label: 'Search',        ico: '⌕', badge: '⌘K',  href: '/search' },
      { id: 'corrections', label: 'Corrections',   ico: '✎', badge: '12',  href: '/corrections' },
      { id: 'diff',        label: 'Provider diff', ico: '⇄', badge: '',    href: '/diff' },
    ],
  },
  {
    section: 'Sharing',
    items: [
      { id: 'tokens', label: 'Share tokens', ico: '⌗', badge: '4', href: '/tokens' },
      { id: 'public', label: 'Public view',  ico: '◎', badge: '',  href: '/share/preview' },
    ],
  },
  {
    section: 'Account',
    items: [
      { id: 'sources',  label: 'Sources',  ico: '◇', badge: '3', href: '/dashboard' },
      { id: 'history',  label: 'History',  ico: '↺', badge: '',  href: '/dashboard' },
      { id: 'settings', label: 'Settings', ico: '✱', badge: '',  href: '/dashboard' },
    ],
  },
];

export const STATS: { v: string; l: string }[] = [
  { v: '247',   l: 'Articles' },
  { v: '1,084', l: 'Claims' },
  { v: '38',    l: 'Contradictions' },
  { v: '12',    l: 'User corrections' },
];

export type ArticleRow = {
  letter: string;
  name: string;
  alt: string;
  desc: string;
  sources: ProviderId[];
  conf: number;
  contra?: boolean;
};

export const ARTICLES: ArticleRow[] = [
  { letter: 'A', name: 'Allergies', alt: '', desc: 'Penicillin, shellfish (mild). No food restrictions otherwise.', sources: ['gpt','claude'], conf: 0.91 },
  { letter: 'A', name: 'Apartment', alt: 'home, residence', desc: 'Mission District, San Francisco. Lease since 2024.', sources: ['gpt','claude','gemini'], conf: 0.96 },
  { letter: 'B', name: 'Books — currently reading', alt: '', desc: 'Three titles in rotation; nonfiction-skewed, history-of-tech.', sources: ['claude'], conf: 0.62 },
  { letter: 'B', name: 'Birthday', alt: '', desc: 'August 14. Year withheld in most contexts.', sources: ['gpt','gemini'], conf: 0.88, contra: true },
  { letter: 'C', name: 'Calendar habits', alt: '', desc: 'Time-blocks deep work 09:00–12:00. No-meeting Wednesdays.', sources: ['claude','gemini'], conf: 0.78 },
  { letter: 'C', name: 'Coffee', alt: '', desc: 'V60, light roast, 1:16 ratio. Avoids espresso after 14:00.', sources: ['gpt','claude'], conf: 0.84 },
  { letter: 'C', name: 'Coworkers', alt: '', desc: 'Small team (5). Names withheld from this index for privacy.', sources: ['claude'], conf: 0.71 },
  { letter: 'D', name: 'Dietary preferences', alt: '', desc: 'Pescatarian. Avoids dairy in mornings. Black coffee.', sources: ['gpt','claude','gemini'], conf: 0.93 },
  { letter: 'D', name: 'Daughter', alt: '', desc: 'One child, 7 years old. Mentioned 14 times across providers.', sources: ['claude','gemini'], conf: 0.81 },
  { letter: 'E', name: 'Education', alt: '', desc: 'B.S. Computer Science, 2017. Self-taught design.', sources: ['gpt','claude','gemini'], conf: 0.95 },
  { letter: 'E', name: 'Email tone', alt: '', desc: 'Lowercase, terse, no greeting. Sign-off: "—".', sources: ['claude'], conf: 0.66 },
  { letter: 'F', name: 'Family', alt: '', desc: 'Married, one child. Parents in the Pacific Northwest.', sources: ['gpt','claude','gemini'], conf: 0.92 },
  { letter: 'F', name: 'Fitness', alt: '', desc: 'Climbs (V4–V6 boulder). Runs ~20km/week.', sources: ['gpt','gemini'], conf: 0.74, contra: true },
  { letter: 'G', name: 'Goals — 2026', alt: '', desc: 'Ship a personal product. Read 24 books. Climb V7.', sources: ['claude'], conf: 0.69 },
  { letter: 'H', name: 'Hobbies', alt: '', desc: 'Climbing, photography (35mm), bread-baking, generative art.', sources: ['gpt','claude','gemini'], conf: 0.87 },
  { letter: 'H', name: 'Health — chronic', alt: '', desc: 'No chronic conditions reported. Annual physical Q1.', sources: ['gpt','claude'], conf: 0.79 },
  { letter: 'L', name: 'Languages', alt: '', desc: 'English (native), Spanish (B1), Japanese (A2, study).', sources: ['gpt','claude','gemini'], conf: 0.89 },
  { letter: 'L', name: 'Location', alt: '', desc: 'San Francisco, CA. Travels 4–6 times/year.', sources: ['gpt','claude','gemini'], conf: 0.97 },
  { letter: 'M', name: 'Music', alt: '', desc: 'Ambient, jazz, slowcore. No country, no contemporary pop.', sources: ['gpt','claude'], conf: 0.83 },
  { letter: 'N', name: 'Name preferences', alt: '', desc: 'Goes by first name only with LLMs. No honorifics.', sources: ['claude','gemini'], conf: 0.72 },
  { letter: 'P', name: 'Pets', alt: '', desc: 'One dog (border collie, "Juno"). Adopted 2022.', sources: ['gpt','claude','gemini'], conf: 0.94 },
  { letter: 'P', name: 'Politics', alt: '', desc: 'Withheld by user instruction. Not stored.', sources: ['user'], conf: 1.0 },
  { letter: 'R', name: 'Reading list', alt: '', desc: '38 saved titles, mostly nonfiction. Updated weekly.', sources: ['claude','gemini'], conf: 0.75 },
  { letter: 'R', name: 'Religion', alt: '', desc: 'Secular. Practices meditation (Vipassana lineage).', sources: ['gpt','claude'], conf: 0.81 },
  { letter: 'S', name: 'Sleep', alt: '', desc: '23:00–06:30 typical. Reads before bed, no screens after 22:00.', sources: ['claude'], conf: 0.68 },
  { letter: 'S', name: 'Side projects', alt: '', desc: '3 active. One open-source CLI, one zine, one app prototype.', sources: ['gpt','claude','gemini'], conf: 0.90 },
  { letter: 'T', name: 'Tech stack', alt: '', desc: 'TypeScript, Go (recently), Postgres, Tailwind. Vim.', sources: ['gpt','claude','gemini'], conf: 0.95 },
  { letter: 'T', name: 'Travel', alt: '', desc: 'Recent: Lisbon, Mexico City, Tokyo. Prefers slow travel.', sources: ['gpt','claude'], conf: 0.86 },
  { letter: 'V', name: 'Voice & tone', alt: '', desc: 'Direct, lowercase, dry. Em-dashes, no exclamations.', sources: ['claude'], conf: 0.71 },
  { letter: 'W', name: 'Work', alt: '', desc: 'Senior engineer at a small AI infra startup. Remote-first.', sources: ['gpt','claude','gemini'], conf: 0.93, contra: true },
  { letter: 'W', name: 'Writing — published', alt: '', desc: '2 essays in 2025. Personal blog, low frequency.', sources: ['gpt','gemini'], conf: 0.77 },
];

export const CORRECTIONS = [
  { id: 1, slug: 'birthday',  when: '2026-04-12', was: 'August 4',     now: 'August 14',         scope: 'global', applied: true },
  { id: 2, slug: 'work',      when: '2026-04-08', was: 'Senior eng.',  now: 'Founding engineer', scope: 'global', applied: true },
  { id: 3, slug: 'fitness',   when: '2026-04-02', was: '~30km/week',   now: '~20km/week',        scope: 'global', applied: true },
  { id: 4, slug: 'pets',      when: '2026-03-22', was: '"Juniper"',    now: '"Juno"',            scope: 'global', applied: true },
  { id: 5, slug: 'languages', when: '2026-03-18', was: 'Spanish A2',   now: 'Spanish B1',        scope: 'global', applied: true },
  { id: 6, slug: 'music',     when: '2026-03-11', was: 'likes country',now: 'no country',        scope: 'global', applied: true },
];

export const TOKENS = [
  { id: 1, name: 'Default reader',    scope: 'full wiki, redacted',    key: 'mb_pub_a4f29b…', uses: 142, created: '2026-02-14', revoked: false },
  { id: 2, name: 'Recruiter context', scope: 'work + education only',  key: 'mb_pub_8e10c2…', uses: 6,   created: '2026-03-22', revoked: false },
  { id: 3, name: 'Doctor visit',      scope: 'health + allergies',     key: 'mb_pub_72ddae…', uses: 1,   created: '2026-04-04', revoked: false },
  { id: 4, name: 'Old laptop seed',   scope: 'full wiki',              key: 'mb_pub_5511fa…', uses: 31,  created: '2025-12-01', revoked: true  },
];

export const DIFF_SAMPLE = {
  slug: 'work',
  shared: [
    'Software engineer.',
    'Works remotely.',
    'Based in San Francisco.',
    'Stack: TypeScript, Postgres.',
    'Small team / startup.',
  ],
  unique: {
    gpt: [
      'Worked previously at a fintech (2019–2022).',
      'Manages two reports.',
    ],
    claude: [
      'Title: founding engineer.',
      'Equity-compensated.',
      'Open-source contributor.',
    ],
    gemini: [
      'Joined current employer in Q3 2024.',
      'Uses Linear for project tracking.',
    ],
  } as Record<'gpt' | 'claude' | 'gemini', string[]>,
  contradictions: [
    {
      claim: 'Job title',
      gpt: 'Senior engineer',
      claude: 'Founding engineer',
      gemini: '— (not stated)',
      resolution: 'user' as const,
      resolutionVal: 'Founding engineer',
    },
    {
      claim: 'Years at company',
      gpt: '~3 years',
      claude: '~2 years',
      gemini: '~1.5 years',
      resolution: 'unresolved' as const,
    },
    {
      claim: 'Direct reports',
      gpt: '2',
      claude: '0',
      gemini: '— (not stated)',
      resolution: 'unresolved' as const,
    },
  ],
};

export const SEARCH_RESULTS = [
  { slug: 'work',          title: 'Work',          snippet: '…<mark>founding engineer</mark> at a small AI infra startup, remote-first. Joined Q3 2024. Two direct reports…',                sources: ['gpt','claude','gemini'] as ProviderId[], conf: 0.93 },
  { slug: 'tech-stack',    title: 'Tech stack',    snippet: 'TypeScript primary, picking up <mark>Go</mark> in 2025. Postgres for everything. Tailwind on the frontend…',                     sources: ['gpt','claude','gemini'] as ProviderId[], conf: 0.95 },
  { slug: 'side-projects', title: 'Side projects', snippet: 'Three active: an open-source CLI in <mark>Go</mark>, a print zine on generative art, and a prototype…',                          sources: ['gpt','claude','gemini'] as ProviderId[], conf: 0.90 },
  { slug: 'goals',         title: 'Goals — 2026',  snippet: 'Ship a personal product. Read 24 books. Climb V7. <mark>Founding engineer</mark> at current employer; considering…',             sources: ['claude'] as ProviderId[],                conf: 0.69 },
  { slug: 'voice',         title: 'Voice & tone',  snippet: 'Direct, lowercase, dry. Em-dashes, no exclamations. Avoids "as an AI" preambles in returned <mark>context</mark>…',              sources: ['claude'] as ProviderId[],                conf: 0.71 },
];

export const SAMPLE_DUMPS = {
  gpt: `User is a software engineer based in San Francisco. Senior eng at a small AI infra startup, ~3 years tenure, manages 2 reports.
Pescatarian. Drinks black coffee, V60 setup, 1:16 ratio. No espresso after 14:00.
Climbs (V4-V6 boulder), runs ~30km/week.
Married, one daughter (7).
Pet: border collie "Juniper".
Prefers TypeScript, Postgres, Tailwind. Vim. Picking up Go.
Birthday August 4. Lives in Mission, SF.
Speaks English, Spanish (A2), Japanese basics.
Reading: nonfiction, history of tech, currently 3 titles.
Tone preference: lowercase, terse, no greetings.`,
  claude: `Founding engineer at AI infrastructure startup, joined ~2 years ago.
Open-source contributor. Equity-comp.
Family: married, one child (daughter, 7yo).
Dog named "Juno" (border collie).
Stack: TypeScript primary, Go (recent), Postgres. Tailwind.
Communication style: direct, lowercase, em-dashes, no exclamation marks. No "as an AI" preambles.
Sleep 23:00-06:30. Meditation: Vipassana lineage.
Coffee: light roast, V60.
Reading list ~38 saved titles.
Goals 2026: ship a personal product, 24 books, climb V7.
Calendar: deep-work blocks 9-12, no-meeting Wednesdays.
Birthday: August 14.`,
  gemini: '',
};
