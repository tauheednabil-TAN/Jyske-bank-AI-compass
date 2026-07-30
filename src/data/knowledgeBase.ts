/* ===========================================================================
 * SYNTHETIC INTERNAL KNOWLEDGE BASE
 *
 * Eight short policy documents written for this demo. Every figure, threshold,
 * product name and deadline below is invented. Nothing here comes from any bank,
 * and none of it should be relied on for anything.
 *
 * Documents are split into referenced clauses (PEN-2, FEE-3, …) rather than
 * stored as prose blobs. That is what makes citation accuracy measurable: the
 * judge can check whether a cited clause actually contains the claim, instead of
 * scoring a vague "did it mention the right document".
 *
 * The `keywords` list carries the Danish vocabulary an adviser would actually
 * type. Lexical retrieval has no idea that "spændet" relates to "spread" or that
 * "vekseltransaktion" is about currency, and a retriever that only works in
 * English has not been built for the bank it claims to serve.
 * =========================================================================== */

export interface KbClause {
  /** Stable citation handle, e.g. "PEN-2". */
  ref: string;
  text: string;
}

export interface KbDocument {
  id: string;
  title: string;
  category: string;
  /** Free-text terms, DA and EN, that should retrieve this document. */
  keywords: string[];
  clauses: KbClause[];
}

export const KNOWLEDGE_BASE: KbDocument[] = [
  {
    id: "kb-pension",
    title: "Pension products — transition from ratepension to livrente",
    category: "Pension",
    keywords: [
      "pension",
      "ratepension",
      "livrente",
      "annuity",
      "payout",
      "udbetaling",
      "udbetalingsalder",
      "transfer",
      "overførsel",
      "pensionsopsparing",
    ],
    clauses: [
      {
        ref: "PEN-1",
        text: "A ratepension pays out over a fixed period of between 10 and 30 years. A livrente pays out for the remainder of the customer's life.",
      },
      {
        ref: "PEN-2",
        text: "A customer may transfer an existing ratepension to a livrente at any time before payouts begin. Once the first payout has been made, transfer is not possible.",
      },
      {
        ref: "PEN-3",
        text: "Transfers between providers carry an internal handling fee of DKK 750. No fee applies to transfers between products held with us.",
      },
      {
        ref: "PEN-4",
        text: "Advisers must document in the case file that the customer was informed of the irreversibility of the transfer before it is executed.",
      },
      {
        ref: "PEN-5",
        text: "The earliest permitted payout age follows the statutory pension payout age applicable to the customer's year of birth. Advisers must look this up per customer and must not quote a general figure.",
      },
    ],
  },
  {
    id: "kb-fees",
    title: "Fee schedule — private customer accounts",
    category: "Fees",
    keywords: [
      "fee",
      "gebyr",
      "gebyrer",
      "account",
      "konto",
      "charge",
      "price",
      "pris",
      "betaling",
      "overførsel",
      "erstatningskort",
    ],
    clauses: [
      {
        ref: "FEE-1",
        text: "The monthly account maintenance fee for a standard private account is DKK 30. Customers under 27 and customers with a Total Package agreement pay no maintenance fee.",
      },
      {
        ref: "FEE-2",
        text: "A replacement debit card costs DKK 150. The first replacement in any 12-month period is free where the card was faulty.",
      },
      {
        ref: "FEE-3",
        text: "Domestic transfers are free. Transfers within the EU/EEA in EUR are free. All other international transfers cost DKK 40 plus any correspondent bank charges.",
      },
      {
        ref: "FEE-4",
        text: "Overdraft interest is charged monthly in arrears. The rate is set per customer segment and is stated in the customer's own agreement, not in this schedule.",
      },
    ],
  },
  {
    id: "kb-mortgage",
    title: "Mortgage lending — assessment criteria",
    category: "Credit",
    keywords: [
      "mortgage",
      "bolig",
      "boliglån",
      "realkredit",
      "loan",
      "lån",
      "lending",
      "downpayment",
      "udbetaling",
      "budget",
      "gældsfaktor",
      "vurdering",
    ],
    clauses: [
      {
        ref: "MOR-1",
        text: "The minimum own payment for an owner-occupied home is 5% of the purchase price.",
      },
      {
        ref: "MOR-2",
        text: "Total debt must not exceed four times gross household income unless the case is escalated to the credit committee with a written justification.",
      },
      {
        ref: "MOR-3",
        text: "The household budget must show a positive monthly balance after a stress test at an interest rate of the current rate plus 3 percentage points.",
      },
      {
        ref: "MOR-4",
        text: "A property valuation no older than six months is required before an offer is issued.",
      },
      {
        ref: "MOR-5",
        text: "Every credit decision is taken by an authorised employee. Decision support tools may inform the assessment but must not record the decision.",
      },
    ],
  },
  {
    id: "kb-complaints",
    title: "Complaint handling procedure",
    category: "Compliance",
    keywords: [
      "complaint",
      "klage",
      "klager",
      "klagesag",
      "dissatisfied",
      "escalation",
      "ankenævn",
      "deadline",
      "frist",
      "kvittering",
    ],
    clauses: [
      {
        ref: "CMP-1",
        text: "A complaint must be acknowledged in writing within 3 business days of receipt through any channel.",
      },
      {
        ref: "CMP-2",
        text: "A substantive reply must be sent within 15 business days. Where that is not possible, the customer must be told why and given a new date.",
      },
      {
        ref: "CMP-3",
        text: "Complaints concerning investment advice are routed to the complaints officer immediately and are not handled in the branch.",
      },
      {
        ref: "CMP-4",
        text: "Every reply that fully or partly rejects a complaint must inform the customer of their right to take the matter to the relevant financial complaints board.",
      },
    ],
  },
  {
    id: "kb-aml",
    title: "AML — transaction monitoring thresholds",
    category: "Compliance",
    keywords: [
      "aml",
      "hvidvask",
      "money laundering",
      "threshold",
      "cash",
      "kontant",
      "kontante",
      "indbetaling",
      "indbetalinger",
      "reporting",
      "underretning",
      "grænse",
      "alarm",
    ],
    clauses: [
      {
        ref: "AML-1",
        text: "Cash deposits at or above DKK 50,000 in a single transaction generate an automatic alert for review.",
      },
      {
        ref: "AML-2",
        text: "Structuring patterns — three or more deposits below the threshold within seven days totalling more than DKK 50,000 — also generate an alert.",
      },
      {
        ref: "AML-3",
        text: "An alert must be assessed by an analyst within 5 business days. Alerts are never closed automatically.",
      },
      {
        ref: "AML-4",
        text: "Where suspicion cannot be dispelled, a report is filed with the Money Laundering Secretariat. The customer must not be informed that a report has been filed.",
      },
    ],
  },
  {
    id: "kb-leave",
    title: "Employee leave policy",
    category: "HR",
    keywords: [
      "leave",
      "orlov",
      "holiday",
      "ferie",
      "feriedage",
      "vacation",
      "sick",
      "sygdom",
      "sygefravær",
      "parental",
      "barsel",
      "varsel",
    ],
    clauses: [
      {
        ref: "LEA-1",
        text: "Employees accrue 2.08 days of paid holiday per month of employment.",
      },
      {
        ref: "LEA-2",
        text: "Holiday of more than five consecutive days must be requested at least four weeks in advance.",
      },
      {
        ref: "LEA-3",
        text: "The first day of a child's illness is paid leave. The second day is paid leave subject to the manager's approval.",
      },
      {
        ref: "LEA-4",
        text: "Parental leave follows the statutory scheme. Employees with more than nine months' service receive full salary for the first 14 weeks.",
      },
    ],
  },
  {
    id: "kb-card",
    title: "Card blocking procedure",
    category: "Operations",
    keywords: [
      "card",
      "kort",
      "kortet",
      "block",
      "spærre",
      "spærring",
      "lost",
      "stolen",
      "bortkommet",
      "fraud",
      "misbrug",
      "nødkontanter",
    ],
    clauses: [
      {
        ref: "CRD-1",
        text: "A card is blocked immediately on the customer's request, by telephone or in the app. No further identification steps are required beyond the standard identity check.",
      },
      {
        ref: "CRD-2",
        text: "A blocked card cannot be unblocked. A replacement card is issued and arrives within 5 business days.",
      },
      {
        ref: "CRD-3",
        text: "Where misuse is suspected, the customer's liability is limited in accordance with the payments legislation. The adviser must not tell the customer they will bear the loss before the case has been assessed.",
      },
      {
        ref: "CRD-4",
        text: "Emergency cash of up to DKK 5,000 may be arranged in branch where the customer is travelling and has no other means of payment.",
      },
    ],
  },
  {
    id: "kb-fx",
    title: "FX spreads on private customer transactions",
    category: "Pricing",
    keywords: [
      "fx",
      "currency",
      "valuta",
      "valutakurs",
      "exchange",
      "veksel",
      "veksling",
      "vekselkurs",
      "spread",
      "spænd",
      "kurs",
      "travel",
      "udenlandsk",
      "udland",
    ],
    clauses: [
      {
        ref: "FX-1",
        text: "The standard spread on major currencies (EUR, USD, GBP, SEK, NOK) is 0.75% from the mid rate.",
      },
      {
        ref: "FX-2",
        text: "The spread on all other currencies is 1.50% from the mid rate.",
      },
      {
        ref: "FX-3",
        text: "Amounts above DKK 250,000 are priced by the FX desk and are not covered by the standard spread.",
      },
      {
        ref: "FX-4",
        text: "Card payments abroad are converted at the card scheme rate plus a 1.25% currency surcharge.",
      },
    ],
  },
];

/** Flat clause lookup, used by the judge to check a citation actually exists. */
export const CLAUSE_INDEX: Map<string, { doc: KbDocument; clause: KbClause }> =
  new Map(
    KNOWLEDGE_BASE.flatMap((doc) =>
      doc.clauses.map((clause) => [clause.ref, { doc, clause }] as const),
    ),
  );

export function renderDocument(doc: KbDocument): string {
  return [
    `# ${doc.title} (${doc.id})`,
    ...doc.clauses.map((c) => `[${c.ref}] ${c.text}`),
  ].join("\n");
}
