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
    {
      title: 'Marketing and sales',
      summary: 'Finding who has the problem, positioning, channels, funnels, and how large deals are sold.',
      sources: ['MIT 15.810', 'OpenStax', 'case studies'],
      lessons: [
        { id: 'biz-customers', title: 'Who has the problem', href: 'business/3-1-customers.html', minutes: 45 },
        { id: 'biz-positioning', title: 'Positioning and the message', href: 'business/3-2-positioning.html', minutes: 45 },
        { id: 'biz-funnels', title: 'Channels and funnels', href: 'business/3-3-funnels.html', minutes: 45 },
        { id: 'biz-experiments', title: 'Did the ad work?', href: 'business/3-4-did-the-ad-work.html', minutes: 45 },
        { id: 'biz-sales', title: 'How large deals are sold', href: 'business/3-5-large-deals.html', minutes: 45 },
        { id: 'biz-growth', title: 'Growth that feeds itself', href: 'business/3-6-growth-loops.html', minutes: 45 },
      ],
    },
    {
      title: 'Money over time',
      summary: 'Interest, inflation, present value, and the few ideas behind every loan, bond, and investment.',
      sources: ['MIT 15.401', 'OpenStax'],
      lessons: [
        { id: 'biz-compound', title: 'Compound growth', href: 'business/4-1-compound-growth.html', minutes: 45 },
        { id: 'biz-inflation', title: 'Inflation and real returns', href: 'business/4-2-inflation.html', minutes: 45 },
        { id: 'biz-present', title: 'Comparing money at different times', href: 'business/4-3-present-value.html', minutes: 45 },
        { id: 'biz-loans', title: 'How a loan works', href: 'business/4-4-loans.html', minutes: 45 },
      ],
    },
    {
      title: 'Your own money',
      summary: 'Cash flow, emergency funds, debt, bank accounts, insurance, taxes in principle, and buying versus renting.',
      sources: ['CFPB', 'IRS', 'OpenStax'],
      lessons: [
        { id: 'biz-cushion', title: 'Cash flow and a cushion', href: 'business/5-1-cushion.html', minutes: 45 },
        { id: 'biz-accounts', title: 'Accounts, cards, and credit', href: 'business/5-2-accounts-and-credit.html', minutes: 45 },
        { id: 'biz-debt', title: 'Paying off debt', href: 'business/5-3-debt.html', minutes: 45 },
        { id: 'biz-taxes', title: 'Taxes and your payslip', href: 'business/5-4-taxes.html', minutes: 50 },
        { id: 'biz-insurance', title: 'Insurance', href: 'business/5-5-insurance.html', minutes: 45 },
        { id: 'biz-benefits', title: 'Benefits, retirement accounts, and equity', href: 'business/5-6-benefits.html', minutes: 50 },
        { id: 'biz-housing', title: 'Renting or buying', href: 'business/5-7-rent-or-buy.html', minutes: 45 },
      ],
    },
    {
      title: 'Investing',
      summary: 'Stocks, bonds, funds, risk, diversification, fees, and why beating the market is hard.',
      sources: ['Yale ECON 252', 'MIT 15.401', 'SEC Investor.gov'],
      lessons: [
        { id: 'biz-assets', title: 'What you own when you invest', href: 'business/6-1-what-you-own.html', minutes: 45 },
        { id: 'biz-volatility', title: 'Risk and time', href: 'business/6-2-risk-and-time.html', minutes: 45 },
        { id: 'biz-diversify', title: 'Spreading risk', href: 'business/6-3-spreading-risk.html', minutes: 45 },
        { id: 'biz-funds', title: 'Funds and fees', href: 'business/6-4-funds-and-fees.html', minutes: 45 },
        { id: 'biz-beating', title: 'Why beating the market is hard', href: 'business/6-5-beating-the-market.html', minutes: 45 },
        { id: 'biz-behavior', title: 'Your own worst enemy', href: 'business/6-6-behavior.html', minutes: 45 },
        { id: 'biz-portfolio', title: 'Building a portfolio and leaving it alone', href: 'business/6-7-portfolio.html', minutes: 45 },
      ],
    },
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
    {
      title: 'Getting ahead at work',
      summary: 'How companies decide on promotions, managing up, making work visible, negotiating pay, and moving into a bank.',
      sources: ['Organizational research', 'published engineering ladders'],
      lessons: [
        { id: 'biz-promotion', title: 'How promotions are decided', href: 'business/8-1-promotions.html', minutes: 45 },
        { id: 'biz-visible', title: 'Making your work visible', href: 'business/8-2-visible-work.html', minutes: 45 },
        { id: 'biz-manager', title: 'Working with your manager', href: 'business/8-3-your-manager.html', minutes: 45 },
        { id: 'biz-influence', title: 'Getting a yes without being in charge', href: 'business/8-4-influence.html', minutes: 45 },
        { id: 'biz-negotiate', title: 'Negotiating pay', href: 'business/8-5-negotiating-pay.html', minutes: 50 },
        { id: 'biz-bankjob', title: 'Getting into a bank, and being paid there', href: 'business/8-6-getting-into-a-bank.html', minutes: 50 },
        { id: 'biz-moves', title: 'Stay, move, or lead', href: 'business/8-7-stay-move-or-lead.html', minutes: 50 },
      ],
    },
    {
      title: 'What a company is worth',
      summary: 'Choosing projects, the cost of capital, valuing a company, and why firms buy each other.',
      sources: ['MIT 15.401', 'NYU Stern (Damodaran)'],
      lessons: [
        { id: 'biz-projects', title: 'Choosing projects', href: 'business/9-1-choosing-projects.html', minutes: 45 },
        { id: 'biz-capital', title: 'What money costs a company', href: 'business/9-2-cost-of-capital.html', minutes: 45 },
        { id: 'biz-dcf', title: 'Valuing a business from its cash', href: 'business/9-3-valuing-cash.html', minutes: 55 },
        { id: 'biz-multiples', title: 'Valuing by comparison', href: 'business/9-4-multiples.html', minutes: 45 },
        { id: 'biz-payout', title: 'Debt, dividends, and buybacks', href: 'business/9-5-debt-and-buybacks.html', minutes: 45 },
        { id: 'biz-mergers', title: 'Mergers and buyouts', href: 'business/9-6-mergers-and-buyouts.html', minutes: 45 },
      ],
    },
    {
      title: 'The wider economy',
      summary: 'Supply and demand, competition, central banks, interest rates, recessions, and what they do to tech.',
      sources: ['OpenStax', 'CORE Econ', 'Federal Reserve'],
      lessons: [
        { id: 'biz-markets101', title: 'Supply, demand, and prices', href: 'business/10-1-supply-and-demand.html', minutes: 45 },
        { id: 'biz-competition', title: 'Competition and market power', href: 'business/10-2-competition.html', minutes: 45 },
        { id: 'biz-failures', title: 'When markets fail', href: 'business/10-3-market-failures.html', minutes: 45 },
        { id: 'biz-cycle', title: 'Growth, jobs, and recessions', href: 'business/10-4-growth-and-recessions.html', minutes: 45 },
        { id: 'biz-money', title: 'Money, inflation, and central banks', href: 'business/10-5-money-and-central-banks.html', minutes: 45 },
        { id: 'biz-trade', title: 'Trade and exchange rates', href: 'business/10-6-trade.html', minutes: 45 },
        { id: 'biz-automation', title: 'Technology, productivity, and jobs', href: 'business/10-7-technology-and-jobs.html', minutes: 45 },
      ],
    },
    {
      title: 'Strategy and starting something',
      summary: 'Lasting advantages, testing an idea cheaply, funding, equity, dilution, and negotiation.',
      sources: ['Y Combinator', 'Stanford', 'MIT OpenCourseWare'],
      lessons: [
        { id: 'biz-moats', title: 'Advantages that last', href: 'business/11-1-lasting-advantages.html', minutes: 45 },
        { id: 'biz-testing', title: 'Testing an idea cheaply', href: 'business/11-2-testing-an-idea.html', minutes: 45 },
        { id: 'biz-startupplan', title: 'A plan in numbers', href: 'business/11-3-plan-in-numbers.html', minutes: 45 },
        { id: 'biz-equity', title: 'Funding, equity, and dilution', href: 'business/11-4-equity-and-dilution.html', minutes: 50 },
        { id: 'biz-deals', title: 'Negotiating deals', href: 'business/11-5-negotiating-deals.html', minutes: 45 },
        { id: 'biz-legal', title: 'Companies, contracts, and who owns your code', href: 'business/11-6-companies-and-contracts.html', minutes: 45 },
        { id: 'biz-capstone', title: 'Final project: take a company apart', href: 'business/11-7-final-project.html', minutes: 90 },
      ],
    },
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
    'biz-promotion': ['pro-c1', 'pro-c2'], 'biz-visible': ['vis-c1', 'vis-c2'],
    'biz-manager': ['mgr-c1', 'mgr-c2'], 'biz-influence': ['inf-c1', 'inf-c2'],
    'biz-negotiate': ['neg-c1', 'neg-c2'], 'biz-bankjob': ['bjb-c1', 'bjb-c2'],
    'biz-moves': ['mov-c1', 'mov-c2'],
    'biz-compound': ['cmp-c1', 'cmp-c2'],
    'biz-inflation': ['ifl-c1', 'ifl-c2'],
    'biz-present': ['pvl-c1', 'pvl-c2'],
    'biz-loans': ['lon-c1', 'lon-c2'],
    'biz-cushion': ['cus-c1', 'cus-c2'],
    'biz-accounts': ['acc-c1', 'acc-c2'],
    'biz-debt': ['dbt-c1', 'dbt-c2'],
    'biz-taxes': ['txs-c1', 'txs-c2'],
    'biz-insurance': ['ins-c1', 'ins-c2'],
    'biz-benefits': ['ben-c1', 'ben-c2'],
    'biz-housing': ['hou-c1', 'hou-c2'],
    'biz-assets': ['own-c1', 'own-c2'],
    'biz-volatility': ['vlt-c1', 'vlt-c2'],
    'biz-diversify': ['div-c1', 'div-c2'],
    'biz-funds': ['fnd-c1', 'fnd-c2'],
    'biz-beating': ['bmk-c1', 'bmk-c2'],
    'biz-behavior': ['bhv-c1', 'bhv-c2'],
    'biz-portfolio': ['prt-c1', 'prt-c2'],
    'biz-projects': ['npv-c1', 'npv-c2'],
    'biz-capital': ['coc-c1', 'coc-c2'],
    'biz-dcf': ['dcv-c1', 'dcv-c2'],
    'biz-multiples': ['mlt-c1', 'mlt-c2'],
    'biz-payout': ['pay2-c1', 'pay2-c2'],
    'biz-mergers': ['mna-c1', 'mna-c2'],
    'biz-customers': ['who-c1', 'who-c2'],
    'biz-positioning': ['pos-c1', 'pos-c2'],
    'biz-funnels': ['fun-c1', 'fun-c2'],
    'biz-experiments': ['exp-c1', 'exp-c2'],
    'biz-sales': ['sal-c1', 'sal-c2'],
    'biz-growth': ['gro-c1', 'gro-c2'],
    'biz-markets101': ['sdm-c1', 'sdm-c2'],
    'biz-competition': ['cmpt-c1', 'cmpt-c2'],
    'biz-failures': ['mfa-c1', 'mfa-c2'],
    'biz-cycle': ['cyc-c1', 'cyc-c2'],
    'biz-money': ['mon-c1', 'mon-c2'],
    'biz-trade': ['trd-c1', 'trd-c2'],
    'biz-automation': ['aut-c1', 'aut-c2'],
    'biz-moats': ['moa-c1', 'moa-c2'],
    'biz-testing': ['tst-c1', 'tst-c2'],
    'biz-startupplan': ['stp-c1', 'stp-c2'],
    'biz-equity': ['equ-c1', 'equ-c2'],
    'biz-deals': ['dea-c1', 'dea-c2'],
    'biz-legal': ['lgl-c1', 'lgl-c2'],
    'biz-capstone': ['cap-c1', 'cap-c2'],
  };

  const COURSES = [
    { id: 'software', name: 'Software and AI', first: 0, stages: root.CURRICULUM || [],
      intro: 'A broad, self-paced course through software engineering and AI, built from what the best university programs teach in common. Each stage builds on the last, from a single bit to the systems shaping where AI goes next.' },
    { id: 'business', name: 'Business and finance', first: 1, stages: BUSINESS,
      intro: 'How companies make money, how money itself works, and how to use both: for the work you do, the career you want, and your own savings. It starts with the business you already know from the inside, software.',
      pages: [['Glossary', 'glossary.html'], ['Formulas', 'formulas.html']],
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
