import { LessonBody } from '../../networking.model';
import { decide, exam, h, mcq, p, recap, table, trap, words } from '../dsl';
import { handsOn, wordsFrom } from '../hands-on';

export const RISK_MANAGEMENT: LessonBody = {
  goals: [
    'Walk through the risk process: identify, assess, analyze, record, treat and report',
    'Tell qualitative from quantitative analysis, and use single loss expectancy (SLE), annualized rate of occurrence (ARO) and annualized loss expectancy (ALE)',
    'Explain the risk register, key risk indicators, owners, thresholds, tolerance and appetite',
    'Choose a strategy: transfer, accept, avoid or mitigate',
    'Explain business impact analysis with recovery time objective (RTO), recovery point objective (RPO), mean time to repair (MTTR) and mean time between failures (MTBF)',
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
      ...wordsFrom('risk', 'Threat', 'Vulnerability', 'Asset value (AV)', 'Exposure factor (EF)', 'SLE', 'ARO', 'ALE', 'Inherent risk', 'BIA', 'RTO', 'RPO', 'Qualitative analysis', 'Heat map', 'KRI', 'Exception', 'Exemption'),
    ),

    h('Identifying and assessing risk', { objective: '5.2', keep: 'Identify risks, then assess them ad hoc (when something comes up), one-time (for a project), recurring (on a schedule) or continuously (automated, all the time).' }),
    p('**Risk management** is finding what could hurt the organization, measuring it and deciding what to do about it. A risk needs three things together: an **asset** worth protecting, a **threat** that could harm it, and a **vulnerability** the threat can use. Take away any one and there is no risk: an unpatched server (vulnerability) holding customer records (asset) that ransomware gangs target (threat) is a risk; the same unpatched server switched off and wiped is not. How much a risk matters then depends on two measures: its **likelihood** (how probable it is) and its **impact** (how much damage it would do).'),
    p('**Risk identification** lists what could go wrong, usually asset by asset. For Fernco\'s web shop: card data stolen through a web flaw, the site taken down by a denial of service, an admin account phished, the hosting provider going out of business. A **risk assessment** then rates each one, and the results go into the risk register. Assessments differ by how often they run:'),
    table(
      ['Assessment', 'When it runs'],
      [
        ['**Ad hoc**', 'Whenever something prompts it, such as a new threat in the news'],
        ['**One-time**', 'Once, for a specific project, purchase or change'],
        ['**Recurring**', 'On a schedule, such as every year or every quarter'],
        ['**Continuous**', 'All the time, usually by automated tools that watch for changes'],
      ],
    ),
    ...handsOn('risk', 'Plan the year\'s risk assessments'),

    h('Qualitative and quantitative analysis', { objective: '5.2', keep: 'Qualitative rates likelihood and impact as low, medium or high. Quantitative uses money: SLE = asset value x exposure factor; ALE = SLE x ARO. Spend less on a control each year than the ALE it removes.' }),
    p('There are two ways to rate a risk. **Qualitative risk analysis** uses words and judgment; **quantitative risk analysis** puts money on it:'),
    table(
      ['', 'Qualitative', 'Quantitative'],
      [
        ['**Uses**', 'Words or simple scales: low, medium, high, or 1 to 5', 'Money and numbers'],
        ['**Result**', 'A heat map, with likelihood on one side and impact on the other', 'An expected loss per year, in dollars'],
        ['**Good for**', 'Fast ranking of many risks, including hard-to-price ones such as reputation', 'Deciding whether a control is worth its cost'],
      ],
    ),
    p('A qualitative heat map of five Fernco risks. The top-right corner is treated first:'),
    table(
      ['Likelihood \\ Impact', 'Low', 'Medium', 'High'],
      [
        ['**High**', 'Spam reaching inboxes', 'Phishing steals a staff password', '**Ransomware on file servers**'],
        ['**Medium**', '', 'A laptop is lost', 'Payroll vendor breach'],
        ['**Low**', 'Lobby kiosk defaced', '', 'Flood in the server room'],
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
    ...handsOn('risk', 'Putting a price on risk: SLE, ARO and ALE'),
    ...handsOn('risk', 'Practice: price two risks'),
    {
      type: 'cta', to: '/exam/drills/risk', icon: 'calculate',
      label: 'Practice the calculations: risk maths drill',
      note: 'Fresh numbers every time, with each answer worked by hand.',
    },

    h('The risk register and appetite', { objective: '5.2', keep: 'The register lists each risk with its rating, owner, treatment and key risk indicators. Appetite is how much risk the organization wants overall: expansionary, neutral or conservative. Tolerance and thresholds say when a single risk must be acted on.' }),
    p('Every risk goes in one **risk register**. Large companies keep a single register across every department, called **enterprise risk management (ERM)**, often in a **governance, risk and compliance (GRC)** tool that holds the register, policies and audit evidence together. Each entry holds:'),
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
    p('One line of Fernco\'s register:'),
    table(
      ['Field', 'R-07'],
      [
        ['Risk', 'Ransomware encrypts the file servers through a phished account'],
        ['Rating before controls', 'Likelihood high, impact high'],
        ['Owner', 'Head of IT operations'],
        ['Treatment', 'Mitigate: multifactor authentication (MFA) on remote access, EDR, offline backups; transfer part of the cost with cyber insurance'],
        ['KRI', 'Number of critical patches older than 14 days on internet-facing systems'],
        ['Threshold', 'More than 5 for a week: report to the risk committee'],
        ['Residual risk', 'Likelihood medium, impact medium; accepted by the chief operating officer (COO) in writing, reviewed every quarter'],
      ],
    ),
    {
      type: 'sequence', title: 'R-07 over one year',
      steps: [
        { from: 'Risk workshop', to: 'Register', label: 'January: identified and rated',
          note: '**Identification** and a **qualitative** assessment put it in the top-right corner of the heat map.' },
        { from: 'Owner', to: 'IT', label: 'February: treat it',
          note: '**Mitigate** with MFA, EDR and offline backups, and **transfer** part of the cost with insurance.' },
        { from: 'COO', to: 'Register', label: 'April: accept what is left',
          note: 'The **residual risk** sits within the board\'s **tolerance**, so the COO signs a formal acceptance.' },
        { from: 'KRI dashboard', to: 'Risk committee', label: 'September: threshold crossed',
          note: 'Nine critical patches stay unapplied for a week during a migration. The **KRI** breaches its **threshold**, which triggers a report.' },
        { from: 'Risk committee', to: 'Owner', label: 'October: reassess',
          note: 'An **ad hoc** assessment raises the likelihood again until the patches are applied. The register shows the change, with dates.' },
      ],
    },
    p('**Risk tolerance** is narrower: how much variation from that appetite is acceptable for one risk before it must be treated. **Risk reporting** sends the register\'s status, KRIs and trends to management and the board.'),

    h('Risk strategies', { objective: '5.2', keep: 'Transfer: shift the cost, such as with insurance. Accept: live with it, formally, including exceptions and exemptions. Avoid: stop the risky activity. Mitigate: add controls to reduce it. Residual risk is what is left.' }),
    p('Once a risk is rated, there are four ways to treat it: transfer, **risk acceptance**, avoidance and **risk mitigation**:'),
    table(
      ['Strategy', 'What it means', 'Example'],
      [
        ['**Transfer**', 'Shift the financial impact to someone else', 'Cyber insurance; a contract making a vendor liable'],
        ['**Accept**', 'Decide formally to live with it, because fixing costs more than the risk', 'A low-value kiosk left on an old system. An **exception** accepts a risk against a rule for a set time; an **exemption** releases something from the rule altogether'],
        ['**Avoid**', 'Stop doing the risky thing', 'Dropping a feature that would store card numbers'],
        ['**Mitigate**', 'Add controls to reduce likelihood or impact', 'Patching, MFA, backups'],
      ],
    ),
    p('**Insurance** is the classic transfer, but it is not free: you pay the **premium** every year, and each claim usually leaves a **deductible** for you to pay. Say six laptops are stolen a year at $1,500 each, an ALE of $9,000. A policy costing $4,000 a year with a $500 deductible costs $4,000 plus six deductibles of $500, which is $7,000 a year, so insuring saves $2,000. Compare the whole cost, not just the premium.'),
    p('Mitigation is worth paying for when its **return on investment (ROI)** is positive: the control costs less each year than the expected loss (the ALE) it removes.'),
    p('Whatever the strategy, some risk is left. The risk before any controls is the **inherent risk**; what remains after them is the **residual risk**. The goal is to bring residual risk inside the **risk appetite**, and the risk owner formally accepts what is left.'),
    trap('Transferring a risk moves the **money**, not the **responsibility**. If customer data leaks, the company still answers to its customers and regulators, insurance or not.'),
    exam('Insurance is always **transfer**. If the question says the company **stopped** the activity, it is **avoidance**. Ignoring a risk without a decision is not acceptance; acceptance is formal and documented.'),
    ...handsOn('risk', 'Run the risk register'),

    h('Business impact analysis', { objective: '5.2', keep: 'A BIA finds the critical functions and how long they can be down. RTO: how fast it must be back. RPO: how much data may be lost. MTTR: average repair time. MTBF: average time between failures.' }),
    p('A **business impact analysis (BIA)** identifies the most important business functions, the systems they depend on, such as the **enterprise resource planning (ERP)** system that runs orders, stock and finance, and what an outage would cost. It sets the recovery targets that backups and recovery sites (the 3.4 module) must meet.'),
    table(
      ['Metric', 'Meaning'],
      [
        ['**RTO (recovery time objective)**', 'The longest a system may be down before the harm is unacceptable'],
        ['**RPO (recovery point objective)**', 'The most data, measured in time, that may be lost'],
        ['**MTTR (mean time to repair)**', 'The average time it takes to fix a failed component. Lower is better'],
        ['**MTBF (mean time between failures)**', 'The average time a component runs before failing. Higher is better'],
        ['**Mean time to failure (MTTF)**', 'Like MTBF, for parts that are replaced rather than repaired, such as a disk'],
      ],
    ),
    trap('RTO is about **time to recover**; RPO is about **data lost**. If the MTTR is longer than the RTO, the recovery plan cannot meet its target.'),
    ...handsOn('risk', 'Business impact: RTO, RPO, MTBF and MTTR'),

    h('Risk calls', { objective: '5.2', keep: 'Insurance is transfer. Stopping the activity is avoidance. Adding controls is mitigation. A signed decision to live with it is acceptance. A KRI past its threshold triggers action.' }),
    decide('Fernco\'s risk committee', [
      {
        situation: 'Marketing wants to store customers\' card numbers for one-click checkout. Instead, the committee drops the feature.',
        question: 'Which strategy is this?',
        options: [
          { text: 'Mitigation', feedback: 'Mitigation adds controls but keeps the activity. Here the activity itself was dropped.' },
          { text: 'Avoidance', best: true, feedback: 'Right. Stopping the risky activity removes the risk entirely, which is avoidance.' },
          { text: 'Acceptance', feedback: 'Acceptance means going ahead and living with the risk; the feature was not built.' },
        ],
      },
      {
        situation: 'A kiosk in the lobby runs an old system. Replacing it costs far more than any harm it could cause, and it holds no data.',
        question: 'What is the right handling?',
        options: [
          { text: 'Formal acceptance, recorded in the register with an owner', best: true, feedback: 'Right. When fixing costs more than the risk, accept it formally, with a named owner and a review date.' },
          { text: 'Ignore it; it is low risk', feedback: 'Ignoring a risk without a recorded decision is not acceptance, and nobody will review it later.' },
          { text: 'Transfer it with insurance', feedback: 'Insuring a near-worthless kiosk costs more than the risk it covers.' },
        ],
      },
      {
        situation: 'The KRI "admin accounts without MFA" has a threshold of 0. This morning it reads 3.',
        question: 'What should happen?',
        options: [
          { text: 'Wait for the yearly assessment', feedback: 'The threshold exists so action does not wait for the next scheduled review.' },
          { text: 'Raise the threshold to 3', feedback: 'Moving the line to match the problem hides it rather than treating it.' },
          { text: 'Report it to the risk owner and fix the three accounts', best: true, feedback: 'Right. A KRI past its threshold triggers action and reporting, which is what the threshold is for.' },
        ],
      },
      {
        situation: 'After MFA, EDR and backups, the ransomware risk is now medium. The chief executive officer (CEO) asks whether it is gone.',
        question: 'What is the accurate answer?',
        options: [
          { text: 'Yes, the controls removed it', feedback: 'Controls reduce a risk, but they almost never remove all of it.' },
          { text: 'No: residual risk remains and must be accepted or treated further', best: true, feedback: 'Right. What is left after controls is residual risk, which is compared with the tolerance and owned.' },
          { text: 'No: the controls added new risk instead', feedback: 'Controls can add small risks, but the main point is that some of the original risk remains.' },
        ],
      },
    ], 'Rule on each risk.'),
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
