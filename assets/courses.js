// The courses on the map, one tab each. They share XP, streaks, goals, and reviews; stages and finished lessons are separate.
// The software course is assets/curriculum.js. A course that isn't listed there keeps its lessons in a folder of its own.
(function (root) {
  const node = typeof module !== 'undefined';
  const P = node ? require('./progress.js') : root.Progress;

  const BUSINESS = [
    {
      title: 'How a software business works',
      summary: 'Where the money comes from, what a customer is worth, how prices get set, and what AI does to all of it.',
      sources: ['MIT 15.501', 'OpenStax', 'Shapiro and Varian, Information Rules', 'company filings'],
      lessons: [
        { id: 'biz-revenue', title: 'How a software company makes money', href: 'business/01-revenue-and-margin.html', minutes: 40 },
        { id: 'biz-subscriptions', title: 'Subscriptions: what a customer is worth', href: 'business/02-subscriptions.html', minutes: 45 },
        { id: 'biz-pricing', title: 'Pricing', href: 'business/03-pricing.html', minutes: 45 },
        { id: 'biz-ai', title: 'What AI changes about the software business', href: 'business/04-ai-economics.html', minutes: 45 },
      ],
    },
    {
      title: 'Reading the numbers',
      summary: 'The three financial statements, how they fit together, and how to read a real annual report.',
      sources: ['MIT 15.501', 'OpenStax', 'SEC filings'],
      lessons: [
        { id: 'biz-income', title: 'The income statement, line by line', href: 'business/2-1-income-statement.html', minutes: 45 },
        { id: 'biz-balance', title: 'The balance sheet', href: 'business/2-2-balance-sheet.html', minutes: 45 },
        { id: 'biz-cash', title: 'The cash flow statement', href: 'business/2-3-cash-flow.html', minutes: 40 },
        { id: 'biz-ratios', title: 'Ratios and comparisons', href: 'business/2-4-ratios.html', minutes: 45 },
        { id: 'biz-report', title: 'Reading a real annual report', href: 'business/2-5-annual-report.html', minutes: 50 },
      ],
    },
    { title: 'Marketing and sales', summary: 'Finding who has the problem, positioning, channels, funnels, and how large deals are sold.', sources: ['MIT 15.810', 'OpenStax', 'case studies'] },
    { title: 'Money over time', summary: 'Interest, inflation, present value, and the few ideas behind every loan, bond, and investment.', sources: ['MIT 15.401', 'OpenStax'] },
    { title: 'Your own money', summary: 'Cash flow, emergency funds, debt, bank accounts, insurance, taxes in principle, and buying versus renting.', sources: ['CFPB', 'IRS', 'OpenStax'] },
    { title: 'Investing', summary: 'Stocks, bonds, funds, risk, diversification, fees, and why beating the market is hard.', sources: ['Yale ECON 252', 'MIT 15.401', 'SEC Investor.gov'] },
    {
      title: 'How banks work',
      summary: 'What banks do with deposits, retail and investment banking, trading, payments, risk, regulation, and where engineers fit.',
      sources: ['Federal Reserve', 'FDIC', 'Yale ECON 252'],
      lessons: [
        { id: 'biz-bank', title: 'What a bank does', href: 'business/7-1-what-a-bank-does.html', minutes: 45 },
        { id: 'biz-rates', title: 'Interest rates and bonds', href: 'business/7-2-rates-and-bonds.html', minutes: 45 },
        { id: 'biz-runs', title: 'Runs, capital, and safety', href: 'business/7-3-runs-and-capital.html', minutes: 45 },
        { id: 'biz-credit', title: 'Lending and credit risk', href: 'business/7-4-credit.html', minutes: 45 },
        { id: 'biz-payments', title: 'Moving money', href: 'business/7-5-payments.html', minutes: 45 },
        { id: 'biz-markets', title: 'Investment banking and markets', href: 'business/7-6-investment-banking.html', minutes: 45 },
        { id: 'biz-risk', title: 'Rules, risk, and where engineers fit', href: 'business/7-7-rules-and-careers.html', minutes: 50 },
      ],
    },
    { title: 'Getting ahead at work', summary: 'How companies decide on promotions, managing up, making work visible, negotiating pay, and moving into a bank.', sources: ['Organizational research', 'published engineering ladders'] },
    { title: 'What a company is worth', summary: 'Choosing projects, the cost of capital, valuing a company, and why firms buy each other.', sources: ['MIT 15.401', 'NYU Stern (Damodaran)'] },
    { title: 'The wider economy', summary: 'Supply and demand, competition, central banks, interest rates, recessions, and what they do to tech.', sources: ['OpenStax', 'CORE Econ', 'Federal Reserve'] },
    { title: 'Strategy and starting something', summary: 'Lasting advantages, testing an idea cheaply, funding, equity, dilution, and negotiation.', sources: ['Y Combinator', 'Stanford', 'MIT OpenCourseWare'] },
  ];
  // Challenge questions, by lesson id, as in assets/progress.js.
  const CHALLENGES = {
    'biz-revenue': ['rev-c1', 'rev-c2'], 'biz-subscriptions': ['sbn-c1', 'sbn-c2'],
    'biz-pricing': ['prc-c1', 'prc-c2'], 'biz-ai': ['aib-c1', 'aib-c2'],
    'biz-income': ['inc-c1', 'inc-c2'], 'biz-balance': ['bal-c1', 'bal-c2'],
    'biz-cash': ['cfs-c1', 'cfs-c2'], 'biz-ratios': ['rat-c1', 'rat-c2'],
    'biz-report': ['ten-c1', 'ten-c2'], 'biz-bank': ['bkm-c1', 'bkm-c2'],
    'biz-rates': ['bnd-c1', 'bnd-c2'], 'biz-runs': ['run-c1', 'run-c2'],
    'biz-credit': ['crd-c1', 'crd-c2'], 'biz-payments': ['pay-c1', 'pay-c2'],
    'biz-markets': ['ibk-c1', 'ibk-c2'], 'biz-risk': ['rsk-c1', 'rsk-c2'],
  };

  const COURSES = [
    { id: 'software', name: 'Software and AI', first: 0, stages: root.CURRICULUM || [],
      intro: 'A broad, self-paced course through software engineering and AI, built from what the best university programs teach in common. Each stage builds on the last, from a single bit to the systems shaping where AI goes next.' },
    { id: 'business', name: 'Business and finance', first: 1, stages: BUSINESS,
      intro: 'How companies make money, how money itself works, and how to use both: for the work you do, the career you want, and your own savings. It starts with the business you already know from the inside, software.',
      note: 'This course teaches how things work. It isn\'t personal financial, tax, or legal advice.' },
  ];

  Object.assign(P.CHALLENGES, node ? {} : CHALLENGES);
  const earned = (s, id) => s.solved[id] === 'first' || s.solved[id] === 'retry';
  BUSINESS.forEach((st, i) => {
    if (!st.lessons || !st.lessons.every(l => l.href)) return;
    const n = i + 1, ids = st.lessons.map(l => l.id), hard = ids.flatMap(id => CHALLENGES[id] || []);
    P.ACHIEVEMENTS.push({ id: `business-${n}`, name: st.title, desc: `Finish every lesson in business stage ${n}.`, test: s => ids.every(id => s.lessons[id]) });
    if (ids.every(id => CHALLENGES[id])) P.ACHIEVEMENTS.push({ id: `business-challenges-${n}`, name: `Business ${n} challenger`,
      desc: `Solve every challenge in business stage ${n} without showing the answer.`, test: s => hard.every(id => earned(s, id)) });
  });

  if (node) module.exports = { COURSES, CHALLENGES };
  else root.COURSES = COURSES;
})(this);
