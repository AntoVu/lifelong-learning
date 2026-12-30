// The formula page of the business course. Each entry: [name, formula, an example in words, () => the example's result, link].
// A test works out every example and checks that the number in its last sentence is right.
(function (root) {
  const FORMULAS = [
    ['Selling', [
      ['Gross margin', '(revenue − cost of revenue) / revenue', 'A plan sells for $50 and costs $10 to deliver. Margin: 80%.', () => (50 - 10) / 50 * 100, '01-revenue-and-margin.html'],
      ['Customers to break even', 'fixed costs / contribution per customer', 'Costs of $60,000 a month, and each customer leaves $40. You need 1,500.', () => 60000 / 40, '01-revenue-and-margin.html'],
      ['Lifetime value', 'monthly contribution / monthly churn', 'A customer leaves $40 a month, and 5% go each month. Worth: $800.', () => 40 / .05, '02-subscriptions.html#ltv'],
      ['Net revenue retention', '(start − cancellations − downgrades + upgrades) / start', 'You start with $100, lose $8 and $2, and gain $20. Retention: 110%.', () => (100 - 8 - 2 + 20) / 100 * 100, '02-subscriptions.html#nrr'],
      ['Cost of winning a customer', 'marketing and sales spending / new customers', 'You spend $30,000 and win 60. Each cost $500.', () => 30000 / 60, '02-subscriptions.html#cac'],
      ['Sales a pipeline should bring', 'the sum of value × chance, deal by deal', 'One deal of $100,000 at 50%, and one of $200,000 at 10%. Expect $70,000.', () => 100000 * .5 + 200000 * .1, '3-5-large-deals.html#pipeline'],
      ['People needed for a test', '≈ 16 × p × (1 − p) / d²', 'A rate of 10%, and you want to see a change of one point. Each group needs 14,400.', () => 16 * .1 * .9 / .01 ** 2, '3-4-did-the-ad-work.html#size'],
      ['Elasticity', '% change in quantity / % change in price', 'The price goes up 10%, and sales fall 20%. Elasticity: 2.', () => 20 / 10, '10-1-supply-and-demand.html#elastic'],
    ]],
    ['Reading a company', [
      ['Balance sheet', 'assets = liabilities + equity', 'A company owns $10 million, and owes $6 million. Equity in millions: $4.', () => 10 - 6, '2-2-balance-sheet.html'],
      ['Free cash flow', 'cash from operations − capital expenditure', 'In millions, $180 comes in and $110 goes into buildings and machines. Left: $70.', () => 180 - 110, '2-3-cash-flow.html#fcf'],
      ['Runway', 'cash / net burn a month', '$900,000 in the bank, and $45,000 less every month. Months: 20.', () => 900000 / 45000, '11-3-plan-in-numbers.html#be'],
      ['Burn multiple', 'net burn in a year / new yearly recurring revenue', 'You burn $3 million, and add $1.5 million. Multiple: 2.', () => 3 / 1.5, '11-3-plan-in-numbers.html#burn'],
      ['Return on equity', 'net margin × asset turnover × leverage', '10% margin, sales as large as the assets, and assets twice the equity. Return: 20%.', () => 10 * 1 * 2, '2-4-ratios.html#returns'],
      ['Price-to-earnings ratio', 'share price / earnings per share', 'A share costs $50 and earns $2.50. P/E: 20.', () => 50 / 2.5, '2-4-ratios.html#price'],
      ['Enterprise value', 'market capitalization + debt − cash', 'In millions: shares worth $500, debt $120, cash $20. The business: $600.', () => 500 + 120 - 20, '9-4-multiples.html#ev'],
    ]],
    ['Money over time', [
      ['Growth', 'amount now × (1 + rate)<sup>years</sup>', '$1,000 at 7% for 10 years. You have about $1,967.', () => 1000 * 1.07 ** 10, '4-1-compound-growth.html#growth'],
      ['Years to double', '≈ 72 / rate in percent', 'At 6% a year. Years: 12.', () => 72 / 6, '4-1-compound-growth.html#seventytwo'],
      ['Real return', '≈ nominal return − inflation', 'Your savings pay 5%, and prices rise 3%. Real: about 2%.', () => 5 - 3, '4-2-inflation.html#real'],
      ['Present value', 'future amount / (1 + rate)<sup>years</sup>', '$1,000 in 5 years, at 8%. Worth today: about $681.', () => 1000 / 1.08 ** 5, '4-3-present-value.html#one'],
      ['A row of equal payments', 'payment × (1 − (1 + rate)<sup>−years</sup>) / rate', '$100 a year for 10 years, at 5%. Worth today: about $772.', () => 100 * (1 - 1.05 ** -10) / .05, '4-3-present-value.html#stream'],
      ['Interest in a loan payment', 'balance × yearly rate / 12', 'You owe $300,000 at 7%. The first month\'s interest: $1,750.', () => 300000 * .07 / 12, '4-4-loans.html#inside'],
      ['Gain needed after a loss', '1 / (1 − loss) − 1', 'You lose 50%. To get back, you need 100%.', () => (1 / (1 - .5) - 1) * 100, '6-2-risk-and-time.html#fall'],
    ]],
    ['Your own money', [
      ['Months covered', 'savings you can reach / needs a month', '$12,000 in savings, and you need $3,000 a month. Months: 4.', () => 12000 / 3000, '5-1-cushion.html'],
      ['Tax on a raise', 'raise × marginal rate', 'A raise of $5,000, taxed at 22%. Extra tax: $1,100.', () => 5000 * .22, '5-4-taxes.html#brackets'],
      ['Price-to-rent', 'price / (monthly rent × 12)', 'A home costs $480,000, and a similar one rents for $2,000. Ratio: 20.', () => 480000 / (2000 * 12), '5-7-rent-or-buy.html#ratio'],
    ]],
    ['Choosing and valuing', [
      ['Net present value', '−cost + the present value of each year\'s cash', 'You pay $1,000 and get $600 in each of two years, at 10%. NPV: about $41.', () => -1000 + 600 / 1.1 + 600 / 1.1 ** 2, '9-1-choosing-projects.html#npv'],
      ['Cost of equity', 'safe rate + beta × market risk premium', 'Safe rate 4%, beta 1.2, premium 5%. Owners expect 10%.', () => 4 + 1.2 * 5, '9-2-cost-of-capital.html#capm'],
      ['Cost of capital (WACC)', 'share of equity × its cost + share of debt × its cost after tax', '80% equity at 10%, and 20% debt at 5% after tax. Together: 9%.', () => .8 * 10 + .2 * 5, '9-2-cost-of-capital.html#wacc'],
      ['Terminal value', 'next year\'s cash / (discount rate − growth)', 'In millions: $60 next year, at 9%, growing 3% forever. Value: $1,000.', () => 60 / (.09 - .03), '9-3-valuing-cash.html#terminal'],
      ['Expected value', 'the sum of chance × result', 'A 20% chance of $1,000,000, for a cost of $150,000. On average: $50,000.', () => .2 * 1e6 - 150000, '11-2-testing-an-idea.html#worth'],
      ['Investor\'s share', 'money put in / post-money valuation', '$3 million at $12 million before the money. Share: 20%.', () => 3 / (12 + 3) * 100, '11-4-equity-and-dilution.html#round'],
      ['Your share after a round', 'your share × (1 − part sold)', 'You own 1%, and 20% of the company is sold. You keep 0.8%.', () => 1 * (1 - .2), '11-4-equity-and-dilution.html#round'],
    ]],
    ['Banks and the economy', [
      ['Net interest margin', '(interest earned − interest paid) / loans and investments', 'In millions: earned $60, paid $25, on $1,000 of loans. Margin: 3.5%.', () => (60 - 25) / 1000 * 100, '7-1-what-a-bank-does.html#margin'],
      ['Fall of a bond\'s price', '≈ duration × rise in rates', 'Duration 7, and rates go up by 2 points. The price falls about 14%.', () => 7 * 2, '7-2-rates-and-bonds.html#duration'],
      ['Expected loss on a loan', 'chance of default × amount owed × share lost', '2% chance, $10,000 owed, and 60% of it lost. Expect to lose $120.', () => .02 * 10000 * .6, '7-4-credit.html#expected'],
      ['Capital ratio', 'capital / risk-weighted assets', 'In billions: capital $12, weighted assets $100. Ratio: 12%.', () => 12 / 100 * 100, '7-3-runs-and-capital.html'],
      ['Unemployment rate', 'unemployed / (unemployed + employed)', '30 are looking, and 570 work. Rate: 5%.', () => 30 / 600 * 100, '10-4-growth-and-recessions.html#jobs'],
      ['Concentration (HHI)', 'the sum of each market share in percent, squared', 'Shares of 50%, 30%, and 20%. Index: 3,800.', () => 50 ** 2 + 30 ** 2 + 20 ** 2, '10-2-competition.html#measure'],
      ['Gain from a faster tool', '1 / (1 − share + share / speedup) − 1', 'It does 40% of the job, 5 times as fast. Output rises about 47%.', () => (1 / (1 - .4 + .4 / 5) - 1) * 100, '10-7-technology-and-jobs.html#prod'],
    ]],
  ];
  if (typeof module !== 'undefined') module.exports = FORMULAS;
  else root.FORMULAS = FORMULAS;
})(this);
