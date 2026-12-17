import { LessonBody } from '../../networking.model';
import { exam, h, mcq, p, recap, table, trap, tryIt, words } from '../dsl';

export const RISK_MANAGEMENT: LessonBody = {
  goals: [
    'Walk through the risk process: identify, assess, analyze, record, treat and report',
    'Tell qualitative from quantitative analysis, and use SLE, ARO and ALE',
    'Explain the risk register, key risk indicators, owners, thresholds, tolerance and appetite',
    'Choose a strategy: transfer, accept, avoid or mitigate',
    'Explain business impact analysis with RTO, RPO, MTTR and MTBF',
  ],
  blocks: [
    recap('The 4.3 module used **exposure factor** and **risk tolerance** to rank vulnerabilities, and the 5.1 module covered the policies that set the rules. Risk management is the wider process: finding everything that could hurt the organization, measuring it, deciding what to do and tracking it over time.'),
    words(
      ['Risk', 'The chance that a threat uses a vulnerability, combined with how much harm it would do'],
      ['Likelihood (probability)', 'How probable it is that the risk happens. Qualitative analysis rates it in words; quantitative analysis gives it as a number, such as the ARO'],
      ['Impact', 'How much harm it would do if it did'],
      ['Risk register', 'A list of the organization\'s risks, each with its rating, owner and treatment'],
      ['Risk owner', 'The person accountable for one risk and for deciding how it is handled'],
      ['Risk appetite', 'How much risk the organization is willing to take to reach its goals'],
      ['Risk tolerance', 'How far from that appetite a single risk may go before it must be treated'],
      ['Residual risk', 'The risk that remains after controls are in place'],
    ),

    h('Identifying and assessing risk', { objective: '5.2', keep: 'Identify risks, then assess them ad hoc (when something comes up), one-time (for a project), recurring (on a schedule) or continuously (automated, all the time).' }),
    p('**Risk identification** lists what could go wrong: threats, the vulnerabilities they could use, and the assets that would be hurt. A **risk assessment** then rates each one. Assessments differ by how often they run:'),
    table(
      ['Assessment', 'When it runs'],
      [
        ['**Ad hoc**', 'Whenever something prompts it, such as a new threat in the news'],
        ['**One-time**', 'Once, for a specific project, purchase or change'],
        ['**Recurring**', 'On a schedule, such as every year or every quarter'],
        ['**Continuous**', 'All the time, usually by automated tools that watch for changes'],
      ],
    ),
    tryIt(['risk', 'Plan the year\'s risk assessments']),

    h('Qualitative and quantitative analysis', { objective: '5.2', keep: 'Qualitative rates likelihood and impact as low, medium or high. Quantitative uses money: SLE = asset value x exposure factor; ALE = SLE x ARO. Spend less on a control each year than the ALE it removes.' }),
    table(
      ['', 'Qualitative', 'Quantitative'],
      [
        ['**Uses**', 'Words or simple scales: low, medium, high, or 1 to 5', 'Money and numbers'],
        ['**Result**', 'A heat map, with likelihood on one side and impact on the other', 'An expected loss per year, in dollars'],
        ['**Good for**', 'Fast ranking of many risks, including hard-to-price ones such as reputation', 'Deciding whether a control is worth its cost'],
      ],
    ),
    p('Both kinds rate two things: **likelihood**, the **probability** that the risk happens, and **impact**, the harm if it does. Quantitative analysis uses four values:'),
    table(
      ['Value', 'Meaning'],
      [
        ['**Exposure factor (EF)**', 'The share of the asset\'s value lost in one incident, as a percentage'],
        ['**Single loss expectancy (SLE)**', 'The cost of one incident: **asset value x EF**'],
        ['**Annualized rate of occurrence (ARO)**', 'How many times a year it is expected: 0.5 means once every two years'],
        ['**Annualized loss expectancy (ALE)**', 'The expected loss per year: **SLE x ARO**'],
      ],
    ),
    p('Example: a $200,000 server room would lose 25% of its value in a flood, so the SLE is $50,000. Floods are expected once every ten years, an ARO of 0.1, so the ALE is $5,000 a year. A flood barrier costing $2,000 a year that prevents the loss is worth buying; one costing $9,000 a year is not.'),
    trap('ARO is a rate, not a count of years. "Once every four years" is an ARO of **0.25**, not 4.'),
    tryIt(['risk', 'Putting a price on risk: SLE, ARO and ALE'], ['risk', 'Practice: price two risks']),
    {
      type: 'cta', to: '/exam/drills/risk', icon: 'calculate',
      label: 'Practice the calculations: risk maths drill',
      note: 'Typed SLE, ARO and ALE questions, forwards and backwards.',
    },

    h('The risk register and appetite', { objective: '5.2', keep: 'The register lists each risk with its rating, owner, treatment and key risk indicators. Appetite is how much risk the organization wants overall: expansionary, neutral or conservative. Tolerance and thresholds say when a single risk must be acted on.' }),
    table(
      ['Part of the register', 'What it holds'],
      [
        ['**Risk owner**', 'The person accountable for the risk and its treatment'],
        ['**Key risk indicators (KRIs)**', 'Measures that warn a risk is growing, such as the number of unpatched critical flaws'],
        ['**Risk threshold**', 'The KRI level that triggers action, such as "more than 10 critical flaws open for 30 days"'],
      ],
    ),
    table(
      ['Risk appetite', 'Attitude', 'Example'],
      [
        ['**Expansionary**', 'Accepts more risk to grow fast', 'A startup launching quickly in new markets'],
        ['**Neutral**', 'Balances risk and reward', 'Most established companies'],
        ['**Conservative**', 'Accepts as little risk as possible', 'A bank or hospital'],
      ],
    ),
    p('**Risk tolerance** is narrower: how much variation from that appetite is acceptable for one risk before it must be treated. **Risk reporting** sends the register\'s status, KRIs and trends to management and the board.'),

    h('Risk strategies', { objective: '5.2', keep: 'Transfer: shift the cost, such as with insurance. Accept: live with it, formally, including exceptions and exemptions. Avoid: stop the risky activity. Mitigate: add controls to reduce it. Residual risk is what is left.' }),
    table(
      ['Strategy', 'What it means', 'Example'],
      [
        ['**Transfer**', 'Shift the financial impact to someone else', 'Cyber insurance; a contract making a vendor liable'],
        ['**Accept**', 'Decide formally to live with it, because fixing costs more than the risk', 'A low-value kiosk left on an old system. An **exception** accepts a risk against a rule for a set time; an **exemption** releases something from the rule altogether'],
        ['**Avoid**', 'Stop doing the risky thing', 'Dropping a feature that would store card numbers'],
        ['**Mitigate**', 'Add controls to reduce likelihood or impact', 'Patching, MFA, backups'],
      ],
    ),
    exam('Insurance is always **transfer**. If the question says the company **stopped** the activity, it is **avoidance**. Ignoring a risk without a decision is not acceptance; acceptance is formal and documented.'),
    tryIt(['risk', 'Run the risk register']),

    h('Business impact analysis', { objective: '5.2', keep: 'A BIA finds the critical functions and how long they can be down. RTO: how fast it must be back. RPO: how much data may be lost. MTTR: average repair time. MTBF: average time between failures.' }),
    p('A **business impact analysis (BIA)** identifies the most important business functions, the systems they depend on, and what an outage would cost. It sets the recovery targets that backups and recovery sites (the 3.4 module) must meet.'),
    table(
      ['Metric', 'Meaning'],
      [
        ['**RTO (recovery time objective)**', 'The longest a system may be down before the harm is unacceptable'],
        ['**RPO (recovery point objective)**', 'The most data, measured in time, that may be lost'],
        ['**MTTR (mean time to repair)**', 'The average time it takes to fix a failed component. Lower is better'],
        ['**MTBF (mean time between failures)**', 'The average time a component runs before failing. Higher is better'],
      ],
    ),
    trap('RTO is about **time to recover**; RPO is about **data lost**. If the MTTR is longer than the RTO, the recovery plan cannot meet its target.'),
    tryIt(['risk', 'Business impact: RTO, RPO, MTBF and MTTR']),
  ],
  check: [
    mcq('A company buys a cyber insurance policy to cover ransomware losses. Which strategy is this?',
      'Transfer', ['Accept', 'Avoid', 'Mitigate'],
      'Insurance shifts the financial impact to the insurer, which is risk transfer.'),
    mcq('A retailer stops selling online in one country because its privacy law is too costly to meet. Which strategy is this?',
      'Avoid', ['Transfer', 'Accept', 'Mitigate'],
      'Stopping the risky activity altogether is risk avoidance.'),
    mcq('Which measure warns management that a risk is growing, such as the count of overdue critical patches?',
      'A key risk indicator', ['The risk appetite', 'The single loss expectancy', 'The mean time between failures'],
      'Key risk indicators are the measures tracked in the register that show a risk getting worse.'),
    mcq('A hospital wants to take as little risk as possible, even if that slows new projects. How would you describe its risk appetite?',
      'Conservative', ['Expansionary', 'Neutral', 'Residual'],
      'A conservative appetite accepts as little risk as possible. Expansionary accepts more risk to grow.'),
    mcq('Which value says how much data, measured in time, a system may lose in an outage?',
      'Recovery point objective', ['Recovery time objective', 'Mean time to repair', 'Annualized rate of occurrence'],
      'The RPO is about data loss. The RTO is about how quickly the system must be back.'),
  ],
};
