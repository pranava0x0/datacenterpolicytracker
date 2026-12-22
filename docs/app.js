/* ==========================================================================
 * Data Center Policy Tracker — app.js
 * ==========================================================================
 *
 * Two views: Comparison (default) + Explorer (lazy-loaded with Leaflet).
 * Per CLAUDE.md:
 *   - THEMES is the canonical vocabulary (test_themes_match_frontend enforces parity).
 *   - Colors are CSS-var-driven; never hard-coded here.
 *   - The Explorer view code-splits Leaflet so first paint is just the matrix.
 *   - [hidden] attribute is paired with `[hidden] { display: none !important }`.
 * ==========================================================================
 */

"use strict";

// --------------------------------------------------------------------------
// Canonical vocabularies (must match schema.py — guarded by tests)
// --------------------------------------------------------------------------

const THEMES = [
  "jobs",
  "tax_revenue",
  "energy",
  "water",
  "community_grants",
  "infrastructure",
  "education",
  "engagement",
];

const THEME_LABELS = {
  jobs: "Jobs",
  tax_revenue: "Tax revenue",
  energy: "Energy",
  water: "Water",
  community_grants: "Community grants",
  infrastructure: "Infrastructure",
  education: "Education",
  engagement: "Engagement",
};

const COMPANY_SLUGS = [
  "meta",
  "google",
  "microsoft",
  "amazon",
  "openai",
  "anthropic",
  "xai",
  "oracle",
  "wonder-valley",
  "qts",
  "crusoe",
  "coreweave",
  "prologis",
  "sb-energy",
  "brookfield",
  // v6: operators tracked only for their international sites.
  "nscale",
  "segro",
  "goodman",
  "softbank-corp",
  "nextdc",
  "xtx-markets",
  "adaniconnex",
  "reliance",
  "nxtra",
  "naver",
  "mitsui-fudosan",
  "colt-dcs",
  "sesterce",
  "kakao",
  "lg-uplus",
  "ecodatacenter",
  "cloudhq",
  "pampa-energia",
];

const STANCE_LABELS = {
  positive: "Positive",
  mixed: "Mixed",
  negative: "Negative",
};

const CONSTITUENCY_LABELS = {
  residents: "Residents",
  local_government: "Local government",
  ngo: "NGO",
  academic: "Academic",
  journalist: "Journalist",
  regulator: "Regulator",
};

const MORATORIUM_STATUSES = ["enacted", "proposed", "failed"];
// Display statuses add "lifted": an enacted record with a lifted_date has
// ended, so it must not be counted, coloured or exported as enacted.
// "expired": an enacted pause whose curated ends_on has passed (mirrors
// refresh.py::moratorium_in_force).
const MOR_DISPLAY_STATUSES = [...MORATORIUM_STATUSES, "lifted", "expired"];
function effectiveStatus(m) {
  if (!m) return m;
  if (m.lifted_date) return "lifted";
  if (m.status === "enacted" && m.ends_on && m.ends_on < new Date().toISOString().slice(0, 10)) return "expired";
  return m.status;
}
const MORATORIUM_REASON_TYPES = [
  "energy",
  "water",
  "air_quality",
  "noise",
  "transparency",
  "equity",
];
const MORATORIUM_REASON_LABELS = {
  energy: "Grid & Power",
  water: "Water & Depletion",
  air_quality: "Air Quality",
  noise: "Noise & Turbines",
  transparency: "Community Process & Transparency",
  equity: "Ratepayer Protection",
};

// v1.17: State large-load utility tariff vocabulary. Must mirror
// schema.TARIFF_STATUSES / TARIFF_PARAMETERS / TARIFF_PARAMETER_* exactly;
// `test_tariff_constants_match_frontend` enforces parity.
const TARIFF_STATUSES = ["approved", "proposed", "rejected"];
const TARIFF_STATUS_LABELS = {
  approved: "Approved",
  proposed: "Proposed",
  rejected: "Rejected / Withdrawn",
};
// v3: rate cases — the docketed proceedings under the tariffs. Must mirror
// schema.RATE_CASE_STATUSES / RATE_CASE_TYPES exactly; parity-tested.
const RATE_CASE_STATUSES = ["pending", "approved", "rejected"];
const RATE_CASE_STATUS_LABELS = {
  pending: "Pending",
  approved: "Decided / approved",
  rejected: "Rejected / dismissed",
};
const RATE_CASE_TYPES = [
  "general_rate_case",
  "large_load_tariff",
  "special_contract",
  "rulemaking",
];
const RATE_CASE_TYPE_LABELS = {
  general_rate_case: "General rate case",
  large_load_tariff: "Large-load tariff proceeding",
  special_contract: "Special contract / ESA",
  rulemaking: "Rulemaking / generic docket",
};
// Rate-case statuses render with the tariff palette: pending shares the
// `proposed` amber so the two directories read with one color language.
const RATE_CASE_BADGE_CLASS = {
  pending: "badge-tariff-status-proposed",
  approved: "badge-tariff-status-approved",
  rejected: "badge-tariff-status-rejected",
};

// Policies & agreements (v3.1). Mirrors POLICY_* in schema.py; parity-tested
// in test_themes_match_frontend.py. Statuses reuse the tariff palette —
// in effect ↔ approved green, proposed ↔ amber, failed ↔ rejected red.
const POLICY_INSTRUMENTS = [
  "executive_order",
  "legislation",
  "regulation",
  "local_ordinance",
  "benefit_agreement",
  "company_plan",
  "government_framework",
  "commission_order",
];
const POLICY_INSTRUMENT_LABELS = {
  executive_order: "Executive order",
  legislation: "Legislation",
  regulation: "Regulation",
  local_ordinance: "Local ordinance",
  benefit_agreement: "Benefit agreement",
  company_plan: "Company plan",
  government_framework: "Government framework",
  commission_order: "Commission order",
};
// v7 cross-record links. Mirrors RECORD_KINDS / RELATION_LABELS in schema.py
// (parity-tested). links.json carries both directions, derived at refresh.
const RECORD_KINDS = ["policy", "moratorium", "tariff", "rate_case", "project", "company", "election"];
const RELATION_LABELS = {
  related: "Related",
  authorizes: "Authorizes",
  implements: "Implements",
  replaces: "Replaces",
  replaced_by: "Replaced by",
  challenges: "Challenges",
  challenged_by: "Challenged by",
};
const POLICY_STATUSES = ["in_effect", "proposed", "failed"];
const POLICY_STATUS_LABELS = {
  in_effect: "In effect",
  proposed: "Proposed",
  failed: "Failed / withdrawn",
};
const POLICY_STATUS_BADGE_CLASS = {
  in_effect: "badge-tariff-status-approved",
  proposed: "badge-tariff-status-proposed",
  failed: "badge-tariff-status-rejected",
};
// What a community-benefits record's text contains. Mirrors
// AGREEMENT_FEATURES / AGREEMENT_FEATURE_LABELS in schema.py (parity-tested).
const AGREEMENT_FEATURES = [
  "binding_contract",
  "dollar_commitment",
  "community_oversight",
  "local_hiring_target",
  "water_limit",
  "ratepayer_protection",
  "public_reporting",
  "successor_binding",
  "clawback",
];
const AGREEMENT_FEATURE_LABELS = {
  binding_contract: "Signed, enforceable contract",
  dollar_commitment: "Dollar amounts written in",
  community_oversight: "Independent body controls the money",
  local_hiring_target: "Numeric local hiring target",
  water_limit: "Water cap or cooling standard",
  ratepayer_protection: "Grid costs kept off residents' bills",
  public_reporting: "Regular public reporting",
  successor_binding: "Binds future owners",
  clawback: "Penalty or repayment if terms are missed",
};
// The test a curator applies before tagging, shown on the "Terms" sub-tab.
const AGREEMENT_FEATURE_TESTS = {
  binding_contract: "Signed by both sides, with obligations stated as binding or enforceable.",
  dollar_commitment: "Specific dollar amounts or a payment schedule.",
  community_oversight: "A board, foundation or development body outside the company decides how the money is spent.",
  local_hiring_target: "A number or percentage of jobs for local residents.",
  water_limit: "A gallons-per-day cap, or a closed-loop or low-water cooling requirement.",
  ratepayer_protection: "The developer pays its own grid and infrastructure costs so other customers don't.",
  public_reporting: "A public report on a set schedule, such as yearly.",
  successor_binding: "The terms carry over to whoever buys or operates the site next.",
  clawback: "Repayment, a penalty, or a draw on posted security if the developer misses a term.",
};
const AGREEMENT_STATUS_LABELS = {
  in_effect: "Signed",
  proposed: "Proposed",
  failed: "Rejected or withdrawn",
};
// The playbook's organizing axis. Mirrors POLICY_PRINCIPLES in schema.py.
const POLICY_PRINCIPLES = [
  "pay_own_way",
  "community_benefits",
  "incentive_terms",
  "water",
  "transparency",
  "local_control",
  "community_input",
  "new_power",
  "environmental_review",
  "study",
  "heat_reuse",
];
const POLICY_PRINCIPLE_LABELS = {
  pay_own_way: "Electricity costs",
  community_benefits: "Community benefits",
  incentive_terms: "Tax incentives",
  water: "Water use",
  transparency: "Transparency",
  local_control: "Zoning and siting",
  community_input: "Community input",
  new_power: "Power supply",
  environmental_review: "Permitting and environmental review",
  study: "Studies and advisory bodies",
  heat_reuse: "Waste heat reuse",
};
const POLICY_SCOPES = ["federal", "state", "county", "city", "company", "national", "supranational"];
const POLICY_SCOPE_LABELS = {
  federal: "Federal",
  state: "State",
  county: "County",
  city: "City / town",
  company: "Company-wide",
  national: "National",
  supranational: "EU-wide",
};
// v7: LBL 2026 update taxonomy. Mirrors schema.py (parity-tested).
const TARIFF_PARAMETER_GROUPS = [
  ["established", "Established practice"],
  ["stable", "Stable practice"],
  ["emerging", "Emerging practice"],
  ["declining", "Declining practice"],
];
const TARIFF_PARAMETERS = [
  "min_demand_threshold",
  "min_contract_duration",
  "monthly_demand_charge",
  "min_billing_demand",
  "min_bill",
  "collateral",
  "direct_cost_assignment",
  "dca_capacity_reservation",
  "dca_interconnection",
  "dca_generation_capacity",
  "dca_network_transmission",
  "customer_resource_procurement",
  "btm_generation",
  "customer_led_procurement",
  "load_flexibility",
  "load_factor_threshold",
  "aggregation_rules",
  "load_forecast_requirement",
  "explicit_load_forecast",
  "forecast_update_cadence",
  "price_premium",
  "study_requirements",
  "load_ramp_period",
  "hold_harmless",
  "formulaic_backstop",
  "marginal_cost",
  "no_harm_analysis",
  "resize_reassign",
  "exit_fee",
  "customer_type",
];
const TARIFF_PARAMETER_LABELS = {
  min_demand_threshold: "Minimum demand threshold",
  min_contract_duration: "Minimum contract duration",
  monthly_demand_charge: "Monthly demand charge",
  min_billing_demand: "Minimum billing demand",
  min_bill: "Minimum bill",
  collateral: "Collateral requirements",
  direct_cost_assignment: "Direct assignment of costs",
  dca_capacity_reservation: "Capacity reservation",
  dca_interconnection: "Interconnection upgrades",
  dca_generation_capacity: "Generation and capacity costs",
  dca_network_transmission: "Network transmission upgrades",
  customer_resource_procurement: "Customer-specific resource procurement",
  btm_generation: "Behind-the-meter generation",
  customer_led_procurement: "Customer-led procurement",
  load_flexibility: "Load flexibility",
  load_factor_threshold: "Load factor threshold",
  aggregation_rules: "Aggregation rules",
  load_forecast_requirement: "Load forecast requirement",
  explicit_load_forecast: "Explicit load forecast",
  forecast_update_cadence: "Forecast update cadence",
  price_premium: "Price premium",
  study_requirements: "Study requirements",
  load_ramp_period: "Load ramp period",
  hold_harmless: "Hold harmless",
  formulaic_backstop: "Formulaic backstop",
  marginal_cost: "Incremental or marginal cost",
  no_harm_analysis: "No-harm analysis",
  resize_reassign: "Resizing or reassigning capacity",
  exit_fee: "Exit fee",
  customer_type: "Customer type",
};
const TARIFF_PARAMETER_DESCRIPTIONS = {
  min_demand_threshold: "A minimum MW (or MVA) load a customer must reach to take service under the tariff.",
  min_contract_duration: "A minimum term the customer must commit to, so long-lived utility investment is recovered.",
  monthly_demand_charge: "A charge per kW or MW of monthly peak or contracted demand.",
  min_billing_demand: "The customer is billed for at least a set share of contracted demand, whatever it uses.",
  min_bill: "A floor on the monthly bill, usually tied to contracted capacity.",
  collateral: "Credit rating, deposit, letter of credit or guarantee to cover the customer's obligations.",
  direct_cost_assignment: "The customer pays directly for costs incurred to serve it, rather than sharing them across all customers.",
  dca_capacity_reservation: "A payment to reserve grid capacity before service starts.",
  dca_interconnection: "The customer pays for the lines, substations and equipment that connect it.",
  dca_generation_capacity: "The customer pays for new generation or capacity built or bought to serve it.",
  dca_network_transmission: "The customer pays for wider transmission network upgrades its load requires.",
  customer_resource_procurement: "Arrangements for energy resources tied to this customer rather than the general supply.",
  btm_generation: "Rules for on-site generation or storage the customer owns or uses.",
  customer_led_procurement: "The customer can bring or direct its own generation, such as clean energy, through the utility.",
  load_flexibility: "Curtailment, interruptible service or demand response the customer agrees to.",
  load_factor_threshold: "A minimum ratio of average to peak load to qualify.",
  aggregation_rules: "Whether loads at several sites or affiliates count together toward the threshold.",
  load_forecast_requirement: "The customer must give the utility forecasts of its load.",
  explicit_load_forecast: "A stated forecast, such as a ramp schedule, must be filed.",
  forecast_update_cadence: "Forecasts must be updated on a set schedule.",
  price_premium: "A rate adder above the otherwise applicable rate.",
  study_requirements: "The customer must fund or complete load, interconnection or system-impact studies.",
  load_ramp_period: "A set schedule for reaching full contracted load, with charges phased in.",
  hold_harmless: "Provisions meant to keep other customers from paying for the large load's costs.",
  formulaic_backstop: "A formula that charges the customer if costs shift to other ratepayers.",
  marginal_cost: "Rates set from the incremental or marginal cost of serving the load.",
  no_harm_analysis: "A required showing that serving the load does not raise other customers' costs.",
  resize_reassign: "Terms for reducing, transferring or reassigning contracted capacity.",
  exit_fee: "A charge for leaving the tariff or ending service early.",
  customer_type: "The tariff applies only to a named customer type, such as data centers.",
};
const TARIFF_PARAMETER_GROUP_OF = {
  min_demand_threshold: "established",
  min_contract_duration: "established",
  monthly_demand_charge: "established",
  min_billing_demand: "established",
  min_bill: "established",
  collateral: "established",
  direct_cost_assignment: "established",
  dca_capacity_reservation: "established",
  dca_interconnection: "established",
  dca_generation_capacity: "established",
  dca_network_transmission: "established",
  customer_resource_procurement: "established",
  btm_generation: "established",
  customer_led_procurement: "established",
  load_flexibility: "established",
  load_factor_threshold: "stable",
  aggregation_rules: "stable",
  load_forecast_requirement: "stable",
  explicit_load_forecast: "stable",
  forecast_update_cadence: "stable",
  price_premium: "stable",
  study_requirements: "emerging",
  load_ramp_period: "emerging",
  hold_harmless: "emerging",
  formulaic_backstop: "emerging",
  marginal_cost: "emerging",
  no_harm_analysis: "emerging",
  resize_reassign: "emerging",
  exit_fee: "emerging",
  customer_type: "declining",
};
const TARIFF_PARAMETER_PARENT = {
  dca_capacity_reservation: "direct_cost_assignment",
  dca_interconnection: "direct_cost_assignment",
  dca_generation_capacity: "direct_cost_assignment",
  dca_network_transmission: "direct_cost_assignment",
  btm_generation: "customer_resource_procurement",
  customer_led_procurement: "customer_resource_procurement",
  load_flexibility: "customer_resource_procurement",
  explicit_load_forecast: "load_forecast_requirement",
  forecast_update_cadence: "load_forecast_requirement",
  formulaic_backstop: "hold_harmless",
  marginal_cost: "hold_harmless",
  no_harm_analysis: "hold_harmless",
};
const TARIFF_PARAMETER_LBL_COUNT = {
  min_demand_threshold: 51,
  min_contract_duration: 47,
  monthly_demand_charge: 46,
  min_billing_demand: 39,
  min_bill: 47,
  collateral: 43,
  direct_cost_assignment: 45,
  dca_capacity_reservation: 4,
  dca_interconnection: 38,
  dca_generation_capacity: 28,
  dca_network_transmission: 10,
  customer_resource_procurement: 43,
  btm_generation: 28,
  customer_led_procurement: 25,
  load_flexibility: 27,
  load_factor_threshold: 13,
  aggregation_rules: 20,
  load_forecast_requirement: 12,
  explicit_load_forecast: 10,
  forecast_update_cadence: 11,
  price_premium: 6,
  study_requirements: 33,
  load_ramp_period: 23,
  hold_harmless: 25,
  formulaic_backstop: 11,
  marginal_cost: 19,
  no_harm_analysis: 13,
  resize_reassign: 26,
  exit_fee: 31,
  customer_type: 9,
};
const TARIFF_LBL_SAMPLE_SIZE = 55;


// Mirrors schema.PROJECT_STATUSES (parity-tested).
const STATUS_LABELS = {
  announced: "Announced",
  construction: "Under construction",
  operational: "Operational",
  withdrawn: "Withdrawn",
};

// A withdrawn site stays on the record but is no longer a live project: it
// leaves the investment / jobs / MW totals (#78). It stays in the Pledge
// ratepayer cohort, labelled Withdrawn (owner, 2026-12-18).
function isLiveProject(p) {
  return p.status !== "withdrawn";
}

// v1.13: Delivered-vs-promised vocabulary. Must mirror schema.DELIVERED_STATUSES.
// Frontend test `test_themes_match_frontend.py` enforces parity.
const DELIVERED_STATUSES = ["delivered", "partial", "contested", "shortfall"];
const DELIVERED_LABELS = {
  delivered: "Delivered",
  partial: "Partial",
  contested: "Contested",
  shortfall: "Shortfall",
};
// One-line tooltip explanations of each status — surfaced as the title=
// attribute on the badge.
const DELIVERED_DESCRIPTIONS = {
  delivered: "Independent reporting confirms the commitment was met.",
  partial: "Meaningful progress but short of the stated scope.",
  contested: "Company maintains delivery; another party documents shortfall.",
  shortfall: "Independent reporting documents the commitment was not delivered.",
};

// v1.15: Ratepayer Protection Pledge vocabulary. Must mirror
// schema.RATEPAYER_STATUSES / RATEPAYER_LABELS (parity test enforces it).
const RATEPAYER_STATUSES = ["affirmed", "pledge_only", "contested"];
const RATEPAYER_LABELS = {
  affirmed: "Site-specific commitment",
  pledge_only: "National pledge only",
  contested: "Cost estimate disputed",
};
const RATEPAYER_DESCRIPTIONS = {
  affirmed:
    "Company published a ratepayer / pay-our-own-way commitment for this exact site.",
  pledge_only:
    "Covered by the national pledge signature; no site-specific commitment captured.",
  contested:
    "Published sources disagree about cost allocation. See the cited sources and their geographic scope.",
};

// v1.XX: Per-pledge-principle fulfillment breakdown. Must mirror
// schema.PLEDGE_PRINCIPLES / PLEDGE_PRINCIPLE_STATUSES.
const PLEDGE_PRINCIPLES = [
  "new_generation",
  "delivery_infra",
  "separate_rate",
  "local_jobs",
  "grid_resilience",
];
const PLEDGE_PRINCIPLE_LABELS = {
  new_generation: "Building, bringing, or buying new power supply",
  delivery_infra: "Paying for new power delivery infrastructure upgrades",
  separate_rate:  "Paying whether they use the power or not",
  local_jobs:     "Investing in local job creation and workforce development",
  grid_resilience:"Contributing to electric and community resilience",
};
// VERBATIM commitment text from the White House pledge. The band's own footnote
// tells the reader these are quoted, and the project's editorial rule is
// quote-don't-paraphrase — so these are the source's sentences, not summaries.
//
// They were paraphrases until 2026-07-28, and two of the paraphrases were
// materially wrong in the direction that flatters the pledge:
//   separate_rate  — asserted companies pay "for the power and infrastructure
//                    brought online, used or not". The source body says only
//                    that they will negotiate separate rate structures; the
//                    pay-anyway framing is the section's TITLE, not a
//                    commitment the body makes. We were quoting the headline
//                    back as if it were the text.
//   grid_resilience — dropped the source's "whenever possible" hedge on backup
//                    generation, which made a qualified commitment read as
//                    unconditional.
// Don't re-tighten these into snappier lines. If they need shortening for a
// layout, shorten the LAYOUT — PLEDGE_PRINCIPLE_SHORT already exists for that.
const PLEDGE_PRINCIPLE_DESCRIPTIONS = {
  new_generation:
    "Companies will build, bring, or buy the new generation resources and electricity needed to satisfy their new energy demands, paying the full cost of those resources whether by building, or buying from, new or otherwise additive power plants.",
  delivery_infra:
    "Companies will pay for all new power delivery infrastructure upgrades required to service their data centers, including adequate network upgrade costs to ensure that these expenses are not passed on to the ordinary household.",
  separate_rate:
    "Companies will voluntarily negotiate new, separate rate structures with their utilities and relevant State governments wherever they build data centers.",
  local_jobs:
    "Companies will invest in the local communities in which they build data centers. This includes hiring from within the local community and establishing programs to develop relevant skills.",
  grid_resilience:
    "Companies will coordinate with grid operators to contribute to a more reliable grid and, whenever possible, make available their backup generation resources at times of scarcity to prevent blackouts and power shortages in their communities.",
};
// Short forms for the landing-page meters, where the full label wraps to three
// lines and stops being scannable. Purely presentational — the full label is
// what renders anywhere the commitment is actually being quoted.
const PLEDGE_PRINCIPLE_SHORT = {
  new_generation: "New power supply",
  delivery_infra: "Delivery infrastructure",
  separate_rate: "Pay used or not",
  local_jobs: "Local jobs",
  grid_resilience: "Grid resilience",
};
const PLEDGE_PRINCIPLE_STATUSES = ["met", "partial", "not_met", "unknown"];
const PLEDGE_PRINCIPLE_STATUS_LABELS = {
  met: "Met",
  partial: "Partial / Pledge only",
  not_met: "Not met",
  unknown: "Not assessed",
};
// The eight pledge signatories: seven signed at the White House (2026-03-04),
// QTS signed via the DOE companion track (2026-04-24). Mirrors the
// ratepayer_pledge_signatory=true rows in companies.json; used only as a
// fallback ordering hint — the live truth is read from the company records.
const RATEPAYER_PLEDGE_SIGNATORIES = [
  "amazon",
  "google",
  "meta",
  "microsoft",
  "openai",
  "oracle",
  "qts",
  "xai",
];
const RATEPAYER_PLEDGE_DOE_DATE = "2026-04-24";

// --------------------------------------------------------------------------
// Pledge roster (v2 — the 2026-07-23 expansion)
// --------------------------------------------------------------------------
// Mirrors SIGNATORY_CATEGORIES / SIGNATORY_TRACKS in schema.py; parity is
// asserted by test_signatory_categories_match + test_signatory_tracks_match,
// same drill as THEMES and every other frozen vocabulary here.
const SIGNATORY_CATEGORIES = [
  "hyperscaler",
  "utility",
  "cooperative",
  "developer",
  "governor",
];
const SIGNATORY_CATEGORY_LABELS = {
  hyperscaler: "Hyperscaler / AI company",
  utility: "Utility",
  cooperative: "Cooperative",
  developer: "Data-center developer",
  governor: "Governor",
};
// Short forms for filter chips, where the full label is too wide on mobile.
const SIGNATORY_CATEGORY_SHORT = {
  hyperscaler: "Hyperscalers",
  utility: "Utilities",
  cooperative: "Cooperatives",
  developer: "Developers",
  governor: "Governors",
};
const SIGNATORY_TRACKS = [
  "white-house-2026-03-04",
  "doe-2026-04-24",
  "expansion-2026-07-23",
  "rolling",
];
const SIGNATORY_TRACK_LABELS = {
  "white-house-2026-03-04": "White House, March 4, 2026",
  "doe-2026-04-24": "DOE companion track, April 24, 2026",
  "expansion-2026-07-23": "Expansion, July 23, 2026",
  rolling: "Added to the roster after July 23, 2026",
};
const RATEPAYER_PLEDGE_EXPANSION_DATE = "2026-07-23";

// --------------------------------------------------------------------------
// Aggregate table sort state (v1.17)
// --------------------------------------------------------------------------
// Per-table sort: { key: string, dir: 1 | -1 }
// Default sort is by capex descending (highest investment first).
// 'responses' sorts by total (positive+mixed+negative).
// 'name' / 'state' sorts alphabetically.
const _aggSort = {
  company: { key: "capex", dir: -1 },
  state: { key: "capex", dir: -1 },
  utility: { key: "total", dir: -1 },
};

// Sort orders for the Explorer's project list. Each option is descending —
// the question the dashboard answers is always "where is the most benefit
// concentrated?" so the highest-scoring project belongs at the top.
//
// Composite is the default: equal-weight blend of normalized investment,
// jobs, and claim-count. Single-metric options surface what each axis
// looks like in isolation. Project name is the tie-breaker everywhere so
// sort order is stable on every render.
const SORT_OPTIONS = ["composite", "investment", "jobs", "claims"];
const SORT_LABELS = {
  composite: "Composite (most benefit)",
  investment: "Claimed investment ($)",
  jobs: "Claimed jobs",
  claims: "First-party claims",
};

// --------------------------------------------------------------------------
// State
// --------------------------------------------------------------------------

// Declared here rather than alongside VIEWS because `state` initializes from
// it and is defined first — referencing the VIEWS-adjacent const would hit the
// temporal dead zone. VIEWS resolves DEFAULT_VIEW from this name, so the two
// cannot disagree.
//
// "overview" (v2.1) rather than "ratepayer": the pledge landing band used to
// be always-visible header chrome sitting above the tab bar, which pushed the
// tabs below the fold on load. It is now the Overview tab's own content, so
// it needs to be the default view to keep behaving as the front door.
const DEFAULT_VIEW_NAME = "overview";

const state = {
  companies: [],
  claims: [],
  projects: [],
  responses: [],
  moratoriums: [],
  tariffs: [],
  policies: [],
  signatories: [],
  coverage: {},
  coverageTotals: null,
  home: null,
  coverageLoaded: false,
  rosterAsOf: null,
  rosterCountsStated: {},
  rosterDriftNote: null,
  signatoriesById: new Map(),
  signatoryByCompany: new Map(),
  governorByState: new Map(),
  signatoryByUtilityAlias: new Map(),
  themeRecommendations: {},
  responsesByProject: new Map(),
  claimsByProject: new Map(),
  projectsById: new Map(),
  companiesBySlug: new Map(),
  // Companies > Commitments: which theme's quotes are showing, and whether
  // they are narrowed to one operator.
  quoteTheme: null,
  quoteFocusCompany: null,
  // Sites > Contested paging: how many cards are showing, and the filter
  // combination they were paged under.
  contestedShown: 0,
  contestedPageKey: null,
  projectMoratoriums: new Map(),
  activeView: DEFAULT_VIEW_NAME,
  draftKind: "county",
  selectedCompanySlug: null,
  explorerFilters: {
    q: "",
    company: "",
    status: "",
    stance: "",
    state: "",
    theme: "",
    constituency: "",
  },
  explorerSort: "composite",
  selectedProjectId: null,
  pendingProjectId: null,
  // Sites list cards rendered on phones (SITES_PAGE; #79).
  sitesShown: 20,
  explorerLoaded: false,
  ratepayerLoaded: false,
  signatoriesLoaded: false,
  responsesLoaded: false,
  moratoriumsLoaded: false,
  tariffsLoaded: false,
  rateCases: [],
  rateCasesLoaded: false,
  aggregateLoaded: false,
  leafletLoaded: false,
  map: null,
  markers: new Map(),
  _moratoriumReturnFocus: null,
};

// Default Explorer filter shape — single source of truth for init + reset so
// the six dimensions stay in sync everywhere.
const EMPTY_EXPLORER_FILTERS = {
  q: "",
  company: "",
  status: "",
  stance: "",
  state: "",
  theme: "",
  constituency: "",
};

// --------------------------------------------------------------------------
// Boot
// --------------------------------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
  applyStoredTheme();
  wireThemeToggle();
  readFiltersFromUrl();
  // Sub-tab strips are static markup on five views; wire them before any view
  // renders. (v5 shipped with this only reached via the Pledge renderer, so
  // the new strips switched by URL but ignored clicks.)
  wireSectionNavigation();
  wireSubtabs();
  wireBtn("policy-heat-abroad", () => openWorldPrinciple("heat_reuse"));
  wireBtn("mor-retry", () => loadMoratoriumPane(_activeSubtab.mor));
  wireBtn("policy-retry", () => activateView("policies"));
  wireCivic();
  wireTabs();
  // Referrers omit fragments. Save the exact tab, filters and open record
  // for the blueprint's Back link without adding them to its share URL.
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.('a[href="community-benefits.html"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const label = document.getElementById(VIEWS.find(v => v.name === state.activeView).tab).textContent.trim();
    try {
      sessionStorage.setItem("dcb-plans-entry", JSON.stringify({url: location.href, label}));
    } catch { /* Back to Home still works when storage is unavailable. */ }
  });
  // The Home "Explore the record" cards and the milestones link are static
  // markup, so they wire once on boot; the stat tiles are re-rendered from
  // data and re-wire themselves.
  wirePledgeTargets(document.getElementById("view-overview"));
  wireStatePanel();
  // Companies is the only landing that needs claims for first paint.
  const bootData =
    state.activeView === "comparison" ? ensureComparisonData() : ensureCompanyData();
  // Each view loads its own data; speculative downloads compete with the
  // active view on slow connections and build hidden DOM readers have not opened.
  bootData
    .catch((err) => {
      console.error("Failed to load comparison data:", err);
      const meta = document.getElementById("meta");
      const retry = el("button", "btn-ghost", "Retry");
      retry.type = "button";
      retry.addEventListener("click", () => location.reload());
      meta.replaceChildren("Couldn't load site data. ", retry);
    });
});

// --------------------------------------------------------------------------
// Theme
// --------------------------------------------------------------------------

function applyStoredTheme() {
  const stored = localStorage.getItem("dcb-theme");
  if (stored === "dark" || stored === "light") {
    document.documentElement.setAttribute("data-theme", stored);
  } else if (
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
}

function wireThemeToggle() {
  const btn = document.getElementById("theme-toggle");
  btn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    setMapTiles();
    localStorage.setItem("dcb-theme", next);
  });
}

// --------------------------------------------------------------------------
// Tabs
// --------------------------------------------------------------------------

// Every view, each backed by a tab button + a <section>. The hash maps 1:1 to
// the view name. Iterate this table everywhere so adding a view stays a
// one-line change.
//
// Overview is the default landing view as of v2.1 (DEFAULT_VIEW_NAME), not
// Comparison, and not Ratepayer either.
// The pledge became the organizing frame for the whole "who pays for data
// center power" question, so it is the front door — but as of v2.1 it lives in
// its own Overview tab rather than as header chrome above the tab bar (see
// DEFAULT_VIEW_NAME). Comparison keeps its full behaviour one click away and
// has an explicit `#comparison` hash — it had been the bare-root view before
// v2, and demoting it without giving it a hash would have left it un-linkable.
// Tab order (owner-directed 2026-10-08): the pledge, then the local rules
// (frameworks, agreements, moratoriums, tariffs), then companies and sites.
const VIEWS = [
  { name: "updates", tab: "tab-updates", section: "view-updates", hash: "#updates" },
  { name: "overview", tab: "tab-overview", section: "view-overview", hash: "#overview" },
  { name: "ratepayer", tab: "tab-ratepayer", section: "view-ratepayer", hash: "#ratepayer" },
  { name: "moratoriums", tab: "tab-moratoriums", section: "view-moratoriums", hash: "#moratoriums" },
  { name: "policies", tab: "tab-policies", section: "view-policies", hash: "#policies" },
  { name: "benefits", tab: "tab-benefits", section: "view-benefits", hash: "#benefits" },
  { name: "tariffs", tab: "tab-tariffs", section: "view-tariffs", hash: "#tariffs" },
  { name: "elections", tab: "tab-elections", section: "view-elections", hash: "#elections" },
  { name: "comparison", tab: "tab-comparison", section: "view-comparison", hash: "#comparison" },
  { name: "explorer", tab: "tab-explorer", section: "view-explorer", hash: "#explorer" },
  { name: "world", tab: "tab-world", section: "view-world", hash: "#world" },
];

// Government actions (2026-11-30): one primary destination for the five
// views that record what governments did. Its areas ride in the section
// navigation of whichever of them is open.
const GOV_VIEWS = ["moratoriums", "policies", "benefits", "tariffs", "elections"];

// Which government acted. A record's own field decides: a moratorium's
// jurisdiction_type, a policy's scope, a rate case's jurisdiction_level.
// Tariffs are state utility-commission schedules. Company plans have no level.
const GOV_LEVELS = { federal: "Federal", state: "State", local: "Local", tribal: "Tribal" };
function govLevel(kind, r) {
  const by = { federal: "federal", state: "state", county: "local", city: "local", tribal: "tribal" };
  if (kind === "moratorium") return by[r.jurisdiction_type] || "";
  if (kind === "policy") return by[r.scope] || "";
  if (kind === "tariff") return isFederalTariff(r) ? "federal" : "state";
  if (kind === "rate_case") return by[r.jurisdiction_level] || "";
  return "";
}
function govLevelMatch(kind, r) {
  return !state.govLevel || govLevel(kind, r) === state.govLevel;
}
function setGovLevel(level) {
  state.govLevel = GOV_LEVELS[level] ? level : "";
  // Areas already rendered at the old level re-render when next opened:
  // their payloads are cached, so loading them again draws nothing.
  state.govStale = new Set(GOV_VIEWS.filter((v) => v !== state.activeView));
  for (const btn of document.querySelectorAll("#gov-level button")) {
    btn.setAttribute("aria-pressed", String((btn.dataset.level || "") === state.govLevel));
  }
  rerenderGovView();
}
function rerenderGovView() {
  const v = state.activeView;
  try {
    if (v === "moratoriums" && state.moratoriums) renderMoratoriumsView();
    else if (v === "policies" && state.policies) renderPoliciesTable();
    else if (v === "benefits" && state.policies) renderAgreementsView();
    else if (v === "tariffs") { if (state.tariffs) renderTariffsTable(); if (state.rateCases) renderRateCases(); }
    else if (v === "elections") _electionsView?.setLevel?.(state.govLevel);
  } catch (err) {
    console.error("Could not apply the level filter:", err);
  }
}

const DEFAULT_VIEW =
  VIEWS.find((v) => v.name === DEFAULT_VIEW_NAME) || VIEWS[0];

// #state/TX deep-links straight to a state panel over the Ratepayer view.
const STATE_DEEP_LINK = /^#state\/[A-Za-z]{2}$/;
const ELECTION_DEEP_LINK = /^#elections\/([a-z0-9-]+)$/;
// #country/IE opens a country page inside the International view.
const COUNTRY_DEEP_LINK = /^#country\/[A-Za-z]{2}(\/[A-Za-z0-9._-]+)?$/;

// Scroll a tab button into the visible portion of the tabbar. Called both
// synchronously (on tab click) and deferred (on page-load) so the active tab
// is always visible on mobile where the bar overflows horizontally.
function scrollTabIntoView(tabEl) {
  const bar = tabEl.closest(".tabbar");
  if (!bar) return;
  const tab = tabEl.closest(".nav-item") || tabEl;
  const rect = tab.getBoundingClientRect(), bounds = bar.getBoundingClientRect();
  if (rect.left < bounds.left) bar.scrollLeft += rect.left - bounds.left - 8;
  else if (rect.right > bounds.right) bar.scrollLeft += rect.right - bounds.right + 8;
}

function wireTabs() {
  document.getElementById("tab-government").addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    if (!GOV_VIEWS.includes(state.activeView)) activateView(state.lastGovView || GOV_VIEWS[0]);
  });
  for (const v of VIEWS) {
    document
      .getElementById(v.tab)
      .addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault(); activateView(v.name);
      });
  }
  if (!window._dcbPopWired) {
    window._dcbPopWired = true;
    window.addEventListener("popstate", routeFromLocation);
  }

  // Allow URL hash to deep-link to a non-default view on load. Also activate
  // the Explorer when filter query params are present (even without the
  // #explorer hash) so a deep-linked filtered Explorer round-trips.
  // #aggregate was retired when its tables moved into Companies / Sites /
  // The Pledge; old links land on Companies rather than the default view.
  if (window.location.hash === "#aggregate") {
    history.replaceState(null, "", "#comparison");
  }
  routeFromLocation({ boot: true });
  state._booted = true;
}

// Route to whatever the URL names: on boot, and on Back/Forward (#72).
// While routing, nothing may push or rewrite history on its own: closing a
// modal or syncing a view's URL would overwrite the entry Back just landed on.
function routeFromLocation({ boot = false } = {}) {
  state.navGen = (state.navGen || 0) + 1;
  state._routing = true;
  try {
    _routeFromLocation(boot);
  } finally {
    state._routing = false;
  }
}

// Hashes from before the Policy tab merged Moratoriums and Frameworks
// (2026-11-09). Old links and history entries land on the same pane.
const LEGACY_HASHES = {
  "#policies/pauses": "#moratoriums",
  "#moratoriums/directory": "#moratoriums",
  "#policies/map": "#moratoriums/map",
  "#policies/trends": "#moratoriums/trends",
  "#policies/directory": "#policies/rules",
  // Agreements, Plans and Compare became the Community benefits tab
  // (2026-11-23).
  "#policies/drafts": "#benefits/drafts",
  "#policies/evidence": "#benefits/evidence",
  "#agreements": "#benefits",
  "#policies/agreements": "#benefits",
  "#compare": "#benefits/compare",
  ...Object.fromEntries(["strongest", "all", "features", "drafts", "evidence"].flatMap(k => [
    [`#agreements/${k}`, k === "strongest" ? "#benefits" : `#benefits/${k}`],
    [`#policies/agreements/${k}`, k === "strongest" ? "#benefits" : `#benefits/${k}`],
  ])),

};

// v7 record deep links: one URL per record, e.g. #moratorium/<id>. Each
// prefix names the view that owns the record and how to open it. The test
// derives the expected prefixes from RECORD_KINDS, so a new kind needs a row.
// `site` and `policy` hand off to their existing query-param routes
// (?project= / ?policy=), which already restore filters and Back/Forward.
const RECORD_ROUTES = {
  moratorium: { kind: "moratorium", view: "moratoriums" },
  tariff: { kind: "tariff", view: "tariffs", subtab: ["tar", "tariffs"] },
  ratecase: { kind: "rate_case", view: "tariffs", subtab: ["tar", "ratecases"] },
  policy: { kind: "policy", view: "policies" },
  site: { kind: "project", view: "explorer" },
  company: { kind: "company", view: "comparison", subtab: ["co", "profiles"] },
  election: { kind: "election", view: "elections" },
};
const RECORD_PREFIX_BY_KIND = Object.fromEntries(
  Object.entries(RECORD_ROUTES).map(([prefix, r]) => [r.kind, prefix]));
const RECORD_DEEP_LINK = /^#(moratorium|tariff|ratecase|policy|site|company)\/([A-Za-z0-9._-]+)$/;

// The canonical URL for a record, for links and "Copy link". Elections keep
// their older #elections/<id> form.
function recordHref(kind, id) {
  if (kind === "election") return `#elections/${id}`;
  const prefix = RECORD_PREFIX_BY_KIND[kind];
  return prefix ? `#${prefix}/${encodeURIComponent(id)}` : "#";
}

// Opening a record's panel puts its URL in the address bar; closing it puts
// back the URL it replaced. replaceState only: the record is a view of the
// current entry, and a popstate must not be overwritten mid-route (#72).
function setRecordUrl(kind, id) {
  const hash = recordHref(kind, id);
  if (window.location.hash === hash) return;
  if (!RECORD_DEEP_LINK.test(window.location.hash)) {
    state._recordReturnUrl = window.location.pathname + window.location.search + window.location.hash;
  }
  history.replaceState(null, "", window.location.pathname + window.location.search + hash);
}

function clearRecordUrl(kind) {
  if (state._routing) return;
  const prefix = RECORD_PREFIX_BY_KIND[kind];
  if (!window.location.hash.startsWith(`#${prefix}/`)) return;
  const back = state._recordReturnUrl;
  state._recordReturnUrl = null;
  const view = VIEWS.find((v) => v.name === state.activeView);
  history.replaceState(null, "", back || window.location.pathname + (view ? view.hash : ""));
}

// links.json: the derived graph of every typed link, both directions.
let _linksPromise = null;
function loadLinksData() {
  if (!_linksPromise) {
    _linksPromise = fetchJson("data/links.json")
      .then((d) => (state.links = d.links || {}))
      .catch((err) => {
        _linksPromise = null;
        throw err;
      });
  }
  return _linksPromise;
}

const RECORD_KIND_LABELS = {
  policy: "Policy",
  moratorium: "Moratorium",
  tariff: "Tariff",
  rate_case: "Rate case",
  project: "Site",
  company: "Company",
  election: "Election",
};

// A readable name for a linked record from whatever payload is loaded; the
// id, de-slugged, when it isn't (never a bare code).
function recordLabel(kind, id) {
  const find = (arr) => (arr || []).find((x) => x.id === id);
  let r;
  if (kind === "policy") r = find(state.policies) && find(state.policies).title;
  else if (kind === "moratorium") {
    const m = find(state.moratoriums);
    r = m && `${m.jurisdiction}${m.state_code ? `, ${m.state_code}` : ""}`;
  } else if (kind === "tariff") {
    const t = find(state.tariffs);
    r = t && `${t.utility}: ${t.tariff_name}`;
  } else if (kind === "rate_case") r = find(state.rateCases) && find(state.rateCases).title;
  else if (kind === "project") r = find(state.projects) && find(state.projects).name;
  else if (kind === "company") r = state.companiesBySlug && state.companiesBySlug.get(id)?.name;
  if (r) return r;
  const words = id.replace(/[-_]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// Fill a panel's "Related" section from links.json. Each entry is a real
// link to the record's own URL, so it can be opened, copied or shared.
function renderRelatedRecords(sectionId, kind, id) {
  const section = document.getElementById(sectionId);
  const list = document.getElementById(`${sectionId}-list`);
  if (!section || !list) return;
  const draw = () => {
    const edges = (state.links || {})[`${kind}:${id}`] || [];
    list.replaceChildren(...edges.map((e) => {
      const li = el("li", "related-item");
      const rel = e.relation === "related" ? RECORD_KIND_LABELS[e.kind] : `${RELATION_LABELS[e.relation]} · ${RECORD_KIND_LABELS[e.kind].toLowerCase()}`;
      li.append(el("span", "related-kind", rel));
      const a = el("a", "related-link", recordLabel(e.kind, e.id));
      a.href = recordHref(e.kind, e.id);
      li.append(a);
      if (e.note) li.append(el("span", "related-note", e.note));
      return li;
    }));
    section.hidden = edges.length === 0;
  };
  if (state.links) draw();
  else {
    section.hidden = true;
    loadLinksData().then(draw).catch((err) => console.error("Failed to load links:", err));
  }
}

function setPermalink(elId, kind, id) {
  const a = document.getElementById(elId);
  if (!a) return;
  a.href = recordHref(kind, id);
}

async function openRecordRoute(prefix, rawId) {
  const route = RECORD_ROUTES[prefix];
  const id = decodeURIComponent(rawId);
  const routeGeneration = state.navGen;
  const activateRoute = (view) => {
    const routing = state._routing;
    state._routing = true;
    try { activateView(view); } finally { state._routing = routing; }
  };
  // A non-US site or policy lives in international.json; its home is the
  // country page, not the US Sites or Policy tab (Codex review of #137).
  if (["site", "policy", "moratorium", "ratecase"].includes(prefix)) {
    const gen0 = state.navGen;
    try {
      const usList = prefix === "site" ? (await loadProjectData(), state.projects)
        : prefix === "policy" ? (await loadPoliciesData(), state.policies)
        : prefix === "moratorium" ? (await loadMoratoriumsData(), state.moratoriums)
        : (await loadTariffsData(), state.rateCases);
      if (!(usList || []).some((x) => x.id === id)) {
        const intl = await loadInternationalData();
        const pool = { site: intl.projects, policy: intl.policies, moratorium: intl.moratoriums, ratecase: intl.rate_cases }[prefix];
        const rec = (pool || []).find((x) => x.id === id);
        if (rec && state.navGen === gen0) {
          setActiveSubtab("world", "countries");
          activateRoute("world");
          openCountry(rec.country, { focusId: id });
          return;
        }
      }
    } catch (err) {
      console.error(`Could not resolve ${prefix} ${id}:`, err);
    }
  }
  if (state.navGen !== routeGeneration) return;
  if (prefix === "site") {
    history.replaceState(null, "", `${window.location.pathname}?project=${encodeURIComponent(id)}#explorer`);
    readFiltersFromUrl();
    activateRoute("explorer");
    return;
  }
  if (prefix === "policy") {
    history.replaceState(null, "", `${window.location.pathname}?policy=${encodeURIComponent(id)}#policies/rules`);
    setActiveSubtab("pol", "rules");
    activateRoute("policies");
    return;
  }
  if (route.subtab) setActiveSubtab(route.subtab[0], route.subtab[1]);
  activateRoute(route.view);
  const gen = state.navGen;
  try {
    if (prefix === "moratorium") {
      await loadMoratoriumsData();
      const m = (state.moratoriums || []).find((x) => x.id === id);
      if (m && state.navGen === gen) showMoratoriumDetail(m);
    } else if (prefix === "tariff") {
      await loadTariffsData();
      const t = (state.tariffs || []).find((x) => x.id === id);
      if (t && state.navGen === gen) showTariffDetail(t);
    } else if (prefix === "ratecase") {
      openRateCase(id);
    } else if (prefix === "company") {
      await ensureCompanyData();
      if (state.navGen === gen && state.companiesBySlug.get(id)) selectCompany(id);
    }
  } catch (err) {
    console.error(`Could not open ${prefix} ${id}:`, err);
  }
}

function _routeFromLocation(boot) {
  // A link names a record or a pane, never a level: show every level.
  if (state.govLevel) setGovLevel("");
  const legacy = LEGACY_HASHES[window.location.hash];
  if (legacy) history.replaceState(null, "", window.location.pathname + window.location.search + legacy);
  const params = new URLSearchParams(window.location.search);
  if (!ELECTION_DEEP_LINK.test(window.location.hash)) _pendingElectionId = null;
  if (!boot) {
    // Back/Forward closes whatever overlay is open: the entry being restored
    // did not have it (a policy record entry reopens it below).
    closePolicyDetail();
    closeMoratoriumDetail();
    closeTariffDetail();
    closeStatePanel();
    if (!COUNTRY_DEEP_LINK.test(window.location.hash)) closeCountry({ restoreFocus: window.location.hash === "#world" });
    // Restore the Sites filters this entry was saved with, not whatever was
    // typed later.
    state.explorerFilters = { ...EMPTY_EXPLORER_FILTERS };
    state.pendingProjectId = null;
    // Drop the open project too, or writeFiltersToUrl would prefer it over
    // the restored entry's ?project= (Codex review of #77).
    state.selectedProjectId = null;
    const detail = document.getElementById("project-detail");
    if (detail) detail.hidden = true;
    readFiltersFromUrl();
    if (state.explorerLoaded) syncExplorerFilterUIToState();
  }
  // Ask the URL, not state: after Back, state could hold later filters.
  const explorerParams =
    URL_FILTER_KEYS.some((k) => params.get(k)) || Boolean(params.get("project"));
  const recordLink = RECORD_DEEP_LINK.exec(window.location.hash);
  const fromHash = VIEWS.find((v) => v.hash && v.hash === window.location.hash);
  // Read the sub-key BEFORE activating: activateView rewrites the hash.
  const sub = parseSubtabHash(window.location.hash);
  if (recordLink) {
    openRecordRoute(recordLink[1], recordLink[2]);
  } else if (sub) {
    if (sub.agreement === "drafts") {
      state.draftKind = params.get("p-draft") === "state" ? "state" : "county";
      const select = document.getElementById("draft-plan-kind");
      if (select && select.value !== state.draftKind) {
        select.value = state.draftKind;
        select.dispatchEvent(new Event("change"));
      }
    }
    // The BAAJA pane is chosen before the view opens so only it loads.
    if (sub.group === "pb") _activeSubtab.pb = sub.key;
    activateView(sub.view);
    if (sub.group === "ben" && sub.key === "agreements") setActiveSubtab("cba", sub.agreement || SUBTAB_GROUPS.cba[0]);
    setActiveSubtab(sub.group, sub.key);
  } else if (fromHash) {
    const group = VIEW_SUBTAB_GROUP[fromHash.name];
    // A bare #benefits is the default agreements pane, not whichever inner
    // pane the reader last opened (Codex on #150).
    if (fromHash.name === "benefits") setActiveSubtab("cba", SUBTAB_GROUPS.cba[0]);
    if (group) setActiveSubtab(group, SUBTAB_GROUPS[group][0]);
    activateView(fromHash.name);
  } else if (explorerParams) {
    activateView("explorer");
  } else if (COUNTRY_DEEP_LINK.test(window.location.hash)) {
    // Read the code BEFORE activating: activateView rewrites the hash.
    const [code, focusId] = window.location.hash.slice("#country/".length).split("/");
    setActiveSubtab("world", "countries");
    activateView("world");
    openCountry(code.toUpperCase(), { focusId: focusId ? decodeURIComponent(focusId) : null });
  } else if (ELECTION_DEEP_LINK.test(window.location.hash)) {
    const id = ELECTION_DEEP_LINK.exec(window.location.hash)[1];
    _pendingElectionId = id;
    activateView("elections");
    history.replaceState(null, "", `${window.location.pathname}#elections/${id}`);
  } else if (STATE_DEEP_LINK.test(window.location.hash)) {
    // #state/TX — open the Ratepayer view, then the panel on top of it.
    // Read the code BEFORE activating: activateView rewrites the hash to
    // "#ratepayer", so reading it afterwards yields "yer" instead of "TX".
    const code = window.location.hash.slice("#state/".length).toUpperCase();
    _activeSubtab.pb = "pledge";
    activateView("ratepayer");
    setActiveSubtab("pb", "pledge");
    openStatePanel(code);
  } else {
    // No hash and no filters: land on the pledge, not on whatever section
    // happens to be first in the DOM.
    activateView(DEFAULT_VIEW.name);
  }
  if (!boot && state.activeView === "explorer" && state.explorerLoaded) {
    refreshProjectListSelection();
    refreshExplorer();
    if (state.pendingProjectId) {
      const pid = state.pendingProjectId;
      state.pendingProjectId = null;
      selectProject(pid);
    }
  }
  // A Frameworks entry restores its own filters and open record.
  if (!boot && state.activeView === "policies" && state._policyUrlApplied) {
    // Fresh read: a #policy/<id> route rewrote the query after `params`.
    const params = new URLSearchParams(window.location.search);
    setPolicyControlsFrom(params);
    renderPoliciesTable();
    const pid = params.get("policy");
    const pol = pid && (state.policies || []).find((x) => x.id === pid);
    if (pol) showPolicyDetail(pol);
  }
}

// Return focus after a modal closes. The opener can be gone from view (a
// Home feed button once its record opened another tab); then focus the
// active view's tab rather than dropping to <body>.
function returnFocus(el) {
  if (el && typeof el.focus === "function" && el.offsetParent !== null) {
    el.focus();
    return;
  }
  const v = VIEWS.find((x) => x.name === state.activeView);
  const tab = v && document.getElementById(v.tab);
  if (tab) tab.focus();
}

const URL_FILTER_KEYS = [
  "q",
  "company",
  "state",
  "status",
  "stance",
  "theme",
  "constituency",
];

// Parse window.location.search into state.explorerFilters + pendingProjectId.
// Called once on boot, before any render, so the Explorer paints with the
// URL-encoded filters already applied. Unknown keys are ignored.
function readFiltersFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    for (const k of URL_FILTER_KEYS) {
      const v = params.get(k);
      if (v) state.explorerFilters[k] = v;
    }
    const pid = params.get("project");
    if (pid) state.pendingProjectId = pid;
  } catch (err) {
    console.warn("Could not parse URL filter state:", err);
  }
}

// Serialize Explorer filters + open project back to the URL via
// history.replaceState (not pushState — no new history entry per change).
// Keeps the #explorer hash while the Explorer is active so deep-links
// round-trip cleanly. Only writes when the Explorer is the active view, so
// it doesn't clobber the #ratepayer hash.
function writeFiltersToUrl() {
  if (state.activeView !== "explorer") return;
  try {
    const params = new URLSearchParams();
    const f = state.explorerFilters;
    for (const k of URL_FILTER_KEYS) {
      if (f[k]) params.set(k, f[k]);
    }
    const pid = state.selectedProjectId || state.pendingProjectId;
    if (pid) params.set("project", pid);
    const qs = params.toString();
    const sub = _activeSubtab.sites;
    const hash = sub && sub !== SUBTAB_GROUPS.sites[0] ? `#explorer/${sub}` : "#explorer";
    const url = window.location.pathname + (qs ? "?" + qs : "") + hash;
    history.replaceState(null, "", url);
  } catch (err) {
    console.warn("Could not write URL filter state:", err);
  }
}

function activateView(name) {
  const target = VIEWS.find((v) => v.name === name) || DEFAULT_VIEW;
  if (state._booted && !state._routing) window.scrollTo(0, 0);
  if (!state._routing) _pendingElectionId = null;
  // Every user-driven view change (tab, Home card, cross-link) gets its own
  // history entry so Back returns to where the reader was (#72). Boot and
  // Back/Forward routing must not push. The URL is rewritten below.
  if (state._booted && !state._routing && state.activeView !== target.name) {
    history.pushState(null, "", window.location.href);
  }
  // A country page belongs to one visit to the International tab; leaving
  // (or re-entering by its tab) shows the list again.
  if (!state._routing && (target.name !== state.activeView || state.openCountry)) closeCountry({ restoreFocus: target.name === "world" });
  state.activeView = target.name;
  const inGov = GOV_VIEWS.includes(target.name);
  if (inGov) state.lastGovView = target.name;
  if (inGov && state.govStale?.delete(target.name)) rerenderGovView();
  // Only moratoriums carry a tribal level, so Tribal is offered there alone;
  // leaving with it selected returns the filter to All.
  const tribalBtn = document.querySelector('#gov-level button[data-level="tribal"]');
  if (tribalBtn) {
    tribalBtn.hidden = target.name !== "moratoriums";
    if (tribalBtn.hidden && state.govLevel === "tribal") setGovLevel("");
  }
  const govTab = document.getElementById("tab-government");
  if (inGov) govTab.setAttribute("aria-current", "page");
  else govTab.removeAttribute("aria-current");
  govTab.href = `#${state.lastGovView || GOV_VIEWS[0]}`;
  syncSectionNavigation();
  state.navGen = (state.navGen || 0) + 1;

  for (const v of VIEWS) {
    const isActive = v.name === target.name;
    const tabEl = document.getElementById(v.tab);
    if (isActive) tabEl.setAttribute("aria-current", "page");
    else tabEl.removeAttribute("aria-current");
    document.getElementById(v.section).hidden = !isActive;
    // Scroll the active tab into view within the tabbar (important on mobile
    // where the bar overflows horizontally). scrollIntoView scrolls the page;
    // instead manually adjust the tabbar container's scrollLeft.
    // Use a helper so it can be called both immediately (tab click) and
    // deferred (page-load, when layout isn't ready yet during DOMContentLoaded).
    if (isActive) {
      const navTab = GOV_VIEWS.includes(v.name) ? govTab : tabEl;
      scrollTabIntoView(navTab);
      setTimeout(() => scrollTabIntoView(navTab), 0);
      // Deferred pass covers page-load: offsetLeft is often 0 during the
      // first synchronous DOMContentLoaded run; a macrotask fires after paint.
      setTimeout(() => scrollTabIntoView(tabEl), 0);
    }
  }

  // Again now the area carries aria-current, so its row can scroll to it.
  syncSectionNavigation();

  // A Home ledger link or cross-link leaves focus inside the view that was
  // just hidden, so it falls to <body> and a screen reader says nothing. Move
  // it to the new view's heading. Tab clicks keep focus on the (visible) tab.
  if (state._booted && !state._routing) {
    const active = document.activeElement;
    if (!active || active === document.body || active.closest("[hidden]")) {
      const section = document.getElementById(target.section);
      const heading = section?.querySelector("h1, h2");
      if (heading) {
        if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
  }

  // The totals tables (formerly the "By State & Company" tab) live in the
  // views that own their question: per company on Companies, per state on
  // Sites, per signatory category and per utility on The Pledge.
  if (target.name === "comparison" && _activeSubtab.co === "plans") {
    loadPoliciesData().then(renderCompanyPlans).catch((err) => console.error("Could not load company plans:", err));
  }
  if (target.name === "comparison") {
    ensureComparisonData().catch((err) => console.error("Failed to load claims:", err));
    // Small and lazy: only so company cards can count sites abroad.
    loadInternationalData().then(renderCompanyCards).catch((err) => console.error("Failed to load international data:", err));
  }
  if (target.name === "ratepayer" && _activeSubtab.pb !== "baaja") {
    loadHomeData().then(renderPledgeStatus).catch((err) => console.error("Failed to load pledge status:", err));
  }
  if (["comparison", "explorer"].includes(target.name) || (target.name === "ratepayer" && _activeSubtab.pb !== "baaja")) {
    loadAggregateView().catch((err) => {
      console.error("Failed to load totals tables:", err);
    });
  }

  // Keep the URL in sync so views are deep-linkable / back-button friendly.
  // The Explorer serializes its full filter state (via writeFiltersToUrl);
  // the other views use a bare hash and drop any stale query string.
  if (target.name === "explorer") {
    writeFiltersToUrl();
  } else if (target.name === "policies") {
    writePolicyUrl();
  } else if (target.name === "benefits") {
    writeBenefitsUrl();
  } else if (VIEW_SUBTAB_GROUP[target.name]) {
    syncSubtabHash(VIEW_SUBTAB_GROUP[target.name]);
    const sub = _activeSubtab[VIEW_SUBTAB_GROUP[target.name]];
    if (!sub || sub === SUBTAB_GROUPS[VIEW_SUBTAB_GROUP[target.name]][0]) {
      history.replaceState(null, "", window.location.pathname + target.hash);
    }
  } else if (target.name === "overview") {
    const params = new URLSearchParams(location.search);
    const allowed = ["find", "kind", "place", "browse"];
    for (const key of [...params.keys()]) if (!allowed.includes(key)) params.delete(key);
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : "") + target.hash);
  } else if (target.hash) {
    // pathname + hash: a bare "#x" keeps the query string, which leaked the
    // Sites and policy params into every other view's URL.
    history.replaceState(null, "", window.location.pathname + target.hash);
  } else if (window.location.hash || window.location.search) {
    history.replaceState(null, "", window.location.pathname);
  }

  // The Explorer and Ratepayer views both need the projects/responses payload.
  // Overview needs the same payload (projects + signatories + coverage) for
  // its stat tiles / coverage bar / meters / state strip, so it shares the
  // Ratepayer loader rather than duplicating the fetch-and-index logic.
  if (target.name === "explorer" && !state.explorerLoaded) {
    loadExplorerData().catch((err) => {
      console.error("Failed to load explorer data:", err);
      document.getElementById("explorer-meta").textContent =
        "Failed to load projects.";
    });
  } else if (target.name === "benefits") {
    loadBenefitsPane(_activeSubtab.ben || SUBTAB_GROUPS.ben[0]);
  } else if (target.name === "updates") {
    civicRenderUpdates();
  } else if (target.name === "overview") {
    civicReadParams();
    civicRenderSearch();
    loadHomeData()
      .then(renderHome)
      .catch((err) => {
        console.error("Failed to load home digest:", err);
        const ol = document.getElementById("home-latest-list");
        if (ol) ol.replaceChildren(el("li", "muted", "Couldn't load the latest records."));
      });
  } else if (target.name === "ratepayer") {
    if (_activeSubtab.pb === "baaja") loadBaajaPane();
    else loadRatepayerView().then(() => clearViewLoadError("ratepayer")).catch((err) => {
      console.error("Failed to load ratepayer view:", err);
      showViewLoadError("ratepayer");
    });
  } else if (target.name === "elections") {
    loadElectionsData().catch((err) => console.error("Failed to load elections:", err));
  } else if (target.name === "tariffs") {
    loadTariffsData().then(() => clearViewLoadError("tariffs")).catch((err) => {
      console.error("Failed to load tariffs data:", err);
      showViewLoadError("tariffs");
    });
  } else if (target.name === "world") {
    // Cards name operators via companiesBySlug; on a cold #country/XX load
    // companies.json may land after international.json (Sonnet review, #84).
    // Operator names are supplementary (cards fall back to the slug), so a
    // failed companies.json must not blank the tab (Codex review, #84).
    Promise.all([loadInternationalData(), ensureCompanyData().catch((err) => console.error("Company names unavailable:", err))])
      .then(renderWorld)
      .catch((err) => {
        console.error("Failed to load international data:", err);
        document.getElementById("world-error").hidden = false;
        wireBtn("world-retry", () => activateView("world"));
      });
  } else if (target.name === "moratoriums") {
    loadMoratoriumPane(_activeSubtab.mor);
  } else if (target.name === "policies") {
    loadPoliciesData().then(() => {
      policyErrors.delete("rules");
      if (state.activeView === "policies") renderPoliciesView();
      showPolicyLoadError();
    }).catch((err) => {
      console.error("Failed to load policies:", err);
      policyErrors.add("rules");
      showPolicyLoadError();
    });
    loadPolicyPane(_activeSubtab.pol);

  }
}

// --------------------------------------------------------------------------
// Data loading
// --------------------------------------------------------------------------

// v5 (2026-10-08): companies and claims are two tiers now. companies.json
// (8 KB) is first paint everywhere; claims.json (48 KB) is first paint only
// on Companies, and on every other landing it is fetched after the view has
// rendered -- Home never shows a claim, and carrying it put first paint at
// 258 KB against the 250 KB budget once the v5 views landed. Same deferred
// tier responses.json already uses.
// A memoized loader keeps its promise so callers share one fetch, but a
// rejected promise must not be kept: one network blip would break the view
// until reload. Every loader stores retryable(promise, clear).
// Smooth scrolling unless the reader asked the OS for reduced motion.
function scrollBehavior() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function retryable(promise, clear) {
  return promise.catch((error) => { clear(); throw error; });
}

let _companyDataPromise = null;
function ensureCompanyData() {
  if (!_companyDataPromise) {
    _companyDataPromise = retryable((async () => {
      const companies = await fetchJson("data/companies.json");
      // Every company resolves by slug; the US views list only US-tracked
      // ones (v6: operators tracked only abroad are international_only).
      state.allCompanies = companies.companies;
      state.companies = companies.companies.filter((c) => !c.international_only);
      state.companiesBySlug = new Map(state.allCompanies.map((c) => [c.slug, c]));
      updateDraftBanner(companies.generated_at);
    })(), () => { _companyDataPromise = null; });
  }
  return _companyDataPromise;
}

let _fieldEvidencePromise = null;
let _fieldEvidenceModule = null;
const _fieldEvidenceRecords = new Map();
function loadFieldEvidenceModule() {
  if (!_fieldEvidencePromise) {
    const evidenceModulePath = "./field-evidence.js?v=20261129a";
    _fieldEvidencePromise = loadViewModule(() => import(evidenceModulePath), evidenceModulePath, "__FIELD_EVIDENCE__")
      .then((module) => { _fieldEvidenceModule = module; return module; })
      .catch((error) => { _fieldEvidencePromise = null; throw error; });
  }
  return _fieldEvidencePromise;
}

async function fetchRecordPayload(dataset) {
  const [payload, evidence] = await Promise.all([
    fetchJson(`data/${dataset}.json`), fetchJson(`data/${dataset}.evidence.json`), loadFieldEvidenceModule(),
  ]);
  for (const item of evidence.records) {
    const collection = payload[item.collection];
    const records = Array.isArray(collection) ? collection : [collection];
    const record = records.find((r) => r && String(r.id || r.slug || r.code || r.name || item.collection) === item.record_id);
    // A subset or newer record payload may arrive before its companion.
    if (!record) continue;
    record.field_evidence = {};
    for (const [path, evidence] of Object.entries(item.field_evidence)) {
      let value = record;
      for (const part of path.match(/[A-Za-z_]\w*|\d+/g) || []) value = value?.[part];
      if (value === undefined) continue;
      const stable = (v) => v && typeof v === "object"
        ? Array.isArray(v) ? v.map(stable) : Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])])) : v;
      record.field_evidence[path] = JSON.stringify(stable(value)) === JSON.stringify(stable(evidence.value)) ? evidence : {
        ...evidence, value, value_as_stated: null, status: "unverified", basis: "unmatched", scope: null,
        source_unit: null, as_of: null, event_date: null, checked_at: null,
        limitation: "Previous evidence describes a different stored value. This field has not been verified against the current value.",
      };
    }
    const identity = {dataset, collection: item.collection, record_id: item.record_id};
    Object.defineProperty(record, "_fieldEvidenceIdentity", {value: identity});
    _fieldEvidenceRecords.set(`${dataset}/${item.collection}/${item.record_id}`, record);
  }
  wireFieldSourceExports();
  return payload;
}

function fieldEvidenceMarkup(record) {
  if (!_fieldEvidenceModule || !record?.field_evidence) return "";
  const panel = _fieldEvidenceModule.renderFieldEvidence(record);
  const identity = record._fieldEvidenceIdentity;
  if (identity) panel.dataset.fieldRecord = `${identity.dataset}/${identity.collection}/${identity.record_id}`;
  return panel.outerHTML;
}

function mountFieldEvidence(anchorId, record) {
  const anchor = document.getElementById(anchorId);
  if (!anchor) return;
  const slotId = `${anchorId}-field-evidence`;
  document.getElementById(slotId)?.remove();
  const slot = document.createElement("div");
  slot.id = slotId;
  slot.innerHTML = fieldEvidenceMarkup(record);
  anchor.after(slot);
}

function evidenceJSON(record) { return _fieldEvidenceModule?.fieldEvidenceJSON(record) || ""; }
function projectEvidenceRecords(projects) {
  const ids = new Set(projects.map((p) => p.id));
  return [...projects, ...state.claims.filter((c) => claimProjectIds(c).some(id => ids.has(id)))];
}
function sourceExportRecords(id) {
  if (id === "explorer-csv-btn") return projectEvidenceRecords(_filteredProjects());
  if (id === "policies-csv-btn") return filteredPolicies();
  if (id === "tariffs-csv-btn") return filteredTariffs();
  if (id === "rp-export-csv") return projectEvidenceRecords([
    ...ratepayerAssessedProjects(), ...ratepayerUnassessedProjects(), ...ratepayerPrePledgeProjects(),
  ]);
  if (id === "matrix-csv") return state.claims;
  if (id === "agg-csv-btn") return projectEvidenceRecords(state.projects);
  return [];
}
function wireFieldSourceExports() {
  for (const id of ["explorer-csv-btn", "policies-csv-btn", "tariffs-csv-btn", "rp-export-csv", "matrix-csv", "agg-csv-btn"]) {
    const button = document.getElementById(id);
    if (!button || document.getElementById(`${id}-sources`)) continue;
    const sources = document.createElement("button");
    sources.type = "button";
    sources.id = `${id}-sources`;
    sources.className = button.className;
    sources.textContent = "Field sources CSV";
    sources.addEventListener("click", () => _triggerDownload(
      _fieldEvidenceModule.buildFieldEvidenceCSV(sourceExportRecords(id)), "field-sources-TODAY.csv"));
    button.after(sources);
  }
}
document.addEventListener("click", (event) => {
  const allSources = event.target.closest("#all-field-sources");
  const embedded = allSources && document.getElementById("preview-field-sources");
  if (embedded) {
    event.preventDefault();
    _triggerDownload(JSON.parse(embedded.textContent), "all-field-sources.csv");
    return;
  }
  const button = event.target.closest(".field-evidence-export");
  const key = button?.closest("[data-field-record]")?.dataset.fieldRecord;
  if (!key) return;
  event.preventDefault();
  const record = _fieldEvidenceRecords.get(key);
  if (record) _triggerDownload(_fieldEvidenceModule.buildFieldEvidenceCSV([record]), `${record.id || record.code}-field-sources.csv`);
});

let _claimsDataPromise = null;
function ensureClaimsData() {
  if (!_claimsDataPromise) {
    _claimsDataPromise = retryable((async () => {
      const [, claims] = await Promise.all([
        ensureCompanyData(),
        fetchRecordPayload("claims"),
      ]);
      state.claims = claims.claims;
      indexClaimsByProject();
    })(), () => { _claimsDataPromise = null; });
    // Renders hang off the data promise rather than living inside it, so a
    // render bug can't reject the promise that Explorer and the totals tables
    // also await.
    _claimsDataPromise
      .then(() => {
        renderComparisonView();
        // Views already on screen that quote claims re-render in place.
        if (state.ratepayerLoaded) renderRatepayerScorecard();
        if (state.aggregateLoaded) renderAggregateView();
      })
      .catch((err) => console.error("Rendering claims failed:", err));
  }
  return _claimsDataPromise;
}

// claimsByProject needs both payloads; whichever lands second builds it.
function claimProjectIds(claim) {
  return claim.project_ids?.length ? claim.project_ids : claim.project_id ? [claim.project_id] : [];
}

function claimHasId(claim, id) {
  return claim.id === id || (claim.aliases || []).includes(id);
}

function claimSiteLinks(claim) {
  const projects = [...state.projects, ...(state.intl?.projects || [])];
  return claimProjectIds(claim).map(id => {
    const project = projects.find(p => p.id === id);
    const href = `#site/${encodeURIComponent(id)}`;
    return `<a href="${href}">${escapeHtml(project?.name || id)}</a>`;
  }).join(" · ");
}

function indexClaimsByProject() {
  state.claimsByProject = new Map();
  if (!state.projects.length) return;
  for (const c of state.claims) {
    for (const id of claimProjectIds(c)) {
      if (!state.claimsByProject.has(id)) state.claimsByProject.set(id, []);
      state.claimsByProject.get(id).push(c);
    }
  }
}

async function loadComparisonData() {
  await Promise.all([ensureCompanyData(), ensureClaimsData()]);
}

// Memoized handle on the companies + claims payload. loadProjectData awaits
// this before indexing claimsByProject, so a cold deep-link to a claim-
// dependent view (#ratepayer / #explorer) never races claims.json — without
// it, wireTabs activates the deep-linked view (and starts loadProjectData)
// before boot's loadComparisonData has even been called, leaving claimsByProject
// empty. Returns the same promise on repeat calls; never double-fetches.
let _comparisonDataPromise = null;
function ensureComparisonData() {
  if (!_comparisonDataPromise) _comparisonDataPromise = retryable(loadComparisonData(), () => { _comparisonDataPromise = null; });
  return _comparisonDataPromise;
}

// Fetch + index the projects/responses payload. Shared by the Explorer and
// Ratepayer views; safe to call repeatedly (fetches at most once). Does NOT
// touch Leaflet — that's the Explorer's concern alone.
let _projectDataPromise = null;
function loadProjectData() {
  if (!_projectDataPromise) {
    _projectDataPromise = retryable((async () => {
      // Companies only: claims are the deferred tier (see ensureCompanyData).
      // indexClaimsByProject runs here AND when claims land, so whichever
      // payload arrives second builds the index.
      const [, projects] = await Promise.all([
        ensureCompanyData(),
        fetchRecordPayload("projects"),
      ]);
      state.projects = projects.projects;
      state.projectsById = new Map(state.projects.map((p) => [p.id, p]));
      indexClaimsByProject();
      // Fill in the projects / GW / investment tiles now that the lazy payload
      // is in hand (companies + claims tiles already showed).
    })(), () => { _projectDataPromise = null; });
  }
  return _projectDataPromise;
}

// Community responses are a SEPARATE fetch from projects (43 KB gzipped).
//
// The landing view needs projects for the scorecard and the principle tallies,
// but responses only decorate cards that are below the fold — the ⚠ concern
// flags. Bundling the two put first paint at 246.5 KB against a 250 KB budget.
// Splitting them buys back ~43 KB, at the cost of a concern flag that appears a
// beat after the card it belongs to.
//
// Views that actually render response CONTENT (Explorer, Aggregate, the project
// detail pane) await this; the Ratepayer view kicks it off and re-renders.
let _responseDataPromise = null;
function loadResponseData() {
  if (!_responseDataPromise) {
    _responseDataPromise = retryable((async () => {
      const responses = await fetchJson("data/responses.json");
      state.responses = responses.responses;
      state.responsesByProject = new Map();
      for (const r of state.responses) {
        if (!state.responsesByProject.has(r.project_id)) {
          state.responsesByProject.set(r.project_id, []);
        }
        state.responsesByProject.get(r.project_id).push(r);
      }
      state.responsesLoaded = true;
    })(), () => { _responseDataPromise = null; });
  }
  return _responseDataPromise;
}


// Build a map of which projects are affected by which moratoriums.
// Projects match moratoriums by: (1) state-level moratoriums match by state,
// (2) city/county-level match by city name + state code.
function buildMoratoriumAffectanceMap() {
  state.projectMoratoriums = new Map();

  if (!state.moratoriums || !state.projects) return;

  state.projects.forEach((project) => {
    const affected = [];

    state.moratoriums.forEach((moratorium) => {
      let matches = false;

      if (moratorium.jurisdiction_type === "state") {
        // State moratorium: match by state code
        matches = project.state === moratorium.jurisdiction.split(",")[0].trim();
      } else if (moratorium.jurisdiction_type === "city" || moratorium.jurisdiction_type === "county") {
        // City/county moratorium: match by city name (fuzzy) + state
        // Extract state abbreviation if present (e.g., "Denver, CO" -> "CO")
        const jurisdParts = moratorium.jurisdiction.split(",").map((s) => s.trim());
        const moratoriumCity = jurisdParts[0];
        const moratoriumState = jurisdParts[1];

        // Match if city names are similar (case-insensitive) and states match
        if (
          moratoriumCity.toLowerCase().includes(project.city.toLowerCase()) ||
          project.city.toLowerCase().includes(moratoriumCity.toLowerCase())
        ) {
          if (!moratoriumState || moratoriumState === project.state) {
            matches = true;
          }
        }
      }

      if (matches) {
        affected.push(moratorium);
      }
    });

    if (affected.length > 0) {
      state.projectMoratoriums.set(project.id, affected);
    }
  });
}

async function loadExplorerData() {
  document.getElementById("explorer-meta").textContent = "Loading projects…";
  await Promise.all([loadProjectData(), loadResponseData(), ensureClaimsData()]);
  // The map library is optional for this tab: Contested, By state and the list
  // render from data alone. A blocked CDN only costs the map, which then shows
  // its own "Map library failed to load" (renderProjectMap checks window.L).
  await ensureLeaflet().catch((err) => console.error("Leaflet failed to load:", err));
  // The search box is typeable before its handler is wired (that happens in
  // renderExplorerView). Adopt anything typed during loading, or the first
  // sync would write the empty filter back over it (#72).
  const typed = (document.getElementById("f-q")?.value || "").trim();
  if (typed && !state.explorerFilters.q) state.explorerFilters.q = typed;
  state.explorerLoaded = true;
  renderExplorerView();

  // Expose for e2e/debugging.
  window.__dcb = { state, THEMES, selectProject };
  document.dispatchEvent(new CustomEvent("dcb:explorer-ready"));
}

// Fetch + index the pledge roster (~120 KB — the largest single payload, and
// the reason it is lazy). Only the Ratepayer view needs it, so it never
// touches first paint. Safe to call repeatedly; fetches at most once.
let _signatoryDataPromise = null;
function loadSignatoryData() {
  if (!_signatoryDataPromise) {
    _signatoryDataPromise = retryable((async () => {
      const payload = await fetchJson("data/signatories.json");
      state.signatories = payload.signatories;
      state.rosterAsOf = payload.roster_as_of;
      state.rosterCountsStated = payload.roster_counts_stated || {};
      state.rosterDriftNote = payload.drift_note || null;

      state.signatoriesById = new Map(state.signatories.map((s) => [s.id, s]));
      // company slug -> roster record, for signatory-date-aware eligibility.
      state.signatoryByCompany = new Map();
      // governor state code -> roster record, for the state panel.
      state.governorByState = new Map();
      // tariff `utility` string -> roster record, exact-match joins only.
      state.signatoryByUtilityAlias = new Map();
      for (const s of state.signatories) {
        if (s.matched_company_slug) state.signatoryByCompany.set(s.matched_company_slug, s);
        if (s.category === "governor" && s.state) state.governorByState.set(s.state, s);
        for (const alias of s.utility_aliases || []) {
          state.signatoryByUtilityAlias.set(alias, s);
        }
      }
      state.signatoriesLoaded = true;
    })(), () => { _signatoryDataPromise = null; });
  }
  return _signatoryDataPromise;
}

// Per-state record counts, precomputed by refresh.py (~2 KB). Without this the
// landing would have to download moratoriums.json + tariffs.json (~50 KB gz)
// just to draw a state grid, and until it did it reported site counts only —
// so CA, NY and FL, which have moratoriums but no tracked site, rendered as
// "No records yet".
let _coverageDataPromise = null;
function loadCoverageData() {
  if (!_coverageDataPromise) {
    _coverageDataPromise = fetchJson("data/coverage.json")
      .then((payload) => {
        state.coverage = payload.states || {};
        // Whole-record totals (federal records included — the state cells
        // exclude them by design, so summing the grid would undercount).
        state.coverageTotals = payload.totals || null;
        state.coverageLoaded = true;
      })
      .catch((err) => {
        // Non-fatal: coverageStates() falls back to whatever live arrays are
        // loaded, which is the pre-v2 behaviour rather than a broken grid.
        console.error("Failed to load coverage rollup:", err);
        _coverageDataPromise = null; // the next caller tries again
      });
  }
  return _coverageDataPromise;
}

// Roster counts derived from the list we actually hold — never from the
// source page's advertised chip numbers, which drift from its own list.
function signatoryCounts() {
  const out = {};
  for (const cat of SIGNATORY_CATEGORIES) out[cat] = 0;
  for (const s of state.signatories || []) {
    if (out[s.category] !== undefined) out[s.category] += 1;
  }
  out.organizations = (state.signatories || []).filter(
    (s) => s.category !== "governor"
  ).length;
  out.total = (state.signatories || []).length;
  return out;
}

// The operator signing date, or null when absent or unpublished.
// This is what makes eligibility roster-driven rather than hardcoded to the
// original eight: CoreWeave signed on 2026-07-23, so its sites announced
// before that date are "pre-their-pledge", not "not a signatory".
function signatorySignedDate(companySlug) {
  const rec = state.signatoryByCompany && state.signatoryByCompany.get(companySlug);
  return rec && rec.signed_date ? rec.signed_date : null;
}

// Ratepayer view: needs the project payload (for the scorecard) and the pledge
// roster (for the coverage + roster sections). Renders once data is in hand.
async function loadRatepayerView() {
  await Promise.all([loadProjectData(), loadSignatoryData(), loadCoverageData()]);
  state.ratepayerLoaded = true;
  renderRatepayerView();

  // Concern flags need responses, which are deliberately not part of first
  // paint. Fetch them straight after and re-render the scorecard in place.
  // Awaited (not fire-and-forget) so `dcb:ratepayer-ready` still means the view
  // is complete — several e2e tests and the concern-first sort depend on that.
  if (!state.responsesLoaded) {
    await loadResponseData().catch((err) =>
      console.error("Failed to load community responses:", err)
    );
    renderRatepayerScorecard();
  }
  // The Home "What's next" list reads the rate-case docket milestones. Same
  // deferred tier as responses: fetched after first render, awaited before the
  // ready event so the event still means "the view is complete".
  if (!state.rateCasesLoaded) {
    await loadRateCasesData().catch((err) =>
      console.error("Failed to load rate cases:", err)
    );
  }
  // Evidence quotes on the scorecard need claims (deferred tier). Awaited for
  // the same reason as responses: the ready event means "complete".
  // ensureClaimsData re-renders the scorecard itself when they land.
  await ensureClaimsData().catch((err) => console.error("Failed to load claims:", err));
  document.dispatchEvent(new CustomEvent("dcb:ratepayer-ready"));
}

// Aggregate view: needs the project payload but not Leaflet.
async function loadAggregateView() {
  if (state.aggregateLoaded) return;
  // The by-signatory-category rollup needs the roster; without it every
  // company would fall into "Did not sign". The responses-by-stance column
  // needs the response payload. The by-utility rollup joins tariffs + rate
  // cases + served sites, so those payloads load here too. Caught as a whole
  // (like openStatePanel) so one payload failing doesn't blank the entire
  // view — it renders with whatever loaded.
  await Promise.all([
    loadProjectData(),
    loadSignatoryData(),
    loadResponseData(),
    loadTariffsData(),
    loadRateCasesData(),
    ensureClaimsData(),
  ]).catch((err) => console.error("Aggregate view data load failed:", err));
  state.aggregateLoaded = true;
  renderAggregateView();
}


// Moratoriums view: fetch and render moratorium data with filtering
let _moratoriumsPromise = null;
function loadMoratoriumsData() {
  if (!_moratoriumsPromise) {
    _moratoriumsPromise = (async () => {
      const payload = await fetchJson("data/moratoriums.json");
      state.moratoriums = payload.moratoriums;
      state.themeRecommendations = payload.theme_recommendations || {};
      state.moratoriumsLoaded = true;
      renderMoratoriumsView();
      document.dispatchEvent(new CustomEvent("dcb:moratoriums-ready"));
    })().catch((err) => {
      _moratoriumsPromise = null; // allow a retry after a failed fetch
      throw err;
    });
  }
  return _moratoriumsPromise;
}

let _jurisdictionMapPromise = null;
let _jurisdictionMapView = null;
let _jurisdictionMapRetries = 0;
function loadJurisdictionMap() {
  if (_jurisdictionMapView) {
    requestAnimationFrame(() => _jurisdictionMapView.resize());
    return _jurisdictionMapPromise;
  }
  if (!_jurisdictionMapPromise) {
    const root = document.getElementById("jurisdiction-map-content");
    const mapModulePath = `./jurisdiction-map.js?v=20261106b${_jurisdictionMapRetries ? `&retry=${_jurisdictionMapRetries}` : ""}`;
    _jurisdictionMapPromise = Promise.all([
      fetchJson("data/map_geography.json"), fetchJson("data/doe_sites.json"),
      loadMoratoriumsData(), loadPoliciesData(), loadViewModule(() => import(mapModulePath), mapModulePath, "__JURISDICTION_MAP__"),
    ]).then(([geography, doe, , , view]) => {
      _jurisdictionMapView = view.mount(root, {
        geography, doe, moratoriums: state.moratoriums, policies: state.policies,
      }, {
        stateNames: STATE_NAMES,
        openMoratorium(id) {
          const record = state.moratoriums.find((item) => item.id === id);
          if (record) showMoratoriumDetail(record);
        },
        openPolicy(id) {
          activateView("policies");
          const record = state.policies.find((item) => item.id === id);
          if (record) showPolicyDetail(record);
        },
      });
    }).catch((err) => {
      _jurisdictionMapPromise = null;
      _jurisdictionMapRetries += 1;
      console.error("Failed to load jurisdiction map:", err);
      const retry = el("button", "btn-ghost", "Retry map");
      retry.type = "button";
      retry.addEventListener("click", () => { root.replaceChildren(el("p", "muted", "Loading map…")); loadJurisdictionMap(); });
      root.replaceChildren(el("p", "muted", "Couldn't load map data."), retry);
    });
  }
  return _jurisdictionMapPromise;
}

let _electionsPromise = null;
let _electionsView = null;
let _electionsRetries = 0;
let _pendingElectionId = null;
function loadElectionsData() {
  if (!_electionsPromise) {
    const root = document.getElementById("elections-content");
    const modulePath = `./elections.js?v=20261219a${_electionsRetries ? `&retry=${_electionsRetries}` : ""}`;
    _electionsPromise = Promise.all([fetchRecordPayload("elections"), loadViewModule(() => import(modulePath), modulePath, "__ELECTION_VIEW__")])
      .then(([payload, view]) => {
        _electionsView = view.mount(root, payload, {
          stateNames: STATE_NAMES,
          renderFieldEvidence: (record, options) => _fieldEvidenceModule.renderFieldEvidence(record, options),
          openMoratorium(id) {
            activateView("moratoriums");
            setActiveSubtab("mor", "directory");
            openWhenStillOn("moratoriums", loadMoratoriumsData(), () => {
              const record = state.moratoriums.find((item) => item.id === id);
              if (record) showMoratoriumDetail(record);
            });
          },
          openPolicy(id) {
            activateView("policies");
            openWhenStillOn("policies", loadPoliciesData(), () => {
              const record = state.policies.find((item) => item.id === id);
              if (record) showPolicyDetail(record);
            });
          },
        });
        document.dispatchEvent(new CustomEvent("dcb:elections-ready"));
      })
      .catch((err) => {
        _electionsPromise = null;
        _electionsRetries += 1;
        const retry = el("button", "btn-ghost", "Retry election records");
        retry.type = "button";
        retry.addEventListener("click", () => {
          retry.disabled = true;
          loadElectionsData().catch((error) => console.error("Election retry failed:", error));
        });
        root.replaceChildren(el("p", "muted", "Couldn't load election records."), retry);
        throw err;
      });
  }
  return _electionsPromise.then(() => {
    _electionsView?.setLevel?.(state.govLevel || "");
    if (state.activeView === "elections" && _pendingElectionId) {
      const id = _pendingElectionId;
      _pendingElectionId = null;
      history.replaceState(null, "", `${window.location.pathname}#elections/${id}`);
      _electionsView.openRecord(id);
    }
  });
}

// The directory shows a scannable short duration; the full `duration_description`
// (which some records carry at paragraph length) stays in the detail modal + the
// cell's title tooltip. Take the leading clause up to the first sentence break /
// parenthetical / semicolon, then word-boundary cap.
function shortDuration(d) {
  if (!d) return "—";
  const full = String(d).trim();
  let s = full;
  const b = s.search(/[;(]|\.\s/);
  if (b > 0) s = s.slice(0, b);
  s = s.replace(/[\s,;:–—-]+$/, "").trim();
  if (s.length > 46) {
    const cut = s.slice(0, 46);
    const sp = cut.lastIndexOf(" ");
    s = (sp > 20 ? cut.slice(0, sp) : cut).replace(/[,;:]$/, "").trim();
  }
  return s.length < full.length ? s + "…" : s;
}

// The directory, CSV and PDF all read the same three filters from here.
function filteredMoratoriums() {
  const statusFilter = document.getElementById("moratorium-status-filter")?.value || "";
  const typeFilter = document.getElementById("moratorium-type-filter")?.value || "";
  // Free-text search: on a phone, 185 rows is ~20 screens of scrolling.
  const q = (document.getElementById("moratorium-q")?.value || "").trim().toLowerCase();
  return (state.moratoriums || [])
    .filter((m) => !statusFilter || effectiveStatus(m) === statusFilter)
    .filter((m) => !typeFilter || m.jurisdiction_type === typeFilter)
    .filter((m) => govLevelMatch("moratorium", m))
    .filter(
      (m) =>
        !q ||
        [m.jurisdiction, m.state_code, STATE_NAMES[m.state_code], m.bill_number]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
    );
}

const MOR_PHONE_PAGE = 40;
const MOR_DESKTOP_PAGE = 50;

function renderMoratoriumsView() {
  wireMoratoriumsFilters();
  wireMoratoriumDetail();

  const tbody = document.getElementById("moratoriums-tbody");
  if (!tbody) return;

  if (!state.moratoriums || !Array.isArray(state.moratoriums) || state.moratoriums.length === 0) {
    tbody.innerHTML = "<tr><td colspan='6'>No moratoriums loaded</td></tr>";
    return;
  }

  // Render stats and themes at the top (using ALL moratoriums, not filtered)
  renderMoratoriumStats(state.moratoriums);
  renderMoratoriumCharts(state.moratoriums);
  renderReasonBreakdown(state.moratoriums);

  let filtered = filteredMoratoriums();

  setSubtabCount("moratoriums-count", state.moratoriums.length);
  const mmeta = document.getElementById("moratoriums-meta");
  if (mmeta) mmeta.textContent = `${filtered.length} of ${state.moratoriums.length} records`;

  // Sort: enacted first (by date desc), then proposed, then failed
  filtered.sort((a, b) => {
    const statusOrder = { enacted: 0, proposed: 1, failed: 2 };
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    if (a.enacted_date && b.enacted_date) {
      return new Date(b.enacted_date) - new Date(a.enacted_date);
    }
    return a.jurisdiction.localeCompare(b.jurisdiction);
  });

  // Render table rows
  tbody.innerHTML = "";
  if (!filtered.length) {
    tbody.innerHTML = "<tr><td colspan='6' class='muted'>No records match the current filters.</td></tr>";
  }

  const morKey = ["moratorium-status-filter", "moratorium-type-filter", "moratorium-q"]
    .map((id) => document.getElementById(id)?.value || "")
    .join("|");
  const morPage = window.matchMedia(SITES_PAGED_QUERY).matches ? MOR_PHONE_PAGE : MOR_DESKTOP_PAGE;
  const morShown = listPageSize("moratoriums", filtered.length, morPage, morKey);
  filtered.slice(0, morShown).forEach((m) => {
    const tr = document.createElement("tr");
    tr.className = `moratorium-status-${effectiveStatus(m)}`;

    const reasonBadges = m.key_reasons
      .map((r) => `<span class="badge badge-reason-${r}" title="${escapeAttr(MORATORIUM_REASON_LABELS[r] || r)}">${escapeHtml(MORATORIUM_REASON_LABELS[r] || r)}</span>`)
      .join("");

    // Jurisdiction cell carries only the bill/ordinance number (a consistent
    // identifier). Sponsors are detail-level — they render in the modal as
    // "Introduced by", not here (mixing names + bill#s in one column reads as
    // inconsistent and the name looks like part of the jurisdiction).
    const billHtml = m.bill_number ? `<br><span class="moratorium-bill-id">${escapeHtml(m.bill_number)}</span>` : "";

    tr.innerHTML = `
      <td>${escapeHtml(moratoriumPlace(m))}${billHtml}</td>
      <td class="mor-date">${moratoriumDate(m) ? escapeHtml(formatAsOf(moratoriumDate(m))) : '<span class="field-missing">Not stated</span>'}</td>
      <td class="mor-col-type"><span class="badge badge-jurisdiction-type">${escapeHtml(m.jurisdiction_type)}</span></td>
      <td class="mor-col-status"><span class="badge badge-moratorium-status-${effectiveStatus(m)}">${escapeHtml(effectiveStatus(m))}</span></td>
      <td class="mor-col-duration" title="${escapeAttr(m.duration_description || "")}">${escapeHtml(shortDuration(m.duration_description))}</td>
      <td class="mor-col-reasons">${reasonBadges || '<span class="field-missing">Not stated</span>'}</td>
    `;

    tr.dataset.id = m.id;
    tr.tabIndex = 0;
    tr.setAttribute("role", "button");
    tr.addEventListener("click", () => showMoratoriumDetail(m));
    tr.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        showMoratoriumDetail(m);
      }
    });
    tbody.appendChild(tr);
  });
  if (morShown < filtered.length) {
    tbody.appendChild(
      showMoreControl("tr", filtered.length - morShown, morPage, () => {
        phonePageMore("moratoriums", morPage);
        renderMoratoriumsView();
        focusNth(document.getElementById("moratoriums-tbody"), morShown);
      }, 6)
    );
  }
}

// "Northampton, MA": a bare place name is ambiguous across states.
function moratoriumPlace(m) {
  const local = m.jurisdiction_type === "city" || m.jurisdiction_type === "county";
  return local && m.state_code ? `${m.jurisdiction}, ${m.state_code}` : m.jurisdiction;
}
// The date the directory sorts by, shown so the order is legible.
function moratoriumDate(m) {
  return m.enacted_date || m.effective_date || null;
}


function renderMoratoriumStats(moratoriums) {
  if (!moratoriums || !Array.isArray(moratoriums)) return;

  const total = moratoriums.length;
  const enacted = moratoriums.filter((m) => effectiveStatus(m) === "enacted");
  const proposed = moratoriums.filter((m) => effectiveStatus(m) === "proposed");
  const failed = moratoriums.filter((m) => effectiveStatus(m) === "failed");
  const lifted = moratoriums.filter((m) => effectiveStatus(m) === "lifted" || effectiveStatus(m) === "expired");

  const statsList = document.getElementById("moratorium-stats");
  if (!statsList) return;

  statsList.innerHTML = `
    <li class="rp-stat">
      <span class="rp-stat-value">${total}</span>
      <span class="rp-stat-label">Total</span>
    </li>
    <li class="rp-stat">
      <span class="rp-stat-value">${enacted.length}</span>
      <span class="rp-stat-label">Enacted</span>
    </li>
    <li class="rp-stat">
      <span class="rp-stat-value">${proposed.length}</span>
      <span class="rp-stat-label">Proposed</span>
    </li>
    ${failed.length > 0 ? `
    <li class="rp-stat">
      <span class="rp-stat-value">${failed.length}</span>
      <span class="rp-stat-label">Failed</span>
    </li>
    ` : ""}
    ${lifted.length > 0 ? `
    <li class="rp-stat">
      <span class="rp-stat-value">${lifted.length}</span>
      <span class="rp-stat-label">Lifted or expired</span>
    </li>
    ` : ""}
  `;
}

// ---- Summary charts (above the directory table) -------------------------
// All charts are pure DOM + CSS custom properties so they re-theme on the
// light/dark swap without JS and carry no chart-library weight (DESIGN.md §10).
// Every interpolated value below is a numeric count, a hardcoded label
// constant, or escapeHtml()'d — no untrusted content reaches innerHTML.
const MOR_STATUS_LABELS = { enacted: "Enacted", proposed: "Proposed", failed: "Failed", lifted: "Lifted", expired: "Expired" };

function _morRefDate(m) {
  // Best available date for placing a record on the activity timeline.
  // A lifted pause is plotted when it was lifted, the event its 'lifted'
  // colour describes, not in its enactment quarter.
  const s = (m.lifted_date && effectiveStatus(m) === "lifted" ? m.lifted_date : null) || m.enacted_date || m.effective_date || m.captured_at;
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function _morQuarterKey(d) {
  return d.getFullYear() * 4 + Math.floor(d.getMonth() / 3); // sortable integer
}

function _morQuarterLabel(key) {
  const year = Math.floor(key / 4);
  const q = (key % 4) + 1;
  return `Q${q}'${String(year).slice(2)}`;
}

// One combined bar per quarter (colour = status). Jurisdiction level is a FILTER,
// not a second visual encoding — a segmented toggle above the chart.
const MOR_TIMELINE_LEVELS = [
  ["all", "All"],
  ["local", "City / County"],
  ["state", "State"],
  ["federal", "Federal"],
];
const MOR_LEVEL_LABEL = Object.fromEntries(MOR_TIMELINE_LEVELS);

// Selected level persists within the session, resets on reload (same rule as the
// project-detail tabs — don't localStorage a transient view filter).
let _morTimelineLevel = "all";

function _morMatchesLevel(m, level) {
  if (level === "all") return true;
  if (level === "local") {
    return m.jurisdiction_type === "city" || m.jurisdiction_type === "county";
  }
  return m.jurisdiction_type === level;
}

function _morStatusLegend() {
  return `<div class="mor-legend" aria-hidden="true">${MOR_DISPLAY_STATUSES.map(
    (s) =>
      `<span class="mor-legend-item"><span class="mor-legend-dot" style="background:var(--moratorium-${s})"></span>${MOR_STATUS_LABELS[s]}</span>`
  ).join("")}</div>`;
}

function _morTimelineChart(moratoriums) {
  // The x-axis range AND the y-scale are derived from the FULL dataset, never the
  // filtered subset. So the toggle filters *in place*: quarters don't shift and bar
  // heights stay comparable between levels. (Rescaling per filter would render
  // Federal's single record as a full-height bar — a lie. It should read as the
  // sliver it is.)
  const allTotals = new Map();
  moratoriums.forEach((m) => {
    const d = _morRefDate(m);
    if (!d) return;
    const k = _morQuarterKey(d);
    allTotals.set(k, (allTotals.get(k) || 0) + 1);
  });
  if (!allTotals.size) return "";
  const keys = [...allTotals.keys()];
  const min = Math.min(...keys);
  const max = Math.max(...keys);
  const scaleMax = Math.max(1, ...allTotals.values());

  const level = _morTimelineLevel;
  const buckets = new Map();
  moratoriums
    .filter((m) => _morMatchesLevel(m, level))
    .forEach((m) => {
      const d = _morRefDate(m);
      if (!d) return;
      const k = _morQuarterKey(d);
      if (!buckets.has(k)) buckets.set(k, { enacted: 0, proposed: 0, failed: 0, lifted: 0, expired: 0 });
      const b = buckets.get(k);
      const es = effectiveStatus(m);
      if (b[es] !== undefined) b[es] += 1;
    });

  const PLOT_H = 150; // px
  const cols = [];
  for (let k = min; k <= max; k++) {
    const b = buckets.get(k) || { enacted: 0, proposed: 0, failed: 0, lifted: 0, expired: 0 };
    cols.push({
      key: k,
      b,
      total: MOR_DISPLAY_STATUSES.reduce((sum, s) => sum + b[s], 0),
    });
  }

  const colsHtml = cols
    .map((c) => {
      const segs = MOR_DISPLAY_STATUSES.map((s) => {
        if (!c.b[s]) return "";
        const h = Math.max(2, Math.round((c.b[s] / scaleMax) * PLOT_H)); // keep slivers visible
        return `<div class="mtl-seg" style="height:${h}px;background:var(--moratorium-${s})" title="${c.b[s]} ${MOR_STATUS_LABELS[s]} · ${_morQuarterLabel(c.key)}"></div>`;
      }).join("");
      return `<div class="mtl-col">
        <span class="mtl-total">${c.total || ""}</span>
        <div class="mtl-bar">${segs}</div>
        <span class="mtl-label">${_morQuarterLabel(c.key)}</span>
      </div>`;
    })
    .join("");

  const toggle = MOR_TIMELINE_LEVELS.map(([lv, label]) => {
    const n = moratoriums.filter((m) => _morMatchesLevel(m, lv)).length;
    const active = lv === level;
    return `<button type="button" class="mor-toggle-btn${active ? " is-active" : ""}" data-level="${lv}" aria-pressed="${active}">${escapeHtml(label)}<span class="mor-toggle-count">${n}</span></button>`;
  }).join("");

  return `<figure class="mor-chart mor-chart--timeline">
    <div class="mor-chart-head">
      <figcaption class="mor-chart-title">The moratorium wave <span class="mor-chart-sub">by quarter, stacked by status · y-scale shared across levels</span></figcaption>
      <div class="mor-toggle" role="group" aria-label="Filter the timeline by jurisdiction level">${toggle}</div>
    </div>
    <div class="mtl-plot" style="--plot-h:${PLOT_H}px" role="img" aria-label="Timeline of ${escapeHtml(MOR_LEVEL_LABEL[level])} data center moratorium activity by quarter, stacked by status">${colsHtml}</div>
    ${_morStatusLegend()}
  </figure>`;
}

function _morHbars(rows, { colorVar, stacked } = {}) {
  // rows: [{label, value, segments?}]  segments: [{status,value}]
  const max = Math.max(1, ...rows.map((r) => r.value));
  return rows
    .map((r) => {
      let fill;
      if (stacked && r.segments) {
        fill = r.segments
          .filter((s) => s.value > 0)
          .map(
            (s) =>
              `<span class="mhb-fill" style="width:${(s.value / max) * 100}%;background:var(--moratorium-${s.status})" title="${s.value} ${MOR_STATUS_LABELS[s.status]}"></span>`
          )
          .join("");
      } else {
        fill = `<span class="mhb-fill" style="width:${(r.value / max) * 100}%;background:${colorVar || "var(--accent)"}"></span>`;
      }
      return `<div class="mhb-row">
        <span class="mhb-label">${escapeHtml(r.label)}</span>
        <span class="mhb-track">${fill}</span>
        <span class="mhb-val">${r.value}</span>
      </div>`;
    })
    .join("");
}

function _morConcernsChart(moratoriums) {
  const counts = {};
  MORATORIUM_REASON_TYPES.forEach((r) => (counts[r] = 0));
  moratoriums.forEach((m) =>
    (m.key_reasons || []).forEach((r) => {
      if (counts[r] !== undefined) counts[r] += 1;
    })
  );
  const rows = MORATORIUM_REASON_TYPES.map((r) => ({
    label: MORATORIUM_REASON_LABELS[r] || r,
    value: counts[r],
  }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);
  if (!rows.length) return "";
  return `<figure class="mor-chart">
    <figcaption class="mor-chart-title">Concerns cited <span class="mor-chart-sub">records naming each issue</span></figcaption>
    <div class="mor-hbar-set">${_morHbars(rows, { colorVar: "var(--accent)" })}</div>
  </figure>`;
}

function _morJurisdictionChart(moratoriums) {
  const order = ["state", "county", "city", "federal"];
  const labels = { state: "State", county: "County", city: "City", federal: "Federal" };
  const rows = order
    .map((level) => {
      const inLevel = moratoriums.filter((m) => m.jurisdiction_type === level);
      return {
        label: labels[level],
        value: inLevel.length,
        segments: MOR_DISPLAY_STATUSES.map((s) => ({
          status: s,
          value: inLevel.filter((m) => effectiveStatus(m) === s).length,
        })),
      };
    })
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);
  if (!rows.length) return "";
  return `<figure class="mor-chart">
    <figcaption class="mor-chart-title">By jurisdiction level <span class="mor-chart-sub">split by status</span></figcaption>
    <div class="mor-hbar-set">${_morHbars(rows, { stacked: true })}</div>
    ${_morStatusLegend()}
  </figure>`;
}

function renderMoratoriumCharts(moratoriums) {
  const container = document.getElementById("moratorium-charts");
  if (!container) return;
  if (!moratoriums || !moratoriums.length) {
    container.replaceChildren();
    return;
  }
  const timeline = _morTimelineChart(moratoriums);
  const concerns = _morConcernsChart(moratoriums);
  const jurisdiction = _morJurisdictionChart(moratoriums);
  const html =
    timeline +
    '<div class="mor-chart-row">' +
    concerns +
    jurisdiction +
    "</div>";
  container.innerHTML = html;

  // Level toggle re-renders the charts in place (the axis + y-scale are derived
  // from the full dataset, so only the bars change).
  container.querySelectorAll(".mor-toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      _morTimelineLevel = btn.dataset.level;
      renderMoratoriumCharts(moratoriums);
    });
  });

  // A long quarterly axis can still overflow a narrow viewport.
  // Park the scroll on the most RECENT quarters: whatever gets clipped must be the
  // near-empty 2024/25 past, never the current surge. (A silently-clipped chart
  // reads as "the data is missing" — it did.)
  const plot = container.querySelector(".mtl-plot");
  if (plot) {
    const parkOnRecent = () => {
      plot.scrollLeft = plot.scrollWidth; // clamps to max scroll
    };
    parkOnRecent(); // when the view is already laid out
    // ...and again after layout, in case the charts rendered while the tab was
    // still hidden (a display:none plot has zero scrollWidth, so the first call
    // would be a silent no-op and the surge would clip off-screen again).
    requestAnimationFrame(parkOnRecent);
    wireMorTimelinePark();
  }
}

// v5: the charts live in a sub-tab that is hidden on load, so the parks in
// renderMoratoriumCharts have no layout to work with. Re-park whenever Trends
// is shown. One document listener for the page's life; it looks the plot up
// when it fires, because every chart re-render replaces the element.
let _morParkWired = false;
function wireMorTimelinePark() {
  if (_morParkWired) return;
  _morParkWired = true;
  document.addEventListener("dcb:subtab", (e) => {
    if (e.detail.group !== "pol" || e.detail.key !== "trends") return;
    requestAnimationFrame(() => {
      const plot = document.querySelector("#moratorium-charts .mtl-plot");
      if (plot) plot.scrollLeft = plot.scrollWidth;
    });
  });
}

function renderReasonBreakdown(moratoriums) {
  if (!moratoriums || !Array.isArray(moratoriums) || moratoriums.length === 0) {
    return;
  }

  const reasonCounts = {};
  MORATORIUM_REASON_TYPES.forEach((r) => {
    reasonCounts[r] = 0;
  });
  // Count of concerns actually cited, so a collapsed section still reports its
  // extent. Populated after the tally below.
  let citedThemes = 0;

  moratoriums.forEach((m) => {
    if (m.key_reasons && Array.isArray(m.key_reasons)) {
      m.key_reasons.forEach((r) => {
        if (reasonCounts[r] !== undefined) reasonCounts[r]++;
      });
    }
  });

  // Only concerns that at least one jurisdiction actually cited are rendered,
  // so that -- not the size of the taxonomy -- is the number the summary owes
  // the reader.
  citedThemes = Object.values(reasonCounts).filter((n) => n > 0).length;
  setSubtabCount("moratorium-themes-count", citedThemes);

  const container = document.getElementById("reason-breakdown");
  if (!container) return;
  container.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "reason-grid";

  Object.entries(reasonCounts).forEach(([reason, count]) => {
    if (count > 0) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "reason-card";
      card.dataset.theme = reason;
      card.innerHTML = `
        <span class="tcc-label">${escapeHtml(MORATORIUM_REASON_LABELS[reason] || reason)}</span>
        <span class="tcc-count">${count}</span>
      `;

      card.addEventListener("click", () => {
        document.querySelectorAll(".reason-card").forEach((c) => {
          c.classList.remove("active");
        });
        card.classList.add("active");
        renderThemePopout(reason);
      });

      grid.appendChild(card);
    }
  });

  container.appendChild(grid);

  // Create popout container
  const popoutContainer = document.createElement("div");
  popoutContainer.id = "theme-popout-container";
  container.appendChild(popoutContainer);

  // Set the default without dispatching a click into document-level controls.
  const firstCard = grid.querySelector(".reason-card");
  if (firstCard) {
    firstCard.classList.add("active");
    renderThemePopout(firstCard.dataset.theme);
  }
}

function renderThemePopout(themeKey) {
  const rec = state.themeRecommendations?.[themeKey];
  const container = document.getElementById("theme-popout-container");
  if (!container) return;

  container.innerHTML = "";

  if (!rec) return;

  const popout = document.createElement("div");
  popout.className = "theme-popout active";

  let html = `
    <div class="theme-popout-header">
      <h3 class="theme-popout-title">${escapeHtml(rec.label)}</h3>
      <p class="theme-popout-desc">${escapeHtml(rec.description)}</p>
    </div>
    <div class="theme-evidence">
  `;

  if (rec.evidence && Array.isArray(rec.evidence)) {
    rec.evidence.forEach((ev) => {
      html += `
        <div class="evidence-item">
          <div class="evidence-moratorium">${escapeHtml(ev.moratorium)}</div>
          <p class="evidence-text">"${escapeHtml(ev.text)}"</p>
      `;

      if (ev.proposals && Array.isArray(ev.proposals)) {
        html += `<ul class="evidence-proposals">`;
        ev.proposals.forEach((p) => {
          html += `<li>${escapeHtml(p)}</li>`;
        });
        html += `</ul>`;
      }

      html += `</div>`;
    });
  }

  html += `</div>`;
  popout.innerHTML = html;
  container.appendChild(popout);
}

// Show/hide an optional dt+dd pair in the moratorium modal.
function setMdKv(dtId, ddId, value) {
  const dt = document.getElementById(dtId);
  const dd = document.getElementById(ddId);
  if (!dt || !dd) return;
  if (value) {
    dd.textContent = value;
    dt.hidden = false;
    dd.hidden = false;
  } else {
    dt.hidden = true;
    dd.hidden = true;
  }
}

function showMoratoriumDetail(m) {
  const overlay = document.getElementById("moratorium-modal");
  const modal = document.getElementById("moratorium-detail");
  if (!overlay || !modal) return;

  // Header
  document.getElementById("md-jurisdiction-type").textContent = m.jurisdiction_type.charAt(0).toUpperCase() + m.jurisdiction_type.slice(1);
  document.getElementById("md-jurisdiction").textContent = m.jurisdiction;

  // Status badge
  const statusEl = document.getElementById("md-status");
  statusEl.textContent = m.lifted_date ? `lifted ${formatAsOf(m.lifted_date)}` : effectiveStatus(m) === "expired" ? `expired ${formatAsOf(m.ends_on)}` : m.status;
  statusEl.className = `badge badge-moratorium-status-${effectiveStatus(m)}`;

  document.getElementById("md-duration").textContent = m.duration_description;

  // Core detail fields
  document.getElementById("md-status-detail").textContent = effectiveStatus(m);
  document.getElementById("md-enacted").textContent = m.enacted_date || (m.status === "enacted" ? "Not stated" : "Not enacted");
  document.getElementById("md-duration-detail").textContent = m.duration_description;
  document.getElementById("md-threshold").textContent = m.power_threshold_mw ? `${m.power_threshold_mw} MW` : "See scope below";

  // Effective date — show only when present and distinct from enacted_date
  setMdKv("md-effective-dt", "md-effective", m.effective_date && m.effective_date !== m.enacted_date ? m.effective_date : null);

  // Reasons
  if (m.key_reasons && m.key_reasons.length > 0) {
    const reasonBadges = m.key_reasons
      .map((r) => `<span class="badge badge-reason-${r}">${escapeHtml(MORATORIUM_REASON_LABELS[r] || r)}</span>`)
      .join("");
    document.getElementById("md-reasons").innerHTML = reasonBadges;
  } else {
    document.getElementById("md-reasons").textContent = "Not specified";
  }

  // Optional legislative metadata
  setMdKv("md-policy-type-dt", "md-policy-type", m.policy_type || null);
  setMdKv("md-bill-dt", "md-bill-number", m.bill_number || null);
  setMdKv("md-sponsors-dt", "md-sponsors", m.sponsors && m.sponsors.length ? m.sponsors.join("; ") : null);
  setMdKv("md-enacted-by-dt", "md-enacted-by", m.enacted_by || null);
  setMdKv("md-votes-dt", "md-votes", m.legislative_votes || m.city_council_vote || null);
  setMdKv("md-session-dt", "md-session", m.session || null);
  setMdKv("md-failure-reason-dt", "md-failure-reason", m.failure_reason || null);

  // Summary
  document.getElementById("md-summary").innerHTML = `<p>${escapeHtml(m.summary)}</p>`;

  // Key stakeholders section
  const stakeholdersWrap = document.getElementById("md-stakeholders");
  const stakeholdersBody = document.getElementById("md-stakeholders-body");
  if (m.key_stakeholders && typeof m.key_stakeholders === "object" && Object.keys(m.key_stakeholders).length > 0) {
    const CATEGORY_LABELS = {
      environmental: "Environmental",
      utility: "Utility / Grid",
      community: "Community",
      labor: "Labor",
      opposed: "Opposed",
      government: "Government",
      academic: "Academic",
      industry: "Industry",
    };
    stakeholdersBody.innerHTML = Object.entries(m.key_stakeholders)
      .map(([cat, orgs]) => {
        if (!Array.isArray(orgs) || orgs.length === 0) return "";
        const label = CATEGORY_LABELS[cat] || cat.charAt(0).toUpperCase() + cat.slice(1);
        const items = orgs.map((o) => `<li>${escapeHtml(o)}</li>`).join("");
        return `<div class="mstakeholder-group" data-category="${escapeAttr(cat)}">
          <p class="mstakeholder-category">${escapeHtml(label)}</p>
          <ul class="mstakeholder-list">${items}</ul>
        </div>`;
      })
      .join("");
    stakeholdersWrap.hidden = false;
  } else {
    stakeholdersBody.innerHTML = "";
    stakeholdersWrap.hidden = true;
  }

  // Resources list — primary source first, then deduplicated additional resources
  const resourcesList = document.getElementById("md-resources-list");
  resourcesList.innerHTML = "";

  const seenUrls = new Set();

  function addResource(url, title, isPrimary) {
    if (!url || seenUrls.has(url)) return;
    seenUrls.add(url);
    const li = document.createElement("li");
    const isGov = /\.(gov|legislature\.|legis\.|capitol\.|assembly\.|senate\.|house\.|state\.[a-z]{2}\.us)/i.test(url);
    const govBadge = isGov ? `<span class="badge badge-gov" title="Official government source">gov</span> ` : "";
    li.innerHTML = `${govBadge}<a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)}${isPrimary ? " (primary)" : ""} ↗</a>`;
    resourcesList.appendChild(li);
  }

  addResource(m.source_url, m.source_title, true);
  if (m.resources && Array.isArray(m.resources)) {
    m.resources.forEach((res) => addResource(res.url, res.title, false));
  }

  // Captured date
  document.getElementById("md-captured").textContent = checkedLine(m);

  // Remember trigger for focus return, then open
  state._moratoriumReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  overlay.hidden = false;
  document.body.classList.add("moratorium-modal-open");
  modal.scrollTop = 0;
  overlay.scrollTop = 0;
  const closeBtn = document.getElementById("moratorium-detail-close");
  if (closeBtn) closeBtn.focus();
  setRecordUrl("moratorium", m.id);
  setPermalink("md-permalink", "moratorium", m.id);
  renderRelatedRecords("md-related", "moratorium", m.id);
}

function closeMoratoriumDetail() {
  const overlay = document.getElementById("moratorium-modal");
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  clearRecordUrl("moratorium");
  document.body.classList.remove("moratorium-modal-open");
  const ret = state._moratoriumReturnFocus;
  state._moratoriumReturnFocus = null;
  returnFocus(ret);
}

// --------------------------------------------------------------------------
// Utility Tariffs view (v1.17)
// --------------------------------------------------------------------------
// State large-load tariff designs scored against the DOE/LBL rate-design
// element taxonomy. Lazy-loads its own payload (data/tariffs.json); no Leaflet.

// Promise-memoized: a #tariff/<id> deep link calls this from activateView and
// again from the record route; a flag set after the fetch let both fetch.
let _tariffsPromise = null;
function loadTariffsData() {
  if (!_tariffsPromise) {
    _tariffsPromise = retryable(fetchTariffsData(), () => { _tariffsPromise = null; });
  }
  return _tariffsPromise;
}

async function fetchTariffsData() {
  // Rate cases are secondary to this view (they decorate the rate-cases
  // section, not the tariff directory itself), so their failure is caught
  // here rather than left to reject the whole Promise.all and blank the
  // tariff directory along with them.
  const [payload] = await Promise.all([
    fetchRecordPayload("tariffs"),
    loadRateCasesData().catch((err) =>
      console.error("Failed to load rate cases:", err)
    ),
  ]);
  state.tariffs = payload.tariffs || [];
  state.powerBrief = payload.brief || null;
  state.tariffsLoaded = true;
  renderTariffsView();
}

// Rate cases lazy-load alongside the tariffs (and independently for the state
// panel + the Home "What's next" list). Small payload; no Leaflet. Promise-
// memoized like loadProjectData/loadResponseData/loadSignatoryData — the
// state.rateCasesLoaded flag alone isn't set until after the fetch resolves,
// so concurrent callers (loadTariffsData + loadAggregateView calling both
// loadTariffsData AND loadRateCasesData in the same Promise.all) would each
// see it false and double-fetch the payload.
let _rateCaseDataPromise = null;
function loadRateCasesData() {
  if (!_rateCaseDataPromise) {
    _rateCaseDataPromise = retryable((async () => {
      const payload = await fetchJson("data/rate_cases.json");
      state.rateCases = payload.rate_cases || [];
      state.rateCasesLoaded = true;
    })(), () => { _rateCaseDataPromise = null; });
  }
  return _rateCaseDataPromise;
}

// ---- Rate cases & proceedings (the docketed layer under the tariffs) ------

function isFederalRateCase(rc) {
  return rc.jurisdiction_level === "federal";
}

// Sort for the directory: pending first (they're the live news), then by
// decision date descending; federal cases sink to the end of each group so
// the state story leads.
function sortedRateCases(cases) {
  const rank = { pending: 0, approved: 1, rejected: 2 };
  return [...cases].sort((a, b) => {
    const r = (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
    if (r !== 0) return r;
    const fed = Number(isFederalRateCase(a)) - Number(isFederalRateCase(b));
    if (fed !== 0) return fed;
    return String(b.decided_date || b.filed_date || "").localeCompare(
      String(a.decided_date || a.filed_date || "")
    );
  });
}

function rateCaseDateLine(rc) {
  if (rc.status === "pending") {
    return rc.filed_date ? `Filed ${rc.filed_date}` : "Pending";
  }
  const bits = [];
  if (rc.decided_date) bits.push(`Decided ${rc.decided_date}`);
  if (rc.effective_date && rc.effective_date !== rc.decided_date) {
    bits.push(`effective ${rc.effective_date}`);
  }
  return bits.join(", ") || RATE_CASE_STATUS_LABELS[rc.status] || rc.status;
}

function renderRateCases() {
  const list = document.getElementById("rate-cases-list");
  if (!list) return;
  list.replaceChildren();
  const all = sortedRateCases(state.rateCases || []);
  setSubtabCount("rate-cases-count", all.length);
  const rcSel = document.getElementById("rc-status-filter");
  if (rcSel && rcSel.dataset.wired !== "1") {
    rcSel.dataset.wired = "1";
    rcSel.addEventListener("change", renderRateCases);
  }
  const statusF = rcSel ? rcSel.value : "";
  const cases = all.filter((rc) => (!statusF || rc.status === statusF) && govLevelMatch("rate_case", rc));
  const rcMeta = document.getElementById("rc-meta");
  if (rcMeta) rcMeta.textContent = `${cases.length} of ${all.length} proceedings`;
  // Phones page the list (it ran ~12 screens); a case a reader was sent to
  // always renders, so a deep link never lands on a "Show more" button.
  const rcKey = `${statusF}|${state.govLevel || ""}`;
  let rcShown = phonePageSize("ratecases", cases.length, RATE_CASE_PHONE_PAGE, rcKey);
  const rcTargetAt = state.rcTarget ? cases.findIndex((rc) => rc.id === state.rcTarget) : -1;
  if (rcTargetAt >= rcShown) rcShown = rcTargetAt + 1;
  for (const rc of cases.slice(0, rcShown)) {
    const li = el("li", "rc-item");
    li.id = `rc-${rc.id}`;
    // A re-render must keep the case a reader was sent to flagged (the list
    // can render again after openRateCase marked it; seen under test load).
    if (state.rcTarget === rc.id) li.classList.add("is-target");

    const head = el("div", "rc-head");
    const chip = el(
      "span",
      "rc-state",
      isFederalRateCase(rc) ? "FED" : rc.state_code
    );
    if (isFederalRateCase(rc)) chip.classList.add("rc-state--fed");
    chip.title = isFederalRateCase(rc)
      ? "Federal (FERC) proceeding"
      : STATE_NAMES[rc.state_code] || rc.state_code;
    const badge = el(
      "span",
      "badge " + (RATE_CASE_BADGE_CLASS[rc.status] || ""),
      RATE_CASE_STATUS_LABELS[rc.status] || rc.status
    );
    const title = el("span", "rc-title", rc.title);
    head.append(chip, badge, title);
    li.append(head);

    const metaBits = [
      rc.utility,
      rc.docket_number ? `Docket ${rc.docket_number}` : null,
      RATE_CASE_TYPE_LABELS[rc.case_type] || rc.case_type,
      rateCaseDateLine(rc),
    ].filter(Boolean);
    const meta = el("p", "rc-meta", metaBits.join(" · "));
    const src = document.createElement("a");
    src.href = String(rc.source_url);
    src.target = "_blank";
    src.rel = "noopener noreferrer";
    src.className = "rc-src";
    src.textContent = "Source ↗";
    const perma = el("a", "rc-perma", "Link");
    perma.href = recordHref("rate_case", rc.id);
    perma.title = "Link to this rate case";
    meta.append(" ", src, " ", perma);
    li.append(meta);
    const related = el("p", "rc-related");
    if (rc.related_tariff_id) {
      const tariff = state.tariffs.find(t => t.id === rc.related_tariff_id);
      const link = el("a", "", tariff ? tariff.tariff_name : "Related tariff");
      link.href = recordHref("tariff", rc.related_tariff_id);
      related.append(link);
    }
    (rc.related_project_ids || []).forEach((id, index) => {
      if (related.childNodes.length) related.append(" · ");
      const site = state.projectsById.get(id);
      const link = el("a", "", site?.name || `Site record${rc.related_project_ids.length > 1 ? ` ${index + 1}` : ""}`);
      link.href = recordHref("project", id);
      related.append(link);
    });
    if (related.childNodes.length) li.append(related);

    // Next step leads, date first: it is what a reader of a pending case came
    // for. The regulator's milestone prose can run to a paragraph, so both it
    // and the summary are clamped with a toggle rather than shown in full.
    if (rc.next_milestone) {
      const next = el("p", "rc-next clampable");
      next.append(
        el("span", "rc-next-lbl", "Next"),
        " ",
        rc.next_milestone_date
          ? el("span", "rc-next-date", `${formatAsOf(rc.next_milestone_date)} — `)
          : "",
        document.createTextNode(rc.next_milestone)
      );
      li.append(next);
    }
    li.append(el("p", "rc-summary clampable", rc.summary));
    const references = el("ul", "rc-references");
    for (const r of rc.resources || []) references.append(_linkLi(r.url, r.title));
    references.hidden = true;
    const more = el("button", "btn-link rc-more", "Read more");
    more.type = "button";
    more.setAttribute("aria-expanded", "false");
    more.addEventListener("click", () => {
      const open = li.classList.toggle("is-expanded");
      references.hidden = !open;
      more.textContent = open ? "Show less" : "Read more";
      more.setAttribute("aria-expanded", open ? "true" : "false");
    });
    li.append(more);
    if (references.childElementCount) li.append(references);
    list.append(li);
  }
  if (!cases.length) {
    list.append(el("li", "rc-item rc-item--empty", "No proceedings loaded."));
  }
  if (rcShown < cases.length) {
    list.append(
      showMoreControl("li", cases.length - rcShown, RATE_CASE_PHONE_PAGE, () => {
        phonePageMore("ratecases", RATE_CASE_PHONE_PAGE);
        renderRateCases();
        focusNth(document.getElementById("rate-cases-list"), rcShown);
      })
    );
  }
}

// Number of LBL design elements a tariff addresses (included OR partial).
// Top-level LBL 2026 elements only; sub-elements detail their parent.
const TARIFF_TOP_ELEMENTS = TARIFF_PARAMETERS.filter((k) => !TARIFF_PARAMETER_PARENT[k]);
function tariffElementCount(t) {
  return TARIFF_TOP_ELEMENTS.filter((k) => (t.parameters || {})[k]).length;
}
// The date a reader needs in the directory: decided, else filed.
function tariffDateLine(t) {
  if (t.decision_date) return `Decided ${formatAsOf(t.decision_date)}`;
  if (t.filed_date) return `Filed ${formatAsOf(t.filed_date)}`;
  return "Not dated";
}

function renderTariffsView() {
  wireTariffsFilters();
  wireTariffDetail();
  populateTariffStateFilter();

  const tbody = document.getElementById("tariffs-tbody");
  if (!tbody) return;
  if (!Array.isArray(state.tariffs) || state.tariffs.length === 0) {
    tbody.innerHTML = "<tr><td colspan='6'>No tariffs loaded</td></tr>";
    return;
  }

  // Stats + LBL coverage use the FULL set (not the filtered table).
  renderTariffStats(statTariffs());
  renderPowerBrief(state.powerBrief);
  renderTariffCoverage(statTariffs());
  renderTariffsTable();
  renderRateCases();
}

// Federal (FERC co-location) cases are tracked for context but kept OUT of the
// state-tariff status counts + state tally so they don't read as a state tariff
// being approved/rejected. They surface in their own "Federal cases" tile and a
// FED badge in the directory.
function isFederalTariff(t) {
  return t.jurisdiction_level === "federal";
}

// v7: the curated "what to watch" brief at the top of Power Costs. Every
// paragraph carries its sources; record_refs become internal links.
function renderPowerBrief(brief) {
  const box = document.getElementById("power-brief");
  if (!box) return;
  if (!brief || !(brief.paragraphs || []).length) { box.hidden = true; return; }
  document.getElementById("power-brief-asof").textContent = `As of ${formatAsOf(brief.as_of)}`;
  const body = document.getElementById("power-brief-body");
  body.replaceChildren(...brief.paragraphs.map((para) => {
    const item = el("div", "pbf-item");
    item.append(el("h4", "pbf-heading", para.heading));
    item.append(el("p", "pbf-text", para.text));
    const links = el("p", "pbf-links");
    for (const ref of para.record_refs || []) {
      // The brief names its own links (`note`): the policy payload is not
      // loaded on this tab, and a de-slugged id is not a name.
      const a = el("a", "pbf-record", ref.note || recordLabel(ref.kind, ref.id));
      a.href = recordHref(ref.kind, ref.id);
      links.append(a);
    }
    // Sources as short numbered links (full title on hover and for screen
    // readers): four full titles per paragraph doubled the brief's height.
    const srcs = para.sources || [];
    if (srcs.length) {
      const wrap = el("span", "pbf-srcs", "Sources:");
      srcs.forEach((src, i) => {
        const a = el("a", "pbf-src", `${i + 1}`);
        a.href = String(src.url);
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.title = src.title;
        a.setAttribute("aria-label", `Source: ${src.title}`);
        wrap.append(" ", a);
      });
      links.append(wrap);
    }
    item.append(links);
    return item;
  }));
  box.hidden = false;
}

function renderTariffStats(tariffs) {
  const ul = document.getElementById("tariff-stats");
  if (!ul) return;
  const stateTariffs = tariffs.filter((t) => !isFederalTariff(t));
  const by = (s) => stateTariffs.filter((t) => t.status === s).length;
  const statesCovered = new Set(stateTariffs.map((t) => t.state)).size;
  // [value, label, showWhenZero]. Status counts are STATE-only; federal cases
  // get their own tile; zero-count status tiles are hidden.
  const rateCases = state.rateCases || [];
  // v7: three numbers, each answering one question. The full counts live in
  // the sub-tab pills and filters; eight tiles read as noise.
  const tiles = [
    [tariffs.length, "Tariff records", true],
    [rateCases.filter((rc) => rc.status === "pending").length, "Rate cases pending", true],
    [by("approved"), "State tariffs approved", true],
    [statesCovered, "States with a tariff", true],
  ];
  ul.innerHTML = tiles
    .filter(([n, , showZero]) => showZero || n > 0)
    .map(
      ([n, label]) => `
      <li class="rp-stat">
        <span class="rp-stat-value">${n}</span>
        <span class="rp-stat-label">${escapeHtml(label)}</span>
      </li>`
    )
    .join("");
}

// Fill the state filter dropdown from the states present in the data.
function populateTariffStateFilter() {
  const sel = document.getElementById("tariff-state-filter");
  if (!sel || sel.dataset.populated) return;
  const states = [...new Set(state.tariffs.map((t) => t.state))].sort();
  for (const st of states) {
    const opt = document.createElement("option");
    opt.value = st;
    opt.textContent = st;
    sel.appendChild(opt);
  }
  sel.dataset.populated = "1";
  // The 17 element chips used to be the only way to filter by element, and
  // they sat above the directory as a full-width block. A select does the
  // same job in one control; the chips keep their own sub-tab.
  const elemSel = document.getElementById("tariff-element-filter");
  if (elemSel && elemSel.options.length === 1) {
    for (const k of TARIFF_PARAMETERS) {
      elemSel.add(new Option(TARIFF_PARAMETER_LABELS[k] || k, k));
    }
  }
}

// LBL element coverage grid: one card per design element, grouped by the five
// LBL categories, showing how many tracked tariffs address it. Click → popout
// listing the tariffs. Mirrors the moratorium "reason breakdown" pattern.
function renderTariffCoverage(tariffs) {
  const grid = document.getElementById("tariff-coverage-grid");
  if (!grid) return;
  grid.innerHTML = "";
  setSubtabCount("tariff-coverage-count", TARIFF_PARAMETERS.filter((k) => !TARIFF_PARAMETER_PARENT[k]).length);

  const counts = {};
  for (const k of TARIFF_PARAMETERS) counts[k] = 0;
  for (const t of tariffs) {
    for (const k of Object.keys(t.parameters || {})) {
      if (counts[k] !== undefined) counts[k]++;
    }
  }

  for (const [groupKey, groupLabel] of TARIFF_PARAMETER_GROUPS) {
    const group = document.createElement("div");
    group.className = "tariff-coverage-group";
    group.innerHTML = `<h4 class="tariff-coverage-group-title">${escapeHtml(groupLabel)}</h4>`;
    const row = document.createElement("div");
    row.className = "tariff-coverage-row";
    for (const key of TARIFF_PARAMETERS) {
      if (TARIFF_PARAMETER_GROUP_OF[key] !== groupKey) continue;
      const count = counts[key];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "tariff-coverage-card" + (count === 0 ? " empty" : "") + (TARIFF_PARAMETER_PARENT[key] ? " is-sub" : "");
      card.dataset.param = key;
      card.title = TARIFF_PARAMETER_DESCRIPTIONS[key] || "";
      card.innerHTML = `
        <span class="tcc-label">${escapeHtml(TARIFF_PARAMETER_LABELS[key])}</span>
        <span class="tcc-count">${count}</span>
        <span class="tcc-lbl">LBL sample: ${TARIFF_PARAMETER_LBL_COUNT[key]} of ${TARIFF_LBL_SAMPLE_SIZE}</span>
      `;
      card.addEventListener("click", () => {
        document
          .querySelectorAll(".tariff-coverage-card")
          .forEach((c) => c.classList.remove("active"));
        card.classList.add("active");
        renderTariffCoveragePopout(key);
      });
      row.appendChild(card);
    }
    group.appendChild(row);
    grid.appendChild(group);
  }
}

function renderTariffCoveragePopout(paramKey) {
  const wrap = document.getElementById("tariff-coverage-popout");
  if (!wrap) return;
  const matches = state.tariffs.filter((t) => t.parameters && t.parameters[paramKey]);
  const label = TARIFF_PARAMETER_LABELS[paramKey];
  const desc = TARIFF_PARAMETER_DESCRIPTIONS[paramKey] || "";

  if (matches.length === 0) {
    wrap.innerHTML = `
      <div class="tariff-popout active">
        <h4 class="tariff-popout-title">${escapeHtml(label)}</h4>
        <p class="tariff-popout-desc">${escapeHtml(desc)}</p>
        <p class="muted">No tracked tariff currently addresses this element — a gap in current practice.</p>
      </div>`;
    return;
  }

  const items = matches
    .map((t) => {
      const pc = t.parameters[paramKey];
      const partial = pc.status === "partial" ? ' <span class="tariff-partial-tag">partial</span>' : "";
      const url = pc.source_url || t.source_url;
      return `
        <li class="tariff-popout-item">
          <div class="tpi-head">
            <a href="${escapeAttr(String(url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.utility)} — ${escapeHtml(t.tariff_name)} ↗</a>
            <span class="tpi-state">${escapeHtml(t.state)}</span>${partial}
          </div>
          <p class="tpi-detail">${escapeHtml(pc.detail)}</p>
          ${pc.verbatim ? `<q class="tparam-quote">${escapeHtml(pc.verbatim)}</q>` : ""}
        </li>`;
    })
    .join("");

  wrap.innerHTML = `
    <div class="tariff-popout active">
      <h4 class="tariff-popout-title">${escapeHtml(label)} <span class="tariff-popout-n">${matches.length} tariff${matches.length === 1 ? "" : "s"}</span></h4>
      <p class="tariff-popout-desc">${escapeHtml(desc)} In LBL's 2026 sample, ${TARIFF_PARAMETER_LBL_COUNT[paramKey]} of ${TARIFF_LBL_SAMPLE_SIZE} tariffs include it.</p>
      <ul class="tariff-popout-list">${items}</ul>
    </div>`;
}

// Sort: approved first (by decision date desc), then proposed, then rejected.
function tariffSort(a, b) {
  const order = { approved: 0, proposed: 1, rejected: 2 };
  if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
  const ad = a.decision_date || "";
  const bd = b.decision_date || "";
  if (ad && bd && ad !== bd) return bd.localeCompare(ad);
  return a.utility.localeCompare(b.utility);
}

function filteredTariffs() {
  const statusF = document.getElementById("tariff-status-filter")?.value || "";
  const stateF = document.getElementById("tariff-state-filter")?.value || "";
  const elemF = document.getElementById("tariff-element-filter")?.value || "";
  return state.tariffs
    .filter((t) => (statusF ? t.status === statusF : true))
    .filter((t) => (stateF ? t.state === stateF : true))
    .filter((t) => (elemF ? Boolean((t.parameters || {})[elemF]) : true))
    .filter((t) => govLevelMatch("tariff", t))
    .sort(tariffSort);
}

function tariffKeyTerms(t) {
  const priority = ["min_contract_duration", "min_billing_demand"];
  const keys = [...priority, ...TARIFF_PARAMETERS.filter(key => !priority.includes(key) && !TARIFF_PARAMETER_PARENT[key])];
  return keys.filter(key => t.parameters?.[key]?.verbatim).slice(0, 2).map(key => {
    const field = `parameters.${key}.verbatim`;
    const reviewed = t.field_evidence?.[field]?.status === "supported";
    return `<p class="tariff-row-term"><strong>${escapeHtml(TARIFF_PARAMETER_LABELS[key])}</strong>: <q>${escapeHtml(t.parameters[key].verbatim)}</q> <span class="muted">${reviewed ? "Source reviewed" : "Unverified"}</span></p>`;
  }).join("") || '<span class="muted">Key terms not recorded</span>';
}

function renderTariffsTable() {
  const tbody = document.getElementById("tariffs-tbody");
  if (!tbody) return;
  const rows = filteredTariffs();
  setSubtabCount("tariffs-count", statTariffs().length);
  const tmeta = document.getElementById("tariffs-meta");
  if (tmeta) tmeta.textContent = `${rows.length} of ${state.tariffs.length} tariffs`;
  tbody.innerHTML = "";

  if (rows.length === 0) {
    tbody.innerHTML = "<tr><td colspan='6' class='muted'>No tariffs match the current filters.</td></tr>";
    return;
  }

  const tKey = ["tariff-status-filter", "tariff-state-filter", "tariff-element-filter"]
    .map((id) => document.getElementById(id)?.value || "")
    .join("|") + `|${state.govLevel || ""}`;
  const tShown = phonePageSize("tariffs", rows.length, TARIFF_PHONE_PAGE, tKey);
  for (const t of rows.slice(0, tShown)) {
    const tr = document.createElement("tr");
    tr.className = `tariff-status-${t.status}`;
    const minLoad = t.min_load_mw != null ? `${t.min_load_mw.toLocaleString()} MW` : "—";
    const typeLine = t.tariff_type
      ? `<span class="tariff-row-type">${escapeHtml(t.tariff_type)}</span>`
      : "";
    // Federal (FERC) cases carry a FED tag so they're never mistaken for a
    // state tariff, even though they share the directory + status filter.
    const fedTag = isFederalTariff(t)
      ? ` <span class="badge badge-tariff-federal" title="Federal FERC case — not a state tariff">FED</span>`
      : "";
    tr.innerHTML = `
      <td>${escapeHtml(t.utility)}</td>
      <td><span class="badge badge-jurisdiction-type">${escapeHtml(t.state)}</span>${fedTag}</td>
      <td><span class="tariff-row-name">${escapeHtml(t.tariff_name)}</span>${typeLine}${tariffKeyTerms(t)}</td>
      <td><span class="badge badge-tariff-status-${t.status}">${escapeHtml(TARIFF_STATUS_LABELS[t.status] || t.status)}</span></td>
      <td class="num">${minLoad}</td>
      <td class="tariff-date">${escapeHtml(tariffDateLine(t))}</td>
    `;
    // Keyboard + screen-reader accessible: the row acts as a button.
    tr.tabIndex = 0;
    tr.setAttribute("role", "button");
    tr.setAttribute(
      "aria-label",
      `${t.utility} — ${t.tariff_name}, ${TARIFF_STATUS_LABELS[t.status] || t.status}. Open details.`
    );
    const open = () => showTariffDetail(t);
    tr.addEventListener("click", open);
    tr.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        open();
      }
    });
    tbody.appendChild(tr);
  }
  if (tShown < rows.length) {
    tbody.appendChild(
      showMoreControl("tr", rows.length - tShown, TARIFF_PHONE_PAGE, () => {
        phonePageMore("tariffs", TARIFF_PHONE_PAGE);
        renderTariffsTable();
        focusNth(tbody, tShown);
      }, 6)
    );
  }
}

// Detail pop-out: the full per-element "met or not met" checklist + additional
// terms + legislation + sources. This is where the LBL mapping lives in full.
function showTariffDetail(t) {
  const overlay = document.getElementById("tariff-modal");
  const modal = document.getElementById("tariff-detail");
  if (!overlay || !modal) return;

  const setText = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  setText("td-utility", t.tariff_type || "Large-load tariff");
  setText("td-name", `${t.utility} — ${t.tariff_name}`);

  const statusEl = document.getElementById("td-status");
  statusEl.textContent = TARIFF_STATUS_LABELS[t.status] || t.status;
  statusEl.className = `badge badge-tariff-status-${t.status}`;
  setText("td-state", isFederalTariff(t) ? `${t.state} · Federal (FERC)` : t.state);

  setText("td-utility-detail", t.utility);
  setText("td-regulator", t.regulator || "—");
  setText("td-docket", t.docket_number || "Not assigned");
  setText("td-status-detail", t.status_detail || (TARIFF_STATUS_LABELS[t.status] || t.status));
  setText("td-decision", t.decision_date || (t.status === "proposed" ? "Pending" : "—"));
  setText("td-minload", t.min_load_mw != null ? `${t.min_load_mw.toLocaleString()} MW` : "Not specified");
  setText("td-customers", t.customers && t.customers.length ? t.customers.join(", ") : "Not disclosed");

  mountFieldEvidence("td-summary", t);
  document.getElementById("td-summary").innerHTML = `<p>${escapeHtml(t.summary)}</p>` +
    (state.rateCases || []).filter(rc => rc.related_tariff_id === t.id).map(rc =>
      `<p><a href="${escapeAttr(recordHref("rate_case", rc.id))}">${escapeHtml(rc.title)}</a></p>`).join("");

  // Surface the coverage tally in the params heading ("9 of 17 addressed").
  const paramsHeading = document.getElementById("td-params-heading");
  if (paramsHeading) {
    const n = tariffElementCount(t);
    const top = TARIFF_PARAMETERS.filter((k) => !TARIFF_PARAMETER_PARENT[k]);
    const nTop = top.filter((k) => (t.parameters || {})[k]).length;
    paramsHeading.innerHTML =
      `Rate-design elements (LBL 2026) ` +
      `<span class="td-elem-tally">${nTop} of ${top.length} addressed</span>`;
  }

  // LBL element checklist — iterate the full taxonomy so "not addressed" shows.
  const body = document.getElementById("td-params-body");
  body.innerHTML = "";
  for (const [groupKey, groupLabel] of TARIFF_PARAMETER_GROUPS) {
    const groupParams = TARIFF_PARAMETERS.filter(
      (k) => TARIFF_PARAMETER_GROUP_OF[k] === groupKey
    );
    const rows = groupParams
      // A sub-element only shows under a parent the tariff has: "not
      // addressed" for both a parent and its four parts is noise.
      .filter((key) => !TARIFF_PARAMETER_PARENT[key] || (t.parameters || {})[TARIFF_PARAMETER_PARENT[key]])
      .map((key) => {
        const pc = (t.parameters || {})[key];
        const status = pc ? pc.status || "included" : "absent";
        const icon = status === "included" ? "✓" : status === "partial" ? "◐" : "✕";
        const statusLabel =
          status === "included" ? "Included" : status === "partial" ? "Partial" : "Not addressed";
        const quote = pc && pc.verbatim ? `<q class="tparam-quote">${escapeHtml(pc.verbatim)}</q>` : "";
        const detail = pc
          ? `<span class="tparam-detail">${escapeHtml(pc.detail)}</span>${quote}`
          : `<span class="tparam-detail muted">Not addressed in this tariff.</span>`;
        const srcLink =
          pc && pc.source_url
            ? ` <a class="tparam-src" href="${escapeAttr(String(pc.source_url))}" target="_blank" rel="noopener noreferrer" title="Source for this element">↗</a>`
            : "";
        return `
          <li class="tparam-row tparam-${status}${TARIFF_PARAMETER_PARENT[key] ? " tparam-sub" : ""}">
            <span class="tparam-icon" aria-hidden="true">${icon}</span>
            <div class="tparam-body">
              <span class="tparam-label">${escapeHtml(TARIFF_PARAMETER_LABELS[key])}<span class="tparam-status"> · ${statusLabel}</span>${srcLink}</span>
              ${detail}
            </div>
          </li>`;
      })
      .join("");
    body.insertAdjacentHTML(
      "beforeend",
      `<div class="tparam-group">
        <h5 class="tparam-group-title">${escapeHtml(groupLabel)}</h5>
        <ul class="tparam-list">${rows}</ul>
      </div>`
    );
  }

  // Additional terms (outside the LBL study).
  const addWrap = document.getElementById("td-additional");
  const addList = document.getElementById("td-additional-list");
  if (t.additional_terms && t.additional_terms.length) {
    addList.innerHTML = t.additional_terms
      .map((a) => {
        const link = a.source_url
          ? ` <a href="${escapeAttr(String(a.source_url))}" target="_blank" rel="noopener noreferrer">↗</a>`
          : "";
        return `<li><strong>${escapeHtml(a.term)}:</strong> ${escapeHtml(a.detail)}${link}</li>`;
      })
      .join("");
    addWrap.hidden = false;
  } else {
    addList.innerHTML = "";
    addWrap.hidden = true;
  }

  // State legislation behind the tariff.
  const legWrap = document.getElementById("td-legislation");
  const legList = document.getElementById("td-legislation-list");
  if (t.legislation && t.legislation.length) {
    legList.innerHTML = t.legislation
      .map((l) => {
        const meta = [l.citation, l.status].filter(Boolean).join(" · ");
        const sub = l.summary ? `<span class="tleg-summary">${escapeHtml(l.summary)}</span>` : "";
        const inner = l.policy_id
          ? ` <a class="tleg-record" href="${escapeAttr(recordHref("policy", l.policy_id))}">Policy record</a>`
          : "";
        return `<li>
          <a href="${escapeAttr(String(l.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.title)} ↗</a>${inner}
          ${meta ? `<span class="tleg-meta">${escapeHtml(meta)}</span>` : ""}
          ${sub}
        </li>`;
      })
      .join("");
    legWrap.hidden = false;
  } else {
    legList.innerHTML = "";
    legWrap.hidden = true;
  }

  // Sources: primary source first, then any additional resources.
  const resList = document.getElementById("td-resources-list");
  resList.innerHTML = "";
  const primary = document.createElement("li");
  primary.innerHTML = `<a href="${escapeAttr(String(t.source_url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.source_title)} ↗</a>`;
  resList.appendChild(primary);
  if (Array.isArray(t.resources)) {
    for (const r of t.resources) {
      const li = document.createElement("li");
      li.innerHTML = `<a href="${escapeAttr(String(r.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title)} ↗</a>`;
      resList.appendChild(li);
    }
  }

  setText("td-captured", checkedLine(t));

  // Remember the trigger so focus returns to it on close, then open the modal.
  state._tariffReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  overlay.hidden = false;
  document.body.classList.add("tariff-modal-open");
  modal.scrollTop = 0;
  overlay.scrollTop = 0;
  const closeBtn = document.getElementById("tariff-detail-close");
  if (closeBtn) closeBtn.focus();
  setRecordUrl("tariff", t.id);
  setPermalink("td-permalink", "tariff", t.id);
  renderRelatedRecords("td-related", "tariff", t.id);
}

function closeTariffDetail() {
  const overlay = document.getElementById("tariff-modal");
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  clearRecordUrl("tariff");
  document.body.classList.remove("tariff-modal-open");
  const ret = state._tariffReturnFocus;
  state._tariffReturnFocus = null;
  returnFocus(ret);
}

function wireTariffsFilters() {
  for (const id of ["tariff-status-filter", "tariff-state-filter", "tariff-element-filter"]) {
    const el = document.getElementById(id);
    if (el && !el.dataset.wired) {
      el.addEventListener("change", renderTariffsTable);
      el.dataset.wired = "1";
    }
  }
  const csvBtn = document.getElementById("tariffs-csv-btn");
  if (csvBtn && !csvBtn.dataset.wired) {
    csvBtn.addEventListener("click", (e) => { e.preventDefault(); downloadTariffCSV(); });
    csvBtn.dataset.wired = "1";
  }
  wireBtn("tariffs-pdf-btn", exportTariffsToPDF);
}

function wireTariffDetail() {
  const overlay = document.getElementById("tariff-modal");
  const closeBtn = document.getElementById("tariff-detail-close");
  if (closeBtn && !closeBtn.dataset.wired) {
    closeBtn.addEventListener("click", closeTariffDetail);
    closeBtn.dataset.wired = "1";
  }
  if (overlay && !overlay.dataset.wired) {
    // Click on the backdrop (or the overlay area outside the dialog) closes.
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.closest("[data-tariff-close]")) {
        closeTariffDetail();
      }
    });
    // Keep Tab focus inside the dialog while the modal is open.
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !overlay.hidden) trapModalFocus(e, overlay);
    });
    overlay.dataset.wired = "1";
  }
  if (!document._tariffEscWired) {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeTariffDetail();
    });
    document._tariffEscWired = true;
  }
}

// Simple focus trap: cycle Tab / Shift+Tab within the modal's focusables.
// Shared by every `aria-modal` dialog (tariff, moratorium, state). The logic was
// always generic — only the name was tariff-specific, which is why the
// moratorium modal ended up re-inlining a copy of it.
function trapModalFocus(e, overlay) {
  const focusables = [...overlay.querySelectorAll(
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )].filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

// CSV export: one row per tariff with status + per-element coverage flags.
function buildTariffCSV() {
  const headers = [
    "Utility",
    "State",
    "Tariff",
    "Type",
    "Status",
    "Regulator",
    "Docket",
    "Decision date",
    "Min load (MW)",
    "Customers",
    "LBL elements addressed",
    "Summary",
    "Source title",
    "Source URL",
    "Legislation",
    ...TARIFF_PARAMETERS.map((k) => TARIFF_PARAMETER_LABELS[k]),
    "Field evidence (JSON)",
  ];
  const lines = [headers.map(escapeCSV).join(",")];
  for (const t of filteredTariffs()) {
    const legis = (t.legislation || [])
      .map((l) => `${l.title} (${l.url})`)
      .join(" | ");
    const elemFlags = TARIFF_PARAMETERS.map((k) => {
      const pc = (t.parameters || {})[k];
      if (!pc) return "";
      return pc.status === "partial" ? "partial" : "yes";
    });
    const row = [
      t.utility,
      t.state,
      t.tariff_name,
      t.tariff_type || "",
      TARIFF_STATUS_LABELS[t.status] || t.status,
      t.regulator || "",
      t.docket_number || "",
      t.decision_date || "",
      t.min_load_mw != null ? t.min_load_mw : "",
      (t.customers || []).join("; "),
      tariffElementCount(t),
      t.summary,
      t.source_title,
      String(t.source_url),
      legis,
      ...elemFlags,
      evidenceJSON(t),
    ];
    lines.push(row.map(escapeCSV).join(","));
  }
  return lines.join("\r\n");
}

function downloadTariffCSV() {
  const csv = buildTariffCSV();
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "state-utility-tariffs.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// --------------------------------------------------------------------------
// Policies & agreements view (v3.1)
//
// One Policy record type covering executive orders, legislation, regulations,
// local ordinances, site-level benefit agreements and company community
// plans. Lazy-loaded like the other per-tab payloads; the state panel loads it
// too, so it is promise-memoized (see loadRateCasesData for why a boolean
// flag alone double-fetches).
// --------------------------------------------------------------------------

let _policyDataPromise = null;
let _policySnapshotYear = null;
function loadPoliciesData() {
  if (!_policyDataPromise) {
    _policyDataPromise = (async () => {
      const payload = await fetchRecordPayload("policies");
      state.policies = payload.policies || [];
      state.policyPauseExamples = payload.pause_examples || [];
      _policySnapshotYear = /^\d{4}-\d{2}-\d{2}$/.test(payload.generated_at || "")
        ? payload.generated_at.slice(0, 4)
        : null;
    })().catch((err) => {
      _policyDataPromise = null; // let a later open retry
      throw err;
    });
  }
  return _policyDataPromise;
}

function policyWhere(p) {
  if (p.scope === "company" || p.scope === "federal") return p.jurisdiction;
  if (p.scope === "state") return p.jurisdiction;
  return p.state_code && !p.jurisdiction.includes(p.state_code)
    ? `${p.jurisdiction}, ${p.state_code}`
    : p.jurisdiction;
}

function policyParties(p) {
  const companies = (p.company_slugs || []).map(
    (slug) => (state.companiesBySlug.get(slug) || {}).name || slug
  );
  return [...companies, ...(p.counterparties || [])];
}

function policySort(a, b) {
  // Newest first; undated proposals sink to the bottom, then by title.
  const ad = a.date || "";
  const bd = b.date || "";
  if (ad !== bd) return bd.localeCompare(ad);
  return a.title.localeCompare(b.title);
}

// v7: the Rules directory lists every government action, moratoriums
// included. A moratorium keeps its own record type (thresholds, votes, lift
// dates); here it is adapted to the policy row shape so one table, one set
// of filters and one export cover both. `_m` is the original record.
const MORATORIUM_POLICY_STATUS = { enacted: "in_effect", proposed: "proposed", failed: "failed" };
const DIRECTORY_INSTRUMENTS = [...POLICY_INSTRUMENTS, "moratorium"];
const DIRECTORY_INSTRUMENT_LABELS = { ...POLICY_INSTRUMENT_LABELS, moratorium: "Moratorium" };

function moratoriumAsPolicyRow(m) {
  const lifted = effectiveStatus(m) === "lifted" || effectiveStatus(m) === "expired";
  return {
    id: m.id,
    _kind: "moratorium",
    _m: m,
    title: m.bill_number ? `${moratoriumPlace(m)} moratorium (${m.bill_number})` : `${moratoriumPlace(m)} moratorium`,
    instrument: "moratorium",
    // Lifted pauses match no status filter: they are neither in effect nor failed.
    status: lifted ? effectiveStatus(m) : MORATORIUM_POLICY_STATUS[m.status] || m.status,
    scope: m.jurisdiction_type,
    jurisdiction: m.jurisdiction,
    state_code: m.state_code,
    date: moratoriumDate(m),
    identifier: m.bill_number || null,
    principles: Object.keys(m.topic_notes || {}),
    benefit_themes: [],
    community_benefits_framework: false,
    value_usd: null,
    key_terms: [],
    summary: m.summary,
    source_url: m.source_url,
    delivered: null,
    captured_at: m.captured_at,
  };
}

// US moratoriums only: international pauses live on the International tab.
function directoryMoratoriumRows() {
  return (state.moratoriums || []).filter((m) => (m.country || "US") === "US").map(moratoriumAsPolicyRow);
}

function directoryStatusLabel(row) {
  if (row._kind === "moratorium") return row.status === "lifted" ? "Lifted" : row.status === "expired" ? "Expired" : MORATORIUM_STATUS_LABEL[row._m.status] || row._m.status;
  return POLICY_STATUS_LABELS[row.status] || row.status;
}
const MORATORIUM_STATUS_LABEL = { enacted: "Enacted", proposed: "Proposed", failed: "Failed" };

function directoryStatusBadge(row) {
  return row._kind === "moratorium"
    ? `badge-moratorium-status-${effectiveStatus(row._m)}`
    : POLICY_STATUS_BADGE_CLASS[row.status] || "";
}

const POLICY_FILTER_IDS = [
  "policy-instrument-filter",
  "policy-status-filter",
  "policy-scope-filter",
  "policy-state-filter",
  "policy-principle-filter",
  "policy-cbf-filter",
];

function policyFilters() {
  const val = (id) => document.getElementById(id)?.value || "";
  return {
    instrument: val("policy-instrument-filter"),
    status: val("policy-status-filter"),
    scope: val("policy-scope-filter"),
    state: val("policy-state-filter"),
    principle: val("policy-principle-filter"),
    cbfOnly: Boolean(document.getElementById("policy-cbf-filter")?.checked),
  };
}

// Policy filters + the open record round-trip through the URL (#72), with
// their own keys so they never collide with the Sites filters (`state`, `q`).
// `p-` prefix: ?p-state=MD&policy=<id>#policies/directory
const POLICY_URL_KEYS = {
  "p-instrument": "policy-instrument-filter",
  "p-status": "policy-status-filter",
  "p-scope": "policy-scope-filter",
  "p-state": "policy-state-filter",
  "p-principle": "policy-principle-filter",
};


function writePolicyUrl() {
  if (state.activeView !== "policies" || state._routing) return;
  const key = _activeSubtab.pol;
  let hash = key && key !== SUBTAB_GROUPS.pol[0] ? `#policies/${key}` : "#policies";
  // Until the boot params are applied, keep the query string: rewriting it
  // now would erase a shared link's filters before the payload lands.
  if (!state._policyUrlApplied) {
    history.replaceState(null, "", window.location.pathname + window.location.search + hash);
    return;
  }
  const params = new URLSearchParams();
  for (const [k, id] of Object.entries(POLICY_URL_KEYS)) {
    const v = document.getElementById(id)?.value;
    if (v) params.set(k, v);
  }
  if (document.getElementById("policy-cbf-filter")?.checked) params.set("p-cbf", "1");
  if (state.openPolicyId) params.set("policy", state.openPolicyId);
  const qs = params.toString();
  history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : "") + hash);
}

// Set every policy filter control from URL params; absent keys clear.
function setPolicyControlsFrom(params) {
  for (const [k, id] of Object.entries(POLICY_URL_KEYS)) {
    const v = params.get(k) || "";
    const sel = document.getElementById(id);
    if (sel) sel.value = [...sel.options].some((o) => o.value === v) ? v : "";
  }
  const cbf = document.getElementById("policy-cbf-filter");
  if (cbf) cbf.checked = params.get("p-cbf") === "1";
  const more = document.querySelector("#policy-filters .directory-more-filters");
  if (more) more.open = Boolean(document.getElementById("policy-scope-filter")?.value || document.getElementById("policy-principle-filter")?.value);
}

// Apply ?p-*= / ?policy= once the payload and the filter options exist.
function applyPolicyUrl() {
  if (state._policyUrlApplied) return;
  state._policyUrlApplied = true;
  // writePolicyUrl keeps the query string until this runs, and plain-hash
  // views drop theirs, so the current URL is this entry's own state.
  const params = new URLSearchParams(window.location.search);
  setPolicyControlsFrom(params);
  const pid = params.get("policy");
  const pol = pid && (state.policies || []).find((x) => x.id === pid);
  if (pol) {
    requestAnimationFrame(() => {
      if (state.activeView === "policies") showPolicyDetail(pol);
    });
  }
}

function filteredPolicies({ withMoratoriums = true } = {}) {
  const f = policyFilters();
  const rows = withMoratoriums ? [...governmentPolicies(), ...directoryMoratoriumRows()] : governmentPolicies();
  return rows
    .filter((p) => !f.instrument || p.instrument === f.instrument)
    .filter((p) => !f.status || p.status === f.status)
    .filter((p) => !f.scope || p.scope === f.scope)
    .filter((p) => govLevelMatch("policy", p))
    .filter((p) => !f.state || p.state_code === f.state)
    .filter((p) => !f.principle || (p.principles || []).includes(f.principle))
    .filter((p) => !f.cbfOnly || p.community_benefits_framework)
    .sort(policySort);
}

// Fill each <select> once from the frozen vocab (instrument / status / level /
// theme) or from the data (state), counting records per option so an empty
// option is visibly empty rather than a dead end.
function populatePolicyFilters() {
  const all = [...governmentPolicies(), ...directoryMoratoriumRows()];
  const fill = (id, keys, labelOf, countOf) => {
    const sel = document.getElementById(id);
    if (!sel || sel.dataset.populated) return;
    for (const k of keys) {
      const n = countOf(k);
      if (!n) continue;
      const opt = document.createElement("option");
      opt.value = k;
      opt.textContent = `${labelOf(k)} (${n})`;
      sel.appendChild(opt);
    }
    sel.dataset.populated = "1";
  };
  fill("policy-instrument-filter", DIRECTORY_INSTRUMENTS, (k) => DIRECTORY_INSTRUMENT_LABELS[k],
    (k) => all.filter((p) => p.instrument === k).length);
  fill("policy-status-filter", POLICY_STATUSES, (k) => POLICY_STATUS_LABELS[k],
    (k) => all.filter((p) => p.status === k).length);
  fill("policy-scope-filter", POLICY_SCOPES, (k) => POLICY_SCOPE_LABELS[k],
    (k) => all.filter((p) => p.scope === k).length);
  const states = [...new Set(all.map((p) => p.state_code).filter(Boolean))].sort();
  fill("policy-state-filter", states, (k) => STATE_NAMES[k] || k,
    (k) => all.filter((p) => p.state_code === k).length);
  fill("policy-principle-filter", POLICY_PRINCIPLES, (k) => POLICY_PRINCIPLE_LABELS[k],
    (k) => all.filter((p) => (p.principles || []).includes(k)).length);
}

function wirePolicyControls() {
  for (const id of POLICY_FILTER_IDS) {
    const el = document.getElementById(id);
    if (el && !el.dataset.wired) {
      el.addEventListener("change", () => {
        renderPoliciesTable();
        writePolicyUrl();
      });
      el.dataset.wired = "1";
    }
  }
  wireBtn("policies-csv-btn", (e) => {
    e.preventDefault();
    downloadPoliciesCSV();
  });
  wireBtn("policies-pdf-btn", exportPoliciesToPDF);

  const overlay = document.getElementById("policy-modal");
  wireBtn("policy-detail-close", closePolicyDetail);
  if (overlay && !overlay.dataset.wired) {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.closest("[data-policy-close]")) {
        closePolicyDetail();
      }
    });
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !overlay.hidden) trapModalFocus(e, overlay);
    });
    overlay.dataset.wired = "1";
  }
  if (!document._policyEscWired) {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closePolicyDetail();
    });
    document._policyEscWired = true;
  }
}

// The moratorium call-out at the top of Policy: counts by status, the three
// most recent, and the way to the Moratoriums tab (map, trends, directory).
// Moratoriums arrive after the policies: re-count the filter options (they
// were filled from policies alone), keep the reader's selections, re-render.
function refreshDirectoryWithMoratoriums() {
  for (const id of POLICY_FILTER_IDS) {
    const sel = document.getElementById(id);
    if (!sel || sel.tagName !== "SELECT" || !sel.dataset.populated) continue;
    const keep = sel.value;
    while (sel.options.length > 1) sel.remove(1);
    delete sel.dataset.populated;
    sel.dataset.keep = keep;
  }
  populatePolicyFilters();
  for (const id of POLICY_FILTER_IDS) {
    const sel = document.getElementById(id);
    if (sel && sel.dataset.keep !== undefined) {
      sel.value = sel.dataset.keep;
      delete sel.dataset.keep;
    }
  }
  // A ?p-instrument=moratorium link could not apply before the option existed.
  const wanted = new URLSearchParams(window.location.search).get("p-instrument");
  const inst = document.getElementById("policy-instrument-filter");
  if (wanted === "moratorium" && inst && !inst.value) inst.value = "moratorium";
  renderMoratoriumCallout();
  renderPoliciesTable();
}

function renderMoratoriumCallout() {
  const box = document.getElementById("policy-moratorium-callout");
  if (!box) return;
  const list = (state.moratoriums || []).filter((m) => (m.country || "US") === "US");
  if (!list.length) { box.hidden = true; return; }
  const count = (k) => list.filter((m) => effectiveStatus(m) === k).length;
  const latest = [...list]
    .filter((m) => moratoriumDate(m))
    .sort((a, b) => moratoriumDate(b).localeCompare(moratoriumDate(a)))
    .slice(0, 3);
  const parts = [
    `${count("enacted")} enacted`, `${count("proposed")} proposed`, `${count("failed")} failed`,
  ];
  if (count("lifted")) parts.push(`${count("lifted")} lifted`);
  if (count("expired")) parts.push(`${count("expired")} expired`);
  document.getElementById("pmc-counts").textContent = `${list.length} moratoriums: ${parts.join(", ")}.`;
  const ul = document.getElementById("pmc-latest");
  ul.replaceChildren(...latest.map((m) => {
    const li = el("li");
    const a = el("a", null, moratoriumPlace(m));
    a.href = recordHref("moratorium", m.id);
    li.append(a, ` · ${MORATORIUM_STATUS_LABEL[m.status] || m.status} ${formatAsOf(moratoriumDate(m))}`);
    return li;
  }));
  box.hidden = false;
}

function renderPoliciesView() {
  wirePolicyControls();
  populatePolicyFilters();
  const all = governmentPolicies();
  renderPolicyStats(all);
  renderMoratoriumCallout();
  if (state.activeView === "benefits" && benefitsPane() === "agreements") renderAgreementsView();
  renderPolicyPrinciples(all);
  renderPolicyActions(all);
  applyPolicyUrl();
  renderPoliciesTable();
  writePolicyUrl();
}

function renderPolicyStats(all) {
  const ul = document.getElementById("policy-stats");
  if (!ul) return;
  const n = (pred) => all.filter(pred).length;
  const year = _policySnapshotYear || String(new Date().getFullYear());
  const agreements = agreementRecords().length;
  setSubtabCount("policy-agreements-count", agreements);
  // In effect leads (Home's Policy number). The last repeats the Rules pill
  // count, so phones drop it to keep the topics on the first screen. The
  // agreement count lives in its pill and the Agreements pane's own stats.
  const tiles = [
    [n((p) => p.status === "in_effect"), "In effect"],
    [new Set(all.filter((p) => p.scope === "state").map((p) => p.state_code)).size, "States acting"],
    [n((p) => p.instrument === "executive_order" && (p.date || "").startsWith(year)), `Governor orders in ${year}`],
    [all.length, "Policy records", true],
  ];
  ul.innerHTML = tiles
    .map(
      ([v, label, minor]) => `
      <li class="rp-stat${minor ? " rp-stat--minor" : ""}">
        <span class="rp-stat-value">${v}</span>
        <span class="rp-stat-label">${escapeHtml(label)}</span>
      </li>`
    )
    .join("");
}

// --------------------------------------------------------------------------
// Benefit agreements view (#agreements)
//
// Built from policies.json: deals between a developer and its host community
// (benefit_agreement), plus a company's published pledge to one community.
// Company-wide plans stay on the frameworks tab. Ranking is derived from the
// curator's feature tags, never a hand-written "best of" list.
// --------------------------------------------------------------------------
const CBA_STRONGEST_MAX = 10;
const CBA_PHONE_FIRST = 5;

// Laws and orders hold what governments did. A company-wide plan is the
// company's own document; it lives under Company actions.
function governmentPolicies() {
  return (state.policies || []).filter((p) => p.scope !== "company");
}
function companyPlans() {
  return (state.policies || []).filter((p) => p.scope === "company").sort(policySort);
}
function renderCompanyPlans() {
  const list = document.getElementById("co-plans");
  if (!list) return;
  const plans = companyPlans();
  setSubtabCount("co-plans-count", plans.length);
  list.replaceChildren(...plans.map((p) => {
    const li = el("li", "co-plan");
    const btn = el("button", "co-plan-title btn-link", p.title);
    btn.type = "button";
    btn.addEventListener("click", () => showPolicyDetail(p));
    const meta = [p.jurisdiction, p.date ? formatAsOf(p.date) : "Date not stated", POLICY_STATUS_LABELS[p.status] || p.status];
    li.append(btn, el("p", "co-plan-meta", meta.filter(Boolean).join(" · ")));
    return li;
  }));
  if (!plans.length) list.replaceChildren(el("li", "muted", "No company plans recorded."));
}

function isAgreementRecord(p) {
  if (!p.community_benefits_framework) return false;
  if (p.instrument === "benefit_agreement") return true;
  return p.instrument === "company_plan" && p.scope !== "company";
}

function agreementRecords() {
  return (state.policies || []).filter(isAgreementRecord);
}

// Most features first, then the larger stated value, then the newest.
function agreementRank(a, b) {
  const fa = (a.agreement_features || []).length;
  const fb = (b.agreement_features || []).length;
  if (fa !== fb) return fb - fa;
  const va = a.value_usd || 0;
  const vb = b.value_usd || 0;
  if (va !== vb) return vb - va;
  return (b.date || "").localeCompare(a.date || "");
}

function strongestAgreements() {
  return agreementRecords()
    .filter(
      (p) =>
        p.instrument === "benefit_agreement" &&
        p.status === "in_effect" &&
        (p.agreement_features || []).length
    )
    .sort(agreementRank)
    .slice(0, CBA_STRONGEST_MAX);
}

function renderAgreementCard(p, { compact = false } = {}) {
  const li = el("li", "cba-card");
  // One record can render in both lists; the prefix keeps ids unique.
  li.id = `${compact ? "cba-all" : "cba-top"}-${p.id}`;
  li.dataset.id = p.id;
  const has = new Set(p.agreement_features || []);
  const parties = policyParties(p);
  const facts = [
    policyWhere(p),
    p.date ? formatAsOf(p.date) : null,
    parties.length
      ? parties.slice(0, 3).join(", ") + (parties.length > 3 ? ` and ${parties.length - 3} more` : "")
      : null,
  ].filter(Boolean);
  const kind =
    p.instrument === "company_plan" ? "Company pledge" : "Agreement";
  const value = p.value_usd
    ? `<p class="cba-value"><span class="cba-value-num">${escapeHtml(formatUsd(p.value_usd))}</span> stated in the source</p>`
    : "";
  // The full card lists all nine so readers can see what is missing; the
  // compact row lists only what is there.
  const chips = (compact ? AGREEMENT_FEATURES.filter((f) => has.has(f)) : AGREEMENT_FEATURES)
    .map(
      (f) =>
        `<li class="cba-feat${has.has(f) ? " is-on" : ""}"><span aria-hidden="true">${has.has(f) ? "✓" : "–"}</span> ${escapeHtml(AGREEMENT_FEATURE_LABELS[f])}<span class="sr-only">${has.has(f) ? "" : " (not in text)"}</span></li>`
    )
    .join("");
  const featLine = p.agreement_features
    ? `<p class="cba-feat-count">${has.size} of ${AGREEMENT_FEATURES.length} terms in writing</p>
       ${chips ? `<ul class="cba-feats" role="list">${chips}</ul>` : ""}`
    : `<p class="cba-feat-count muted">Terms not yet reviewed.</p>`;
  const terms = `<ul class="cba-terms">${p.key_terms.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>`;
  const src = `<p class="cba-src"><a href="${escapeAttr(String(p.source_url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.source_title)} ↗</a></p>`;
  li.innerHTML = `
    <header class="cba-head">
      <h3 class="cba-title">${escapeHtml(p.title)}</h3>
      <span class="badge ${POLICY_STATUS_BADGE_CLASS[p.status] || ""}">${escapeHtml(AGREEMENT_STATUS_LABELS[p.status] || p.status)}</span>
      <span class="cba-kind">${escapeHtml(kind)}</span>
      <p class="cba-facts">${facts.map(escapeHtml).join(" · ")}</p>
    </header>
    ${value}
    ${
      compact
        ? `${featLine}<details class="cba-more"><summary>Terms and source</summary><p class="cba-summary">${escapeHtml(p.summary)}</p>${terms}${src}</details>`
        : `${terms}<p class="cba-summary">${escapeHtml(p.summary)}</p>${src}<details class="cba-more"><summary>Terms checklist</summary>${featLine}</details>`
    }`;
  li.insertAdjacentHTML("beforeend", fieldEvidenceMarkup(p));
  if (p.delivered) {
    const d = renderDeliveredPanel(p.delivered);
    const target = compact ? li.querySelector(".cba-more") : li;
    target.append(d);
  }
  return li;
}

function renderAgreementsView() {
  const all = agreementRecords();
  const deals = all.filter((p) => p.instrument === "benefit_agreement");
  const signed = deals.filter((p) => p.status === "in_effect");
  const stated = signed.filter((p) => p.value_usd);
  const total = stated.reduce((a, p) => a + p.value_usd, 0);

  const stats = document.getElementById("cba-stats");
  if (stats) {
    const tiles = [
      [all.length, "Agreements and site pledges"],
      [signed.length, "Signed"],
      [deals.filter((p) => p.status === "proposed").length, "Proposed"],
      [deals.filter((p) => p.status === "failed").length, "Rejected or withdrawn"],
      [total ? formatUsd(total) : "N/A", `Stated value of ${stated.length} signed agreements`],
    ];
    stats.innerHTML = tiles
      .map(
        ([v, label]) => `
      <li class="rp-stat">
        <span class="rp-stat-value">${escapeHtml(String(v))}</span>
        <span class="rp-stat-label">${escapeHtml(label)}</span>
      </li>`
      )
      .join("");
  }

  // Key provisions: how many reviewed signed agreements put each term in writing.
  const prov = document.getElementById("cba-provisions");
  if (prov) {
    const tagged = signed.filter((p) => p.agreement_features);
    const rows = AGREEMENT_FEATURES.map((f) => ({
      label: AGREEMENT_FEATURE_LABELS[f],
      value: tagged.filter((p) => p.agreement_features.includes(f)).length,
    })).sort((x, y) => y.value - x.value);
    prov.innerHTML = tagged.length
      ? `<p class="cba-prov-title">Key provisions <span class="muted">in ${tagged.length} signed agreements reviewed</span></p>
         <ul class="cba-prov-chips" role="list">${rows
           .map((r) => `<li class="cba-prov-chip"><span class="cba-prov-num">${r.value}</span> ${escapeHtml(r.label)}</li>`)
           .join("")}</ul>`
      : "";
  }

  const strongest = strongestAgreements();
  setSubtabCount("cba-strongest-count", strongest.length);
  const top = document.getElementById("cba-strongest");
  if (top) {
    // Phones: the first 5 full cards, then a button (#79: ten full cards
    // with nine-term checklists ran ~14 screens).
    const cut = window.matchMedia(SITES_PAGED_QUERY).matches ? CBA_PHONE_FIRST : strongest.length;
    top.replaceChildren(...strongest.slice(0, cut).map((p) => renderAgreementCard(p)));
    if (cut < strongest.length) {
      const li = el("li", "project-list-more");
      const btn = el("button", "btn-ghost", `Show all ${strongest.length}`);
      btn.type = "button";
      btn.addEventListener("click", () => {
        li.replaceWith(...strongest.slice(cut).map((p) => renderAgreementCard(p)));
        focusNth(top, cut);
      });
      li.append(btn);
      top.append(li);
    }
    if (!strongest.length) top.innerHTML = "<li class='muted'>No signed agreements reviewed yet.</li>";
  }

  // Directory, filtered.
  const stSel = document.getElementById("cba-state-filter");
  if (stSel && stSel.dataset.filled !== "1") {
    stSel.dataset.filled = "1";
    const codes = [...new Set(all.map((p) => p.state_code).filter(Boolean))].sort();
    for (const c of codes) stSel.append(new Option(STATE_NAMES[c] || c, c));
  }
  for (const id of ["cba-status-filter", "cba-state-filter", "cba-kind-filter"]) {
    const sel = document.getElementById(id);
    if (sel && sel.dataset.wired !== "1") {
      sel.dataset.wired = "1";
      sel.addEventListener("change", renderAgreementsView);
    }
  }
  const val = (id) => (document.getElementById(id) || {}).value || "";
  const fStatus = val("cba-status-filter");
  const fState = val("cba-state-filter");
  const fKind = val("cba-kind-filter");
  const shown = all
    .filter(
      (p) =>
        (!fStatus || p.status === fStatus) &&
        (!fState || p.state_code === fState) &&
        (!fKind || p.instrument === fKind) &&
        govLevelMatch("policy", p)
    )
    .sort(policySort);
  setSubtabCount("cba-all-count", all.length);
  const meta = document.getElementById("cba-meta");
  if (meta) meta.textContent = `${shown.length} of ${all.length}`;
  const list = document.getElementById("cba-all");
  if (list) {
    list.replaceChildren(...shown.map((p) => renderAgreementCard(p, { compact: true })));
    if (!shown.length) list.innerHTML = "<li class='muted'>Nothing matches these filters.</li>";
  }

  // Terms: each feature, how many signed agreements have it, and which.
  const feats = document.getElementById("cba-features");
  if (feats) {
    const tagged = signed.filter((p) => p.agreement_features);
    feats.innerHTML = AGREEMENT_FEATURES.map((f) => {
      const withIt = tagged.filter((p) => p.agreement_features.includes(f));
      const names = withIt
        .map((p) => `<li><button type="button" class="btn-link cba-jump" data-id="${escapeAttr(p.id)}">${escapeHtml(policyWhere(p))}</button></li>`)
        .join("");
      return `<li class="cba-feature">
        <h3 class="cba-feature-title">${escapeHtml(AGREEMENT_FEATURE_LABELS[f])}</h3>
        <p class="cba-feature-test">${escapeHtml(AGREEMENT_FEATURE_TESTS[f])}</p>
        <p class="cba-feature-count">${withIt.length} of ${tagged.length} signed agreements</p>
        ${names ? `<ul class="cba-feature-who" role="list">${names}</ul>` : ""}
      </li>`;
    }).join("");
    if (feats.dataset.wired !== "1") {
      feats.dataset.wired = "1";
      feats.addEventListener("click", (e) => {
        const b = e.target.closest(".cba-jump");
        if (b) openAgreement(b.dataset.id);
      });
    }
  }
}

// Show one agreement in the directory, opened. Used by Home and the
// "Terms" lists.
function openAgreement(id) {
  activateView("benefits");
  setActiveSubtab("ben", "agreements");
  setActiveSubtab("cba", "all");
  for (const sid of ["cba-status-filter", "cba-state-filter", "cba-kind-filter"]) {
    const sel = document.getElementById(sid);
    if (sel) sel.value = "";
  }
  loadPoliciesData().then(() => {
    renderAgreementsView();
    const card = document.getElementById(`cba-all-${id}`);
    if (!card) return;
    const more = card.querySelector(".cba-more");
    if (more) more.open = true;
    card.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  });
}

// Study is a method, not a US topic. Waste heat reuse remains in International.
const US_POLICY_TOPICS = POLICY_PRINCIPLES.filter((k) => k !== "study" && k !== "heat_reuse");

function pbWhereTag(p) {
  if (p.scope === "company") {
    return (p.company_slugs || [])
      .map((slug) => (state.companiesBySlug.get(slug) || {}).name || slug)
      .join(", ");
  }
  return p.state_code || POLICY_SCOPE_LABELS[p.scope] || "";
}

function topicExample(record, key, isPause) {
  const item = el("li");
  const title = isPause ? record.bill_number || "Pause record" : record.identifier || record.title;
  const btn = el("button", "linkish pb-example-title", title);
  btn.type = "button";
  const where = isPause ? record.jurisdiction : policyWhere(record);
  const status = isPause ? effectiveStatus(record) : POLICY_STATUS_LABELS[record.status];
  const caption = `${where} · ${status}`;
  const meta = el("div", "pb-principle-counts", caption);
  btn.addEventListener("click", async () => {
    // Safari need not focus a clicked button. Establish the return target and
    // abandon delayed opens if focus moves (including into an already-open dialog).
    btn.focus({ preventScroll: true });
    if (!isPause) { showPolicyDetail(record); return; }
    const visit = state.navGen;
    meta.textContent = caption;
    try {
      await loadMoratoriumsData();
      if (state.navGen !== visit || document.activeElement !== btn || !btn.closest("details[open]")) return;
      const full = state.moratoriums.find((m) => m.id === record.id);
      if (!full) throw new Error("Pause record missing: " + record.id);
      showMoratoriumDetail(full);
    } catch (err) {
      console.error("Pause record unavailable:", err);
      meta.textContent = `${caption} · Could not load record. Try again or open the source.`;
    }
  });
  const link = el("a", "pb-source", "Source ↗");
  link.href = record.source_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", `Source: ${record.source_title}`);
  item.append(meta, btn, el("p", "pb-example-term", record.topic_notes[key]), link);
  return item;
}

function renderPolicyPrinciples(all) {
  const ol = document.getElementById("policy-principles");
  if (!ol) return;
  const open = new Set([...ol.querySelectorAll("details[open]")].map((d) => d.parentElement.dataset.principle));
  setSubtabCount("policy-principles-count", US_POLICY_TOPICS.length);
  ol.replaceChildren();
  for (const key of US_POLICY_TOPICS) {
    const recs = all.filter((p) => p.principles.includes(key));
    const li = el("li", "pb-principle");
    li.dataset.principle = key;
    const details = el("details");
    const summary = el("summary", "pb-topic-toggle");
    const live = recs.filter((r) => r.status === "in_effect").length;
    summary.append(
      el("span", "pb-topic-name", POLICY_PRINCIPLE_LABELS[key]),
      el("span", "pb-topic-count", `${recs.length} records · ${live} in effect`)
    );
    const body = el("div", "pb-topic-body");
    details.open = open.has(key);
    details.append(summary, body);
    li.append(details);
    ol.append(li);
    const examples = el("ul", "pb-examples");
    for (const p of recs.filter((r) => r.topic_notes?.[key]).sort(policySort)) {
      examples.append(topicExample(p, key, false));
    }
    for (const m of (state.policyPauseExamples || []).filter((r) => r.topic_notes[key])) {
      examples.append(topicExample(m, key, true));
    }
    body.append(examples);
    const all_ = el("button", "linkish pb-see-all", `View ${recs.length} in Rules →`);
    all_.type = "button";
    all_.addEventListener("click", () => {
      for (const id of POLICY_FILTER_IDS) {
        if (id === "policy-principle-filter") continue;
        const filter = document.getElementById(id);
        if (filter) {
          if (filter.type === "checkbox") filter.checked = false;
          else filter.value = "";
        }
      }
      const sel = document.getElementById("policy-principle-filter");
      if (sel) sel.value = key;
      const more = document.querySelector("#policy-filters .directory-more-filters");
      if (more) more.open = true;
      renderPoliciesTable();
      setActiveSubtab("pol", "rules");
      const dir = document.getElementById("policies-directory");
      if (dir) dir.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    });
    body.append(all_);
  }
}

// Latest actions: a dated timeline across this tab's records plus the
// governor orders filed on the Moratoriums tab (NY EO 62, Texas, Oregon),
// which are state executive actions a reader expects to see here too.
const PB_ACTIONS_MAX = 12;

function pbActionVerb(p) {
  if (p.status === "failed") {
    return /veto/i.test(p.summary) ? "vetoed" : p.instrument === "benefit_agreement" ? "rejected" : "failed";
  }
  if (p.status === "proposed") return "proposed";
  return {
    executive_order: "signed",
    legislation: "enacted",
    regulation: "adopted",
    local_ordinance: "adopted",
    benefit_agreement: "approved",
    company_plan: "published",
  }[p.instrument] || "adopted";
}

function isGovernorMoratorium(m) {
  if (m.jurisdiction_type !== "state" || effectiveStatus(m) !== "enacted") return false;
  const kind = `${m.policy_type || ""} ${m.bill_number || ""}`.toLowerCase();
  return kind.includes("executive order") || kind.includes("directive");
}

function renderPolicyActions(all) {
  const ol = document.getElementById("policy-actions");
  if (!ol) return;
  const items = all
    .filter((p) => p.date && p.scope !== "company")
    .map((p) => ({
      date: p.date,
      where: pbWhereTag(p),
      verb: pbActionVerb(p),
      title: p.title,
      note: null,
      open: () => showPolicyDetail(p),
    }));
  const linkedMoratoriums = new Set(all.map((p) => p.related_moratorium_id).filter(Boolean));
  for (const m of (state.moratoriums || []).filter((item) => effectiveStatus(item) === "enacted" && !linkedMoratoriums.has(item.id))) {
    items.push({
      date: m.enacted_date || m.effective_date,
      where: m.state_code,
      verb: isGovernorMoratorium(m) ? "signed" : "enacted",
      title: `${m.jurisdiction}: ${m.bill_number || "data-center moratorium"}`,
      note: "Moratorium",
      open: () => {
        activateView("moratoriums");
        setActiveSubtab("mor", "directory");
        openWhenStillOn("moratoriums", new Promise(requestAnimationFrame), () => showMoratoriumDetail(m));
      },
    });
  }
  const latest = items
    .filter((it) => it.date)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, PB_ACTIONS_MAX);
  setSubtabCount("policy-actions-count", latest.length);
  ol.replaceChildren(
    ...latest.map((it) => {
      const li = el("li", "pb-action");
      const btn = el("button", "pb-action-btn");
      btn.type = "button";
      const outcomeInTitle =
        new RegExp(`\\b${it.verb}\\b`, "i").test(it.title) ||
        (["failed", "rejected"].includes(it.verb) &&
          /\b(rejected|failed|vetoed|died|tabled|stalled)\b/i.test(it.title));
      btn.append(
        el("span", "pb-action-date", formatActionDate(it.date)),
        el("span", "pb-action-where", it.where),
        el("span", "pb-action-text", outcomeInTitle ? it.title : `${it.title} ${it.verb}`)
      );
      if (it.note) btn.append(el("span", "pb-action-note", it.note));
      btn.addEventListener("click", it.open);
      li.append(btn);
      return li;
    })
  );
}

// --------------------------------------------------------------------------
// BAAJA sub-tab (Pledge and BAAJA > BAAJA, 2026-12-21)
//
// The Pledge sub-tab in miniature, for a law instead of a promise: one status
// sentence, what each title does, every dated action the text requires, the
// records that cite the act, and the standing rules. An action is "taken"
// only when the directed body's own record is curated on it
// (`deadlines[].action`); a passed deadline with none reads as "None
// recorded", never as a failure. Same rule as
// refresh.py::_build_toplines "federal" (Home's Pledge and BAAJA line): the
// newest federal law with deadlines, all of its dated actions. The law's
// data-center sections are rows like any other.
// --------------------------------------------------------------------------
const BAAJA_PAGE = 15;
const baajaView = { law: null, shown: BAAJA_PAGE, wired: false };

function federalLaws(all) {
  return (all || governmentPolicies())
    .filter((p) => p.scope === "federal" && (p.deadlines || []).length)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}

function federalStepStatus(d, today) {
  if (d.action) return ["taken", `Taken ${formatAsOf(d.action.date)}`];
  if (d.date < today) return ["lapsed", "Deadline passed. None recorded"];
  return ["due", "Due"];
}

// The pane's data (policies.json) loads on its first open, not with the tab.
function loadBaajaPane() {
  const status = document.getElementById("baaja-status");
  if (status && !baajaView.law) status.textContent = "Loading…";
  return Promise.all([loadPoliciesData(), loadHomeData().then(renderBaajaCounts)])
    .then(() => renderBaaja())
    .catch((err) => {
      console.error("Could not load BAAJA:", err);
      if (status) status.textContent = "Couldn't load BAAJA. Reload to try again.";
    });
}

// Counts for the sub-tab pills and the BAAJA sections, from home.json, so
// they read before policies.json loads (and while the Pledge is open).
function renderBaajaCounts() {
  const tl = (state.home && state.home.toplines) || {};
  const fe = tl.federal || {}, pl = tl.pledge || {};
  setSubtabCount("pb-pledge-count", pl.signers);
  setSubtabCount("pb-baaja-count", fe.required);
  setAccCount("baaja-parts-count", fe.parts, "part", "parts");
  setAccCount("baaja-actions-count", fe.required, "action", "actions");
  setAccCount("baaja-shows-count", fe.cited, "record", "records");
  setAccCount("baaja-duties-count", fe.duties, "rule", "rules");
}

function baajaPartLabel(part) {
  return [`Division ${part.division}`, part.title].filter(Boolean).join(", ");
}

function baajaMatches(d, q, agency) {
  if (agency && d.authority !== agency) return false;
  if (!q) return true;
  return [d.title, d.authority, d.section, d.quote].filter(Boolean).join(" ").toLowerCase().includes(q);
}

function renderBaaja(all) {
  const root = document.getElementById("subpane-pb-baaja");
  if (!root) return;
  const law = federalLaws(all)[0];
  baajaView.law = law || null;
  const status = document.getElementById("baaja-status");
  if (!law) {
    status.textContent = "No federal law with required actions is recorded.";
    return;
  }
  const today = todayIso();
  const steps = [...law.deadlines].sort((a, b) => a.date.localeCompare(b.date));
  const taken = steps.filter((d) => d.action).length;
  const next = steps.find((d) => !d.action && d.date >= today);

  // Top line, like the Pledge's: one figure, then the next action due.
  const link = el("a", null, `${law.title}, signed ${formatAsOf(law.date)} →`);
  link.href = law.source_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  status.replaceChildren(`${taken} of ${steps.length} required actions taken.`,
    ...(next ? [` Next due ${formatAsOf(next.date)}: ${next.authority}. `] : [" "]), link);

  // What the law does: one row per title, its own words, its sections folded.
  const parts = law.parts || [];
  setAccCount("baaja-parts-count", parts.length, "part", "parts");
  document.getElementById("baaja-parts").replaceChildren(...parts.map((part) => {
    const li = el("li", "baaja-part");
    const sections = el("details", "baaja-sections");
    const list = el("ul", "baaja-section-list");
    for (const sec of part.sections) list.append(el("li", null, `Sec. ${sec.number}. ${sec.heading}`));
    sections.append(el("summary", null, `${part.sections.length} ${part.sections.length === 1 ? "section" : "sections"}`), list);
    li.append(
      el("h4", "fc-step-title", part.heading),
      el("p", "fc-meta", [baajaPartLabel(part), part.section].join(" · ")),
      el("blockquote", "fc-quote", part.quote),
      sections
    );
    return li;
  }));

  // Required actions: all of them, by date; search and agency narrow the list.
  const select = document.getElementById("baaja-agency");
  if (select.options.length <= 1) {
    const counts = new Map();
    for (const d of steps) counts.set(d.authority, (counts.get(d.authority) || 0) + 1);
    for (const name of [...counts.keys()].sort((a, b) => a.localeCompare(b))) {
      const o = el("option", null, `${name} (${counts.get(name)})`);
      o.value = name;
      select.append(o);
    }
  }
  if (!baajaView.wired) {
    baajaView.wired = true;
    const redraw = () => { baajaView.shown = BAAJA_PAGE; drawBaajaActions(); };
    document.getElementById("baaja-q").addEventListener("input", redraw);
    select.addEventListener("change", redraw);
    document.getElementById("baaja-actions-more").addEventListener("click", () => {
      baajaView.shown += 20;
      drawBaajaActions();
    });
  }
  setAccCount("baaja-actions-count", steps.length, "action", "actions");
  drawBaajaActions();

  // Standing rules.
  const duties = law.duties || [];
  setAccCount("baaja-duties-count", duties.length, "rule", "rules");
  document.getElementById("baaja-duties").replaceChildren(...duties.map((d) => {
    const li = el("li", "fc-duty");
    li.append(
      el("h4", "fc-step-title", d.title),
      el("p", "fc-meta", [d.who, d.section].filter(Boolean).join(" · ")),
      el("blockquote", "fc-quote", d.quote)
    );
    return li;
  }));

  // Where it shows up: a record links `implements` only when its own text
  // cites the law (SPEC_BAAJA.md section 3). Nothing is graded.
  const drawShows = () => {
    const edges = ((state.links || {})[`policy:${law.id}`] || []).filter((e) => e.relation === "authorizes");
    setAccCount("baaja-shows-count", edges.length, "record", "records");
    document.getElementById("baaja-shows").replaceChildren(...(edges.length ? edges.map((e) => {
      const li = el("li");
      const fa = el("a", null, recordLabel(e.kind, e.id));
      fa.href = recordHref(e.kind, e.id);
      li.append(el("span", "fc-meta", `${RECORD_KIND_LABELS[e.kind]} · `), fa);
      return li;
    }) : [el("li", "muted", "None recorded.")]));
  };
  if (state.links) drawShows();
  else loadLinksData().then(drawShows).catch((err) => console.error("Failed to load links:", err));
}

function drawBaajaActions() {
  const law = baajaView.law;
  const ol = document.getElementById("baaja-actions");
  if (!law || !ol) return;
  const today = todayIso();
  const q = document.getElementById("baaja-q").value.trim().toLowerCase();
  const agency = document.getElementById("baaja-agency").value;
  const steps = [...law.deadlines].sort((a, b) => a.date.localeCompare(b.date));
  const hits = steps.filter((d) => baajaMatches(d, q, agency));
  const shown = hits.slice(0, baajaView.shown);
  ol.replaceChildren(...shown.map((d) => {
    const [cls, label] = federalStepStatus(d, today);
    const li = el("li", `fc-step is-${cls}`);
    const when = el("time", "fc-step-date", formatAsOf(d.date));
    when.setAttribute("datetime", d.date);
    const body = el("div", "fc-step-body");
    const meta = el("p", "fc-meta", [d.authority, d.section].filter(Boolean).join(" · "));
    body.append(el("h4", "fc-step-title", d.title), meta);
    const chip = el("span", `fc-chip is-${cls}`, label);
    if (cls !== "due") meta.append(" · ", chip);
    if (d.action) {
      const ev = el("a", null, d.action.title);
      ev.href = d.action.url;
      ev.target = "_blank";
      ev.rel = "noopener noreferrer";
      chip.append(". ", ev);
    }
    const quote = el("details", "fc-quote-disc");
    quote.append(el("summary", null, "Quote"), el("blockquote", "fc-quote", d.quote));
    body.append(quote);
    li.append(when, body);
    return li;
  }));
  const status = document.getElementById("baaja-actions-shown");
  status.textContent = !hits.length
    ? "No actions match."
    : hits.length === steps.length && shown.length === hits.length
      ? `${hits.length} actions, by due date`
      : `${shown.length} of ${hits.length} actions`;
  const more = document.getElementById("baaja-actions-more");
  const left = hits.length - shown.length;
  more.hidden = left <= 0;
  more.textContent = `Show ${Math.min(left, 20)} more`;
}

function formatActionDate(iso) {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function renderPoliciesTable() {
  const tbody = document.getElementById("policies-tbody");
  if (!tbody) return;
  const rows = filteredPolicies();
  setSubtabCount("policies-count", (state.policies || []).length + directoryMoratoriumRows().length);
  tbody.innerHTML = "";
  if (!rows.length) {
    tbody.innerHTML =
      "<tr><td colspan='6' class='muted'>No records match the current filters.</td></tr>";
    return;
  }
  for (const p of rows) {
    const tr = document.createElement("tr");
    tr.className = `tariff-status-${p.status === "in_effect" ? "approved" : p.status === "failed" || p.status === "lifted" ? "rejected" : "proposed"}`;
    if (p._kind === "moratorium") tr.classList.add("is-moratorium-row");
    const cbf = p.community_benefits_framework
      ? ` <span class="badge badge-cbf" title="Requires, creates or is a community benefit agreement, fund or host payment">CBF</span>`
      : "";
    const themes = (p.principles || [])
      .map((k) => `<span class="policy-theme">${escapeHtml(POLICY_PRINCIPLE_LABELS[k] || k)}</span>`)
      .join("");
    const deliveredTag = p.delivered
      ? ` <span class="badge policy-delivered delivered-${p.delivered.status}" title="Delivered vs promised">${escapeHtml(DELIVERED_LABELS[p.delivered.status] || p.delivered.status)}</span>`
      : "";
    tr.innerHTML = `
      <td><span class="tariff-row-name">${escapeHtml(p.title)}</span>${cbf}${deliveredTag}${
        p.identifier ? `<span class="tariff-row-type">${escapeHtml(p.identifier)}</span>` : ""
      }</td>
      <td>${p._kind === "moratorium" ? '<span class="badge badge-instrument-moratorium">Moratorium</span>' : escapeHtml(POLICY_INSTRUMENT_LABELS[p.instrument] || p.instrument)}</td>
      <td>${escapeHtml(policyWhere(p))}</td>
      <td><span class="badge ${directoryStatusBadge(p)}">${escapeHtml(directoryStatusLabel(p))}</span></td>
      <td class="policy-date">${escapeHtml(p.date || "Not dated")}</td>
      <td><span class="policy-themes">${themes}</span></td>`;
    tr.tabIndex = 0;
    tr.setAttribute("role", "button");
    tr.setAttribute(
      "aria-label",
      `${p.title}, ${DIRECTORY_INSTRUMENT_LABELS[p.instrument] || p.instrument}, ${directoryStatusLabel(p)}. Open details.`
    );
    const open = () => (p._kind === "moratorium" ? showMoratoriumDetail(p._m) : showPolicyDetail(p));
    tr.addEventListener("click", open);
    tr.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        open();
      }
    });
    tbody.appendChild(tr);
  }
}

function _linkLi(href, text) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.href = String(href);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = `${text} ↗`;
  li.append(a);
  return li;
}

function showPolicyDetail(p) {
  const overlay = document.getElementById("policy-modal");
  const modal = document.getElementById("policy-detail");
  if (!overlay || !modal) return;
  wirePolicyControls();
  const setText = (id, txt) => {
    const node = document.getElementById(id);
    if (node) node.textContent = txt;
  };

  setText("pd-instrument", POLICY_INSTRUMENT_LABELS[p.instrument] || p.instrument);
  setText("pd-title", p.title);
  const badge = document.getElementById("pd-status");
  badge.className = `badge ${POLICY_STATUS_BADGE_CLASS[p.status] || ""}`;
  badge.textContent = POLICY_STATUS_LABELS[p.status] || p.status;
  setText("pd-where", `${policyWhere(p)} · ${POLICY_SCOPE_LABELS[p.scope] || p.scope}`);
  setText("pd-identifier", p.identifier || "Not stated");
  setText("pd-date", p.date || "Not dated");
  const parties = policyParties(p);
  setText("pd-parties", parties.length ? parties.join(", ") : "Not stated");
  setText("pd-value", p.value_usd != null ? formatUsd(p.value_usd) : "Not stated");
  setText(
    "pd-principles",
    (p.principles || []).map((k) => POLICY_PRINCIPLE_LABELS[k] || k).join("; ")
  );
  setText(
    "pd-themes",
    (p.benefit_themes || []).map((t) => THEME_LABELS[t] || t).join(", ") +
      (p.community_benefits_framework ? " · community-benefits framework" : "")
  );
  setText("pd-summary", p.summary);
  mountFieldEvidence("pd-terms", p);
  // Delivered-vs-promised: same panel as the Claims tab. Absent means not
  // yet assessed, so the slot stays hidden rather than showing a placeholder.
  const deliv = document.getElementById("pd-delivered");
  deliv.replaceChildren(...(p.delivered ? [renderDeliveredPanel(p.delivered)] : []));
  deliv.hidden = !p.delivered;

  const terms = document.getElementById("pd-terms");
  terms.replaceChildren(...(p.key_terms || []).map((t) => el("li", null, t)));


  // A deadline the text sets, not a date the agency has announced.
  const dl = document.getElementById("pd-deadlines");
  if (dl) {
    const items = (p.deadlines || []).map((d) => {
      const li = el("li");
      const t = el("time", null, formatAsOf(d.date));
      t.setAttribute("datetime", d.date);
      li.append(t, ` · ${d.authority}: ${d.title}. `, el("q", null, d.quote), d.section ? ` (${d.section})` : "");
      return li;
    });
    document.getElementById("pd-deadlines-list").replaceChildren(...items);
    dl.hidden = !items.length;
  }

  const res = document.getElementById("pd-resources-list");
  res.replaceChildren(_linkLi(p.source_url, p.source_title));
  for (const r of p.resources || []) res.append(_linkLi(r.url, r.title));
  setText("pd-captured", checkedLine(p));
  // Hand off to the matching draft plan, so a reader who found a rule can
  // see how it would be written without switching sections by hand (#72).
  const kind = p.scope === "state" || p.scope === "federal" ? "state" : "county";
  const draftBtn = document.getElementById("pd-draft-btn");
  if (draftBtn) {
    draftBtn.textContent = kind === "state" ? "Open the state draft plan →" : "Open the local (county) draft plan →";
    draftBtn.onclick = () => openDraftPlan(kind);
  }

  state._policyReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.openPolicyId = p.id;
  writePolicyUrl();
  overlay.hidden = false;
  document.body.classList.add("tariff-modal-open");
  modal.scrollTop = 0;
  overlay.scrollTop = 0;
  document.getElementById("policy-detail-close")?.focus();
  renderRelatedRecords("pd-related", "policy", p.id);
  setPermalink("pd-permalink", "policy", p.id);
}

function closePolicyDetail() {
  const overlay = document.getElementById("policy-modal");
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  document.body.classList.remove("tariff-modal-open");
  state.openPolicyId = null;
  writePolicyUrl();
  const ret = state._policyReturnFocus;
  state._policyReturnFocus = null;
  returnFocus(ret);
}

function _policyExportRows(list) {
  return list.map((p) => [
    p.title,
    DIRECTORY_INSTRUMENT_LABELS[p.instrument] || p.instrument,
    POLICY_SCOPE_LABELS[p.scope] || p.scope,
    policyWhere(p),
    p.state_code || "",
    directoryStatusLabel(p),
    p.date || "",
    p.identifier || "",
    policyParties(p).join("; "),
    (p.principles || []).map((k) => POLICY_PRINCIPLE_LABELS[k] || k).join("; "),
    (p.benefit_themes || []).map((t) => THEME_LABELS[t] || t).join("; "),
    p.community_benefits_framework ? "yes" : "no",
    p.value_usd ?? "",
    (p.key_terms || []).join(" | "),
    p.summary,
    String(p.source_url),
    p.delivered ? DELIVERED_LABELS[p.delivered.status] || p.delivered.status : "",
    p.captured_at,
    evidenceJSON(p),
  ]);
}

const POLICY_EXPORT_HEADERS = [
  "Title", "Type", "Level", "Where", "State", "Status", "Date", "Identifier",
  "Parties", "Principles", "Themes", "Community benefits framework", "Stated value (USD)",
  "Key terms", "Summary", "Source", "Delivery assessment", "Captured", "Field evidence (JSON)",
];

function downloadPoliciesCSV() {
  const lines = [POLICY_EXPORT_HEADERS.map(csvCell).join(",")];
  for (const row of _policyExportRows(filteredPolicies())) {
    lines.push(row.map(csvCell).join(","));
  }
  _triggerDownload(lines.join("\r\n"), `policies-and-moratoriums-${localToday()}.csv`);
}

async function exportPoliciesToPDF() {
  const list = filteredPolicies();
  if (!list.length) { alert("No records match the current filters."); return; }
  // The PDF is a reading copy: drop the long columns the CSV carries in full.
  const keep = [0, 1, 3, 5, 6, 9, 13];
  const headers = keep.map((i) => POLICY_EXPORT_HEADERS[i]);
  const rows = _policyExportRows(list).map((r) => keep.map((i) => r[i]));
  const today = localToday();
  await _exportToPDF("Data Center Policies & Community Benefit Agreements", _pdfTable(headers, rows), `policies-and-agreements-${today}.pdf`, list);
}

const _previewScripts = new Map();
function canUsePreviewFiles() {
  return location.protocol === "file:" || !["localhost", "127.0.0.1", "[::1]", "pranava0x0.github.io"].includes(location.hostname);
}
function loadPreviewScript(src) {
  if (!_previewScripts.has(src)) {
    _previewScripts.set(src, new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => { _previewScripts.delete(src); script.remove(); reject(new Error(`Preview asset unavailable: ${src}`)); };
      document.head.append(script);
    }));
  }
  return _previewScripts.get(src);
}
async function previewData(url) {
  if (!/^data\/[a-z_]+(?:\.evidence)?\.json$/.test(url)) throw new Error("Invalid local data path");
  await loadPreviewScript(url.replace(/\.json$/, ".preview.js"));
  const text = window.__DCB_PREVIEW_DATA__?.[url];
  if (typeof text !== "string") throw new Error(`Missing preview data: ${url}`);
  return JSON.parse(text);
}
async function loadViewModule(loader, path, globalKey) {
  if (location.protocol === "file:" && window[globalKey]) return window[globalKey];
  if (location.protocol !== "file:") {
    try { return await loader(); }
    catch (err) {
      if (!canUsePreviewFiles()) throw err;
      console.warn("Module import unavailable in this preview:", err);
    }
  }
  await loadPreviewScript(path.replace(/\.js(?=\?|$)/, ".preview.js"));
  if (!window[globalKey]) throw new Error(`Missing preview module: ${globalKey}`);
  return window[globalKey];
}
async function fetchJson(url) {
  if (location.protocol === "file:") return previewData(url);
  let res;
  try {
    res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  } catch (err) {
    if (!canUsePreviewFiles()) throw err;
    console.warn("JSON request unavailable in this preview:", err);
    return previewData(url);
  }
  return await res.json();
}

// --------------------------------------------------------------------------
// Comparison view rendering
// --------------------------------------------------------------------------

function renderComparisonView() {
  renderMeta();
  renderMatrix();
  renderCompanyCards();
  wireCompanyDetail();
  wireMatrixCsvExport();
  wireBtn("comparison-pdf-btn", exportComparisonToPDF);
}

function renderMeta() {
  // Sub-heading shows last refresh date (set when companies.json loads).
  const el = document.getElementById("meta");
  if (!el) return;
  if (el.dataset.refreshDate) {
    el.textContent = `Last refreshed: ${el.dataset.refreshDate}`;
  }
}

function updateDraftBanner(generatedAt) {
  // Banner removed (v1.16). Wire the date into the topbar sub-heading instead.
  const el = document.getElementById("meta");
  if (el && generatedAt) {
    el.dataset.refreshDate = generatedAt;
    el.textContent = `Last refreshed: ${generatedAt}`;
  }
}

function formatSummaryGW(mw) {
  if (!mw) return "—";
  const gw = mw / 1000;
  if (gw >= 100) return `${Math.round(gw)} GW`;
  if (gw >= 10) return `${gw.toFixed(1)} GW`;
  return `${gw.toFixed(2)} GW`;
}

function formatSummaryUsd(usd) {
  if (!usd) return "—";
  if (usd >= 1e12) return `$${(usd / 1e12).toFixed(2)} T`;
  if (usd >= 1e9) return `$${(usd / 1e9).toFixed(usd >= 100e9 ? 0 : 1)} B`;
  if (usd >= 1e6) return `$${(usd / 1e6).toFixed(0)} M`;
  return `$${usd}`;
}

// Download CSV button on the Comparison view. Long format: one row per
// company × theme (slug, name, theme key, theme label, claim count).
function wireMatrixCsvExport() {
  const btn = document.getElementById("matrix-csv");
  if (!btn || btn.dataset.wired === "1") return;
  btn.dataset.wired = "1";
  btn.addEventListener("click", downloadMatrixCsv);
}

// A view whose payload failed to load says so, with a retry, instead of
// sitting empty with the error only in the console. The line goes at the top
// of the view and is removed the next time the view loads cleanly.
function showViewLoadError(name) {
  const view = document.getElementById(`view-${name}`);
  if (!view) return;
  let line = view.querySelector(":scope > .view-load-error");
  if (!line) {
    line = el("p", "view-load-error", "Could not load this section. ");
    line.setAttribute("role", "status");
    const retry = el("button", "btn-link", "Retry");
    retry.type = "button";
    retry.addEventListener("click", () => activateView(name));
    line.append(retry);
    view.prepend(line);
  }
}

function clearViewLoadError(name) {
  document.querySelector(`#view-${name} > .view-load-error`)?.remove();
}

// One-liner to wire a button by id — guards against double-wiring and missing elements.
function wireBtn(id, handler) {
  const btn = document.getElementById(id);
  if (!btn || btn.dataset.wired === "1") return;
  btn.dataset.wired = "1";
  btn.addEventListener("click", handler);
}

// --------------------------------------------------------------------------
// Pledge landing band (v2)
// --------------------------------------------------------------------------

// Format a date as "Jul 25, 2026". Roster counts are always shown with the day
// they were captured — the roster is a living list, and an undated count reads
// as a permanent fact.
function formatAsOf(iso) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Small DOM builder: el("span", "cls", "text"). Used instead of innerHTML for
// the hero because these tiles interleave data-derived strings with markup,
// and building nodes keeps that categorically un-injectable rather than
// correct-as-long-as-every-interpolation-stays-escaped.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// Render the hero's stat row from whatever data has actually loaded.
//
// Called at three moments — after companies+claims, after projects/responses,
// and after the roster — so it must degrade rather than wait: a tile whose
// payload has not landed shows an em dash instead of blocking the row. That
// keeps the pledge stats visible on first paint without pulling the 124 KB
// roster into it.
// --- who signed: one proportional bar ------------------------------------
//
// A single number ("279") says nothing about the shape of the coalition. The
// bar shows that it is overwhelmingly rural cooperatives, which is the actual
// story of the July expansion and is invisible in a stat tile.
function renderPledgeCoverageBar() {
  const bar = document.getElementById("pledge-coverage-bar");
  const key = document.getElementById("pledge-coverage-key");
  if (!bar || !key) return;
  if (!state.signatoriesLoaded) {
    bar.replaceChildren();
    key.replaceChildren(el("li", "pledge-bar-loading", "Loading roster…"));
    return;
  }

  const counts = signatoryCounts();
  const segments = SIGNATORY_CATEGORIES.map((cat) => ({
    cat,
    n: counts[cat] || 0,
  })).filter((s) => s.n > 0);

  bar.replaceChildren(
    ...segments.map((s) => {
      const seg = el("span", `pledge-bar-seg cat-${s.cat}`);
      seg.style.flexGrow = String(s.n);
      seg.title = `${s.n} ${SIGNATORY_CATEGORY_SHORT[s.cat]}`;
      return seg;
    })
  );
  bar.setAttribute("role", "img");
  bar.setAttribute(
    "aria-label",
    segments
      .map((s) => `${s.n} ${SIGNATORY_CATEGORY_SHORT[s.cat]}`)
      .join(", ")
  );

  key.replaceChildren(
    ...segments.map((s) => {
      const li = el("li", `pledge-bar-key-item cat-${s.cat}`);
      li.append(
        el("span", "pledge-bar-swatch"),
        el("span", "pledge-bar-key-n", String(s.n)),
        el("span", "pledge-bar-key-lbl", SIGNATORY_CATEGORY_SHORT[s.cat] || s.cat)
      );
      return li;
    })
  );
  // Share of ORGANIZATIONS, not of the whole roster — governors are not
  // organizations, and counting them in the denominator understates it.
  const pct = Math.round(((counts.cooperative || 0) / (counts.organizations || 1)) * 100);
  key.append(
    el(
      "li",
      "pledge-bar-note",
      `${pct}% of the organizations that signed are rural electric cooperatives.`
    )
  );
}

// --- what about my state: the 50-state strip ------------------------------
//
// Every state gets a cell, including the ones we hold nothing for. A grid that
// only showed states with data would quietly imply national coverage we do not
// have.
const STATE_STRIP_ORDER = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
];

function renderPledgeStateStrip() {
  const wrap = document.getElementById("pledge-state-strip");
  const keyEl = document.getElementById("pledge-strip-key");
  if (!wrap) return;

  const byCode = new Map(coverageStates().map((s) => [s.code, s]));
  let withRecords = 0;
  let governors = 0;

  wrap.replaceChildren(
    ...STATE_STRIP_ORDER.map((code) => {
      const s = byCode.get(code);
      const records = s
        ? s.projects + s.tariffs + s.moratoriums + s.rate_cases + s.policies
        : 0;
      const gov = Boolean(s && s.governor);
      if (records) withRecords += 1;
      if (gov) governors += 1;

      // Four density steps, not a continuous ramp — the underlying counts are
      // small and a smooth scale would imply precision we don't have.
      const level = records === 0 ? 0 : records <= 2 ? 1 : records <= 6 ? 2 : 3;
      const cell = el("button", `pledge-state-cell lvl-${level}${gov ? " is-gov" : ""}`);
      cell.type = "button";
      cell.dataset.stateCode = code;
      cell.append(el("span", "pledge-state-abbr", code));
      cell.setAttribute(
        "aria-label",
        `${STATE_NAMES[code] || code}: ${records ? `${records} tracked records` : "no tracked records"}` +
          (gov ? ", governor signed the addendum" : "")
      );
      cell.title = cell.getAttribute("aria-label");
      cell.addEventListener("click", () => openStatePanel(code));
      return cell;
    })
  );

  if (keyEl) {
    keyEl.textContent =
      `${withRecords} states with records · ${governors} governors signed (★)`;
  }
}


// --------------------------------------------------------------------------
// Home (v6, 2026-10-08)
//
// Everything Home shows comes from data/home.json, a ~1 KB gzipped digest
// refresh.py builds (_build_home): per-tab numbers, the latest dated events
// across every record type, and announced dates ahead. Home used to load the
// projects + pledge roster + coverage payloads (~90 KB) to show six numbers,
// and opened on pledge figures, which belong to The Pledge tab.
// --------------------------------------------------------------------------

let _homeDataPromise = null;
const HOME_LATEST_PHONE = 4;
function loadHomeData() {
  if (!_homeDataPromise) {
    _homeDataPromise = retryable(fetchJson("data/home.json").then((d) => {
      state.home = d;
      return d;
    }), () => { _homeDataPromise = null; });
  }
  return _homeDataPromise;
}

const HOME_SITE_KIND_LABELS = {
  hearing: "Hearing", vote: "Vote", permit: "Permit", lawsuit: "Lawsuit",
  filing: "Filing", agreement: "Agreement", construction: "Construction", news: "News",
};

// Two data marks on Home, both read from home.json: the assessed pledge
// sites by status, and moratoriums enacted per month. Each carries its
// figures as text for screen readers.
function renderLedgerMarks(tl) {
  const pledge = document.querySelector('[data-mark-for="pledge"]');
  const bs = tl.pledge && tl.pledge.by_status;
  if (pledge && bs) {
    const total = RATEPAYER_STATUSES.reduce((a, k) => a + (bs[k] || 0), 0);
    const bar = el("div", "mark-bar");
    bar.setAttribute("role", "img");
    bar.setAttribute(
      "aria-label",
      RATEPAYER_STATUSES.map((k) => `${bs[k] || 0} ${RATEPAYER_LABELS[k].toLowerCase()}`).join(", ")
    );
    for (const k of RATEPAYER_STATUSES) {
      if (!bs[k]) continue;
      const seg = el("span", `mark-seg mark-seg--${k}`);
      seg.style.flexGrow = String(bs[k]);
      seg.title = `${bs[k]} ${RATEPAYER_LABELS[k]}`;
      bar.append(seg);
    }
    const key = el("p", "mark-key");
    for (const k of RATEPAYER_STATUSES) {
      if (!bs[k]) continue;
      const item = el("span", `mark-key-item mark-key--${k}`, `${RATEPAYER_LABELS[k]} ${bs[k]}`);
      key.append(item);
    }
    pledge.replaceChildren();
    pledge.hidden = true;
  }
  const mor = document.querySelector('[data-mark-for="moratoriums"]');
  const months = tl.moratoriums && tl.moratoriums.monthly;
  if (mor && months && months.length) {
    const max = Math.max(1, ...months.map((m) => m.count));
    const label = (m) => new Date(`${m}-15T12:00:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" });
    const chart = el("div", "mark-cols");
    chart.setAttribute("role", "img");
    chart.setAttribute(
      "aria-label",
      `Moratoriums enacted per month, ${label(months[0].month)} to ${label(months[months.length - 1].month)}: ` +
        months.map((m) => m.count).join(", ")
    );
    for (const m of months) {
      const col = el("span", "mark-col");
      col.style.height = `${Math.max(2, Math.round((m.count / max) * 100))}%`;
      col.title = `${label(m.month)}: ${m.count}`;
      chart.append(col);
    }
    const axis = el("p", "mark-axis");
    axis.append(el("span", "", label(months[0].month)), el("span", "", `${label(months[months.length - 1].month)} to date`));
    mor.replaceChildren(el("p", "mark-cap", "Enacted per month"), chart, axis);
  }
}

// The Pledge tab opens on the same top line Home shows for it.
function renderPledgeStatus() {
  renderBaajaCounts();
  const p = document.getElementById("rp-status");
  const pl = state.home && state.home.toplines && state.home.toplines.pledge;
  if (!p || !pl) return;
  const bs = pl.by_status || {};
  p.textContent =
    `${pl.signers.toLocaleString()} signers${pl.as_of ? ` as of ${formatAsOf(pl.as_of)}` : ""}.`;
}

function renderHome() {
  const h = state.home;
  if (!h) return;
  const t = h.totals;
  const tl = h.toplines || {};
  const fmt = (n) => (Number.isFinite(n) ? n.toLocaleString() : "—");
  const pl = tl.pledge || {}, mo = tl.moratoriums || {}, ag = tl.agreements || {};
  const pw = tl.power || {}, po = tl.policy || {}, fe = tl.federal || {};
  // Each lead number is the number its tab leads with, under the same rule
  // (test_home_card_numbers_match_their_tab). Government actions leads with
  // its first area, Moratoriums.
  const cards = {
    pledge: [pl.signers, "signers"],
    government: [mo.in_force, "moratoriums in force"],
    sites: [t.sites, "sites recorded"],
    companies: [t.companies, "operators"],
    world: [t.international_countries, "countries plus EU rules"],
  };
  for (const [key, [num, sub]] of Object.entries(cards)) {
    const n = document.querySelector(`.home-card-num[data-count-for="${key}"]`);
    const sEl = document.querySelector(`.home-card-sub[data-sub-for="${key}"]`);
    if (n) n.textContent = fmt(num);
    if (sEl) sEl.textContent = sub;
  }
  const join = (parts) => parts.filter(Boolean).join(" · ");
  const lines = {
    // BAAJA counts the whole law (owner, 2026-12-21).
    pledge: fe.required ? `${fmt(fe.taken)} of ${fmt(fe.required)} BAAJA required actions taken` : "",
    government: join([
      po.in_effect != null && `${fmt(po.in_effect)} laws and orders in effect`,
      ag.signed != null && `${fmt(ag.signed)} signed community agreements`,
      pw.pending != null && `${fmt(pw.pending)} rate cases pending`,
      mo.last_90_days != null && `${fmt(mo.last_90_days)} moratoriums in the last 90 days`,
    ]),
    companies: join([
      t.claims != null && `${fmt(t.claims)} published commitments`,
      t.company_plans != null && `${fmt(t.company_plans)} company plans`,
    ]),
    sites: join([
      t.sites_construction != null && `${fmt(t.sites_construction)} under construction`,
      t.sites_operational != null && `${fmt(t.sites_operational)} operational`,
      t.sites_announced != null && `${fmt(t.sites_announced)} announced`,
    ]),
    world: join([
      t.international_policies != null && `${fmt(t.international_policies)} policies`,
      t.international_sites != null && `${fmt(t.international_sites)} sites`,
    ]),
  };
  for (const [key, text] of Object.entries(lines)) {
    const p = document.querySelector(`[data-line-for="${key}"]`);
    if (p) { p.textContent = text; p.hidden = !text; }
  }
  // The digest is built once a day and can outlive its first milestone:
  // fall back to the next unexpired rate-case date in Coming up, or none.
  const today = todayIso();
  const nextStep =
    pw.next && pw.next.date >= today
      ? pw.next
      : (() => {
          const u = (h.upcoming || []).find((x) => x.type === "Rate case" && x.date >= today);
          return u ? { kind: "ratecase", id: u.target.id, title: u.title, date: u.date, place: u.place } : null;
        })();
  // Government actions: the newest dated action of any kind, then the next
  // step a regulator has announced.
  const newestGov = [mo.newest, ag.newest, po.newest].filter((r) => r && r.date)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const latest = {
    // The next BAAJA action leads; the roster date is on the Pledge sub-tab.
    pledge: fe.next && fe.next.date >= today
      ? ["Next BAAJA action", { kind: "baaja", id: "baaja", title: fe.next.title, date: fe.next.date }]
      : pl.as_of ? [`Roster as of ${formatAsOf(pl.as_of)}`, null] : null,
    government: newestGov ? ["Newest", newestGov] : null,
    tariffs: nextStep ? ["Next step", nextStep] : null,
  };
  for (const [key, v] of Object.entries(latest)) {
    const p = document.querySelector(`[data-latest-for="${key}"]`);
    if (!p) continue;
    if (!v) { p.replaceChildren(); continue; }
    const [label, ref] = v;
    if (!ref) { p.replaceChildren(el("span", "ledger-label", label)); continue; }
    const btn = el("button", "ledger-ref");
    btn.type = "button";
    btn.dataset.kind = ref.kind;
    const place = ref.place ? `, ${ref.place}` : "";
    // The label sits inside the button so a long title wraps under it
    // instead of leaving the label stranded on a line of its own.
    btn.append(el("span", "ledger-label", label));
    if (ref.date) {
      const time = el("time", "ledger-ref-date", formatAsOf(ref.date));
      time.setAttribute("datetime", ref.date);
      btn.append(time);
    }
    btn.append(el("span", "ledger-ref-title", ref.title + place));
    btn.addEventListener("click", () => openHomeTarget({ kind: ref.kind, id: ref.id }));
    p.replaceChildren(btn);
  }
  renderLedgerMarks(tl);
  const feed = (ol, items, empty) => {
    if (!ol) return;
    if (!items.length) {
      ol.replaceChildren(el("li", "muted", empty));
      return;
    }
    ol.replaceChildren(
      ...items.map((it) => {
        const li = el("li", "feed-item");
        const btn = el("button", "feed-btn");
        btn.type = "button";
        const kind = it.type === "Site" ? `Site · ${HOME_SITE_KIND_LABELS[it.subtype] || ""}` : it.type;
        btn.append(
          el("time", "feed-date", formatAsOf(it.date)),
          el("span", "feed-title", it.title),
          el("span", "feed-place", [kind, it.place ? STATE_NAMES[it.place] || it.place : ""].filter(Boolean).join(" · "))
        );
        btn.querySelector("time").setAttribute("datetime", it.date);
        btn.dataset.kind = it.target.kind;
        btn.addEventListener("click", () => openHomeTarget(it.target));
        li.append(btn);
        return li;
      })
    );
  };
  const latestEl = document.getElementById("home-latest-list");
  feed(latestEl, h.latest, "Nothing recorded yet.");
  // Phones show the first HOME_LATEST_PHONE items (CSS hides the rest while
  // .is-capped is set) so "Coming up" stays within reach; one tap shows all.
  const more = document.getElementById("home-latest-more");
  const hidden = h.latest.length - HOME_LATEST_PHONE;
  if (latestEl && more) {
    const expanded = latestEl.dataset.expanded === "1";
    latestEl.classList.toggle("is-capped", hidden > 0 && !expanded);
    more.hidden = hidden <= 0 || expanded;
    more.textContent = `Show ${hidden} more`;
    if (more.dataset.wired !== "1") {
      more.dataset.wired = "1";
      more.addEventListener("click", () => {
        latestEl.dataset.expanded = "1";
        latestEl.classList.remove("is-capped");
        more.hidden = true;
      });
    }
  }
  // The digest is built once a day; drop anything whose date has since passed.
  feed(
    document.getElementById("whats-next-list"),
    h.upcoming.filter((u) => u.date >= today),
    "No announced dates ahead."
  );
  document.dispatchEvent(new CustomEvent("dcb:home-ready"));
}

// A feed item opens the record it describes, not just its tab.
// Open a detail once its payload lands, unless the reader has navigated
// since (Back, another tab): a late callback must not pop a modal over the
// wrong view (Codex review of #77). Call right after activateView.
function openWhenStillOn(view, ready, open) {
  const gen = state.navGen;
  Promise.resolve(ready)
    .then(() => {
      if (state.navGen === gen && state.activeView === view) open();
    })
    .catch((err) => console.error(`Failed to load ${view} detail:`, err));
}

function openHomeTarget(target) {
  if (!target) return;
  if (target.kind === "site") {
    state.pendingProjectId = target.id;
    activateView("explorer");
    if (state.explorerLoaded) selectProject(target.id);
  } else if (target.kind === "moratorium") {
    activateView("moratoriums");
    setActiveSubtab("mor", "directory");
    openWhenStillOn("moratoriums", loadMoratoriumsData(), () => {
      const m = state.moratoriums.find((x) => x.id === target.id);
      if (m) showMoratoriumDetail(m);
    });
  } else if (target.kind === "policy") {
    setActiveSubtab("pol", "rules");
    activateView("policies");
    openWhenStillOn("policies", loadPoliciesData(), () => {
      const pol = (state.policies || []).find((x) => x.id === target.id);
      if (pol) showPolicyDetail(pol);
    });
  } else if (target.kind === "agreement") {
    openAgreement(target.id);
  } else if (target.kind === "ratecase") {
    openRateCase(target.id);
  } else if (target.kind === "roster") {
    goToPledgeTarget("roster");
  } else if (target.kind === "baaja") {
    goToPledgeTarget("baaja");
  }
}

// Open the rate-case list on one case: clear the status filter so it is
// listed, then scroll to it and flag it for the reader.
function openRateCase(id) {
  goToPledgeTarget("ratecases");
  const sel = document.getElementById("rc-status-filter");
  loadTariffsData().then(() => {
    if ((sel && sel.value) || state.govLevel) {
      if (sel) sel.value = "";
      if (state.govLevel) setGovLevel("");
      renderRateCases();
    }
    state.rcTarget = id;
    const li = document.getElementById(`rc-${id}`);
    if (!li) return;
    li.classList.add("is-target");
    setRecordUrl("rate_case", id);
    li.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  });
}

// Every hero affordance (stat tiles + pathway cards) routes through one place,
// so a new entry point only has to name a target rather than know how views
// and anchors work.
const PLEDGE_TARGETS = {
  // Targets the <details>, NOT its #rp-roster-section wrapper:
  // openAccordionsFor() walks ancestors, so a target pointing at the
  // wrapper leaves the disclosure shut. test_every_pledge_target_lands_open
  // guards the whole table against that mistake.
  roster: { view: "ratepayer", anchor: "rp-roster-details" },
  coverage: { view: "ratepayer", anchor: "rp-coverage-section" },
  commitments: { view: "ratepayer", anchor: "rp-commitments-section" },
  // The old Federal compliance band is the BAAJA sub-tab now.
  federal: { view: "ratepayer", anchor: null, subtab: { group: "pb", key: "baaja" } },
  baaja: { view: "ratepayer", anchor: null, subtab: { group: "pb", key: "baaja" } },
  // `subtab` pins the cohort this entry point PROMISES. The Overview's
  // "Which sites have real evidence?" card means the assessed, five-commitment
  // scorecard -- but the cohort persists across navigations, so a reader who
  // last looked at "Never signed" was being handed that instead. Ordinary tab
  // switches still preserve whatever cohort the reader chose; only a target
  // that names one overrides it.
  scorecard: {
    view: "ratepayer",
    anchor: "rp-scorecard-section",
    subtab: { group: "rp-sites", key: "assessed" },
  },
  states: { view: "ratepayer", anchor: "rp-coverage-section" },
  explorer: { view: "explorer", anchor: null },
  world: { view: "world", anchor: null },
  ratecases: {
    view: "tariffs",
    anchor: "rate-cases-section",
    subtab: { group: "tar", key: "ratecases" },
  },
  elections: { view: "elections", anchor: null },
  // Anchor-less tab landings for the Home "Explore the record" cards.
  pledge: { view: "ratepayer", anchor: null },
  companies: { view: "comparison", anchor: null },
  tariffs: { view: "tariffs", anchor: null },
  policies: { view: "policies", anchor: null },
  moratoriums: { view: "moratoriums", anchor: null },
  agreements: { view: "benefits", anchor: null, subtab: { group: "ben", key: "agreements" } },
  benefits: { view: "benefits", anchor: null, subtab: { group: "ben", key: "agreements" } },
};

// --------------------------------------------------------------------------
// Accordions (.acc)
//
// One collapsible-section component, shared by every tab — see the ACCORDION
// block in styles.css for the markup contract. Two helpers keep the rest of
// the app from having to know it's a <details>.
// --------------------------------------------------------------------------

// Write the "N sites" chip in an accordion's summary, so a collapsed panel
// still says how much is inside. A count of 0 clears the chip rather than
// rendering "0" — .acc-count:empty hides it, and an empty panel's own body
// copy is the honest place to explain the absence.
function setAccCount(id, n, singular, plural, note) {
  const el = document.getElementById(id);
  if (!el) return;
  // ZERO IS A RESULT; missing is not. A truthiness check erased the chip on
  // both, so a directory filtered down to nothing lost its "0 records" the
  // moment the reader collapsed it -- indistinguishable from a count that
  // never loaded. Only a non-number clears.
  if (!Number.isFinite(n)) {
    el.textContent = "";
    return;
  }
  // Naive +"s" produced "302 signatorys" / "13 companys" in the first cut, so
  // any noun that doesn't pluralize by suffix passes its plural explicitly.
  const noun = n === 1 ? singular : plural || `${singular}s`;
  // `note` carries the as-of date for counts sourced from an external list.
  // DESIGN.md: a count from an external source must render its as-of date --
  // an undated "302" reads as a permanent fact about a living roster. The
  // as-of text also lives in the roster's body copy, but that is INSIDE the
  // collapsed panel, which is exactly when the chip is the only thing showing.
  el.textContent = `${n} ${noun}${note ? ` · ${note}` : ""}`;
}

// "as of <date>" for roster-derived counts, or "" before the roster lands.
function rosterAsOfNote() {
  return state.rosterAsOf ? `as of ${formatAsOf(state.rosterAsOf)}` : "";
}

// Expand the accordion containing `node` (and any accordion containing THAT,
// for the roster's nested case). Deep links and the Overview pathway cards
// both scroll to sections that may be collapsed; without this the scroll
// lands on a closed bar and reads as a dead link.
function openAccordionsFor(node) {
  for (let el = node; el; el = el.parentElement) {
    if (el.tagName === "DETAILS" && el.classList.contains("acc")) el.open = true;
  }
}

// --------------------------------------------------------------------------
// Sub-tabs
//
// For sections that are ALTERNATIVES rather than a sequence — see the SUB-TABS
// block in styles.css for when to reach for this instead of an accordion.
//
// Same drift-safe shape as DETAIL_TABS: everything iterates this constant, so
// adding a cohort means adding markup + one array entry, and nothing else has
// to be taught the new key. Ids are conventional:
//   button  subtab-<group>-<key>
//   panel   subpane-<group>-<key>
// --------------------------------------------------------------------------

const SUBTAB_GROUPS = {
  // Pledge and BAAJA (owner, 2026-12-21): two equal sub-tabs under one tab.
  pb: ["pledge", "baaja"],
  "rp-sites": ["assessed", "unassessed", "pre-pledge", "non-signatory"],
  co: ["profiles", "commitments", "plans", "footprint"],
  sites: ["map", "contested", "states"],
  tar: ["tariffs", "ratecases", "elements"],
  // Community agreements share the Policy view; pauses have their own directory.
  pol: ["principles", "latest", "rules"],
  ben: ["agreements", "plans", "compare"],
  mor: ["directory", "map", "trends"],
  cba: ["strongest", "all", "features", "drafts", "evidence"],
  world: ["countries", "instruments", "sites"],
};

// v5: a view-level sub-tab group owns the part of the hash after the slash,
// so `#tariffs/tariffs` or `#explorer/contested` deep-links a pane. The first
// key is the default and keeps the bare hash. rp-sites is a group INSIDE a
// section of The Pledge, not the view's own strip, so it stays out of the URL.
const VIEW_SUBTAB_GROUP = {
  ratepayer: "pb",
  comparison: "co",
  explorer: "sites",
  tariffs: "tar",
  policies: "pol",
  benefits: "ben",
  moratoriums: "mor",
  world: "world",
};

// Last-clicked sub-tab per group, for this session only. Same reasoning as
// _lastDetailTab: a reader comparing cohorts across re-renders shouldn't be
// snapped back, but a reload should land on the primary cohort rather than
// whatever they last poked at.
const _activeSubtab = {};

function setActiveSubtab(group, key) {
  const keys = SUBTAB_GROUPS[group];
  if (!keys) return;
  if (!keys.includes(key)) key = keys[0];
  const prevKey = _activeSubtab[group];
  _activeSubtab[group] = key;
  for (const k of keys) {
    const btn = document.getElementById(`subtab-${group}-${k}`);
    const pane = document.getElementById(`subpane-${group}-${k}`);
    const active = k === key;
    if (btn) {
      btn.setAttribute("aria-selected", active ? "true" : "false");
      // Roving tabindex, per the ARIA tablist pattern: Tab enters the strip
      // once and lands on the ACTIVE tab; ArrowLeft/Right move within it.
      // Leaving every tab at 0 puts seven stops in the tab order.
      btn.tabIndex = active ? 0 : -1;
    }
    if (pane) pane.hidden = !active;
  }
  syncSubtabHash(group);
  if (group === "pb" && state.activeView === "ratepayer" && prevKey !== key) {
    if (key === "baaja") loadBaajaPane();
    else {
      loadHomeData().then(renderPledgeStatus).catch((err) => console.error("Failed to load pledge status:", err));
      loadAggregateView().catch((err) => console.error("Failed to load totals tables:", err));
      loadRatepayerView().catch((err) => console.error("Failed to load ratepayer view:", err));
    }
  }
  if (group === "world" && state.activeView === "world") renderWorldPane(key);
  if (group === "co" && key === "plans" && state.activeView === "comparison") {
    loadPoliciesData().then(renderCompanyPlans).catch((err) => console.error("Could not load company plans:", err));
  }
  if (group === "mor" && state.activeView === "moratoriums") loadMoratoriumPane(key);
  if (group === "pol" && state.activeView === "policies") loadPolicyPane(key);
  if (group === "ben" && state.activeView === "benefits") loadBenefitsPane(key);
  if (group === "cba" && (key === "drafts" || key === "evidence")) loadPlanningGuide(key);
  document.dispatchEvent(new CustomEvent("dcb:subtab", { detail: { group, key } }));
}

const policyErrors = new Set();
function showPolicyLoadError() {
  const key = _activeSubtab.pol || SUBTAB_GROUPS.pol[0];
  const missing = [];
  if (policyErrors.has("rules") && ["principles", "rules", "latest"].includes(key)) missing.push("rules");
  if (policyErrors.has("pauses") && key === "latest") missing.push("pauses");
  document.getElementById("policy-pane-error").hidden = !missing.length;
  document.getElementById("policy-error-message").textContent = missing.length ? `Could not load ${missing.join(" or ")}.` : "";
}

function loadMoratoriumPane(key) {
  loadMoratoriumsData().then(() => {
    document.getElementById("mor-load-error").hidden = true;
  }).catch((err) => {
    console.error("Could not load moratoriums:", err);
    document.getElementById("mor-load-error").hidden = false;
  });
  if (key === "map") loadJurisdictionMap();
}

function loadPolicyPane(key) {
  showPolicyLoadError();
  if (key !== "latest" && key !== "rules") return;
  // Latest merges governor pauses in; Rules lists every moratorium beside
  // the policies (v7). Topics and Agreements never need the payload.
  loadMoratoriumsData().then(() => {
    policyErrors.delete("pauses");
    if (state.policies.length) renderPolicyStats(governmentPolicies());
    renderPolicyActions(governmentPolicies());
    if (state.policies.length) refreshDirectoryWithMoratoriums();
    showPolicyLoadError();
  }).catch((err) => {
    console.error("Could not load pause records:", err);
    policyErrors.add("pauses");
    showPolicyLoadError();
  });
}

// Open Benefit Agreements → Draft plans on the county or state draft.
function openDraftPlan(kind) {
  closePolicyDetail();
  activateView("benefits");
  setActiveSubtab("ben", "agreements");
  setActiveSubtab("cba", "drafts");
  (_planningGuidePromise || Promise.reject(new Error("guide not loading")))
    .then(() => {
      const sel = document.getElementById("draft-plan-kind");
      if (!sel || sel.value === kind) return;
      sel.value = kind;
      sel.dispatchEvent(new Event("change"));
    })
    // loadPlanningGuide already shows the failure in the pane.
    .catch(() => {});
}

let _planningGuidePromise = null;
let _planningGuideRetries = 0;
const _planningGuidesRendered = new Set();
function loadPlanningGuide(key) {
  if (_planningGuidesRendered.has(key)) return;
  const root = document.getElementById(`subpane-cba-${key}`);
  if (!_planningGuidePromise) {
    // Browsers cache a failed module fetch by URL; a new URL permits retry.
    const path = _planningGuideRetries ? `./community-plans.js?v=20261128b&retry=${_planningGuideRetries}` : "./community-plans.js?v=20261128b";
    _planningGuidePromise = loadViewModule(() => import(path), path, "__PLANNING_GUIDE__").catch((err) => {
      _planningGuidePromise = null;
      _planningGuideRetries += 1;
      throw err;
    });
  }
  _planningGuidePromise.then((guide) => {
    if (_planningGuidesRendered.has(key)) return;
    if (key === "drafts") guide.renderPlans(root, state.draftKind, (kind) => {
      state.draftKind = kind;
      writeBenefitsUrl();
    });
    else guide.renderEvidence(root);
    _planningGuidesRendered.add(key);
  }).catch((err) => {
    console.error("Failed to load planning guide:", err);
    root.replaceChildren(el("p", "muted", "Couldn't load this guide. Select another pane, then return to retry."));
  });
}

// Write the active pane into the hash for the view that owns `group`, but
// only while that view is showing -- a sub-tab set programmatically on a
// hidden view must not clobber the current view's hash.
function syncSubtabHash(group) {
  if (group === "cba" && state.activeView === "benefits" && benefitsPane() === "agreements") { writeBenefitsUrl(); return; }
  const view = Object.keys(VIEW_SUBTAB_GROUP).find((v) => VIEW_SUBTAB_GROUP[v] === group);
  if (!view || state.activeView !== view) return;
  if (view === "explorer") {
    writeFiltersToUrl();
    return;
  }
  if (view === "policies") {
    writePolicyUrl();
    return;
  }
  if (view === "benefits") {
    writeBenefitsUrl();
    return;
  }
  const target = VIEWS.find((v) => v.name === view);
  const key = _activeSubtab[group];
  // BAAJA has its own short hash, owned by the Pledge and BAAJA tab.
  const hash = group === "pb" && key === "baaja" ? BAAJA_HASH
    : key && key !== SUBTAB_GROUPS[group][0] ? `${target.hash}/${key}` : target.hash;
  if (window.location.hash !== hash || window.location.search) {
    history.replaceState(null, "", window.location.pathname + hash);
  }
}

// "#tariffs/elements" -> { view, key }, or null for any other hash shape.
const BAAJA_HASH = "#baaja";
function parseSubtabHash(hash) {
  if (hash === BAAJA_HASH) return { view: "ratepayer", group: "pb", key: "baaja" };
  // #benefits/drafts: an agreements pane named straight off the tab.
  const nested = /^#benefits\/([a-z]+)$/.exec(hash || "");
  if (nested && SUBTAB_GROUPS.cba.includes(nested[1])) return { view: "benefits", group: "ben", key: "agreements", agreement: nested[1] };
  const m = /^#([a-z]+)\/([a-z-]+)$/.exec(hash || "");
  if (!m) return null;
  const group = VIEW_SUBTAB_GROUP[m[1]];
  if (!group || !SUBTAB_GROUPS[group].includes(m[2])) return null;
  return { view: m[1], group, key: m[2] };
}

// --------------------------------------------------------------------------
// Community benefits (2026-11-23): agreements, draft plans and the
// side-by-side comparison under one tab. Agreements read policies.json;
// Plans inlines community-benefits.html's content; Compare is the civic
// comparison that used to be its own view.
// --------------------------------------------------------------------------
function benefitsPane() {
  return _activeSubtab.ben || SUBTAB_GROUPS.ben[0];
}

function compareActive() {
  return state.activeView === "benefits" && benefitsPane() === "compare";
}

function writeBenefitsUrl() {
  if (state.activeView !== "benefits" || state._routing) return;
  const key = _activeSubtab.ben || SUBTAB_GROUPS.ben[0];
  const params = new URLSearchParams();
  let hash = "#benefits";
  if (key === "agreements") {
    const cba = _activeSubtab.cba;
    if (cba && cba !== SUBTAB_GROUPS.cba[0]) hash += "/" + cba;
    if (cba === "drafts" && state.draftKind === "state") params.set("p-draft", "state");
  } else {
    hash += "/" + key;
    if (key === "compare" && civic.selected.length) params.set("records", civic.selected.join(","));
  }
  const qs = params.toString();
  history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : "") + hash);
}

function wireBenefitsRetry() {
  wireBtn("ben-retry", () => loadBenefitsPane(benefitsPane()));
}

function loadBenefitsPane(key) {
  wireBenefitsRetry();
  if (key === "agreements") {
    loadPoliciesData()
      .then(() => {
        document.getElementById("ben-load-error").hidden = true;
        setSubtabCount("policy-agreements-count", agreementRecords().length);
        if (state.activeView === "benefits" && benefitsPane() === "agreements") renderAgreementsView();
      })
      .catch((err) => {
        // Without this the pane reads as an empty directory (Codex on #150).
        console.error("Failed to load agreements:", err);
        document.getElementById("ben-load-error").hidden = false;
      });
    const cba = _activeSubtab.cba;
    if (cba === "drafts" || cba === "evidence") loadPlanningGuide(cba);
  } else if (key === "plans") {
    loadPlans();
  } else if (key === "compare") {
    civicRenderCompare();
  }
}

// Same controls the standalone page builds after </main> (Codex on #150):
// each draft gets its PDF, an editable .txt and a way back to the picker.
const PLANS_PAGE_URL = "https://pranava0x0.github.io/datacenterpolicytracker/community-benefits.html";
function planDraftText(section) {
  return Array.from(section.querySelectorAll("h2, h3, p:not(.bp-actions), dt, dd, li"), (node) => {
    const copy = node.cloneNode(true);
    for (const a of copy.querySelectorAll("a")) {
      const href = a.dataset.origHref || a.getAttribute("href");
      a.append(" (" + new URL(href, PLANS_PAGE_URL).href + ")");
    }
    return copy.textContent.trim();
  }).join("\n\n");
}

function addPlanDownloads(root) {
  for (const article of root.querySelectorAll("article")) {
    const heading = article.querySelector("h2");
    if (!heading) continue;
    const key = article.id.replace(/^bp-/, "");
    const actions = el("p", "bp-actions");
    const button = el("button", "btn-link", `Download ${heading.textContent.toLowerCase()} draft (.txt)`);
    button.type = "button";
    button.addEventListener("click", () => {
      const parts = [article, ...["common", "pause", "sources"].map((id) => document.getElementById("bp-" + id))].filter(Boolean);
      const text = "Data center community benefits plans\n" + PLANS_PAGE_URL + "#" + key + "\n\n" + parts.map(planDraftText).join("\n\n");
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = key + "-community-benefits-draft.txt";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    const pdf = article.querySelector(".bp-pdf a");
    if (pdf) actions.append(pdf, " · ");
    actions.append(button, " · ");
    article.querySelector(".bp-pdf")?.remove();
    const back = el("a", "", "Choose another draft");
    back.href = "community-benefits.html#choose";
    back.dataset.planAnchor = "bp-choose";
    actions.append(back);
    heading.after(actions);
  }
}

// The plans page stays a standalone, shareable document (PDF links, print,
// #rural anchors); this pane shows the same content inside the tracker.
let _plansPromise = null;
function loadPlans() {
  const root = document.getElementById("ben-plans");
  if (!root || root.dataset.loaded === "1") return _plansPromise;
  if (!_plansPromise) {
    _plansPromise = (async () => {
      if (typeof window.__DCB_PLANS_HTML__ === "string") return window.__DCB_PLANS_HTML__;
      if (location.protocol !== "file:") {
        try {
          const response = await fetch("community-benefits.html");
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return await response.text();
        } catch (error) {
          if (!canUsePreviewFiles()) throw error;
        }
      }
      await loadPreviewScript("community-benefits.html.js");
      if (typeof window.__DCB_PLANS_HTML__ !== "string") throw new Error("Missing preview plans");
      return window.__DCB_PLANS_HTML__;
    })()
      .then((html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const main = doc.querySelector("main");
        if (!main) throw new Error("plans page has no <main>");
        main.querySelector(".bp-intro h1")?.remove();
        for (const node of main.querySelectorAll("[id]")) node.id = "bp-" + node.id;
        for (const node of main.querySelectorAll("[aria-labelledby]")) {
          node.setAttribute("aria-labelledby", "bp-" + node.getAttribute("aria-labelledby"));
        }
        for (const a of main.querySelectorAll("a[href]")) {
          const href = a.getAttribute("href");
          a.dataset.origHref = href; // the text download cites the page's own URLs
          if (href.startsWith("#")) {
            // In-page anchors scroll within the pane; the tracker owns the hash.
            a.setAttribute("href", "community-benefits.html" + href);
            a.dataset.planAnchor = "bp-" + href.slice(1);
          } else if (href.startsWith("index.html#")) {
            a.setAttribute("href", href.slice("index.html".length));
          }
        }
        root.replaceChildren(...main.childNodes);
        addPlanDownloads(root);
        root.dataset.loaded = "1";
        root.addEventListener("click", (e) => {
          const a = e.target.closest?.("a[data-plan-anchor]");
          if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
          const target = document.getElementById(a.dataset.planAnchor);
          if (!target) return;
          e.preventDefault();
          const heading = target.querySelector("h2, h3") || target;
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
          heading.scrollIntoView({ behavior: "instant", block: "start" });
        });
      })
      .catch((err) => {
        _plansPromise = null;
        console.error("Failed to load plans:", err);
        root.replaceChildren(
          el("p", "muted", "Couldn't load the plans here. "),
          Object.assign(el("a", "", "Open them on their own page"), { href: "community-benefits.html" })
        );
      });
  }
  return _plansPromise;
}

function selectUserSubtab(group, key) {
  const owner = Object.keys(VIEW_SUBTAB_GROUP).find(view => VIEW_SUBTAB_GROUP[view] === group)
    || (group === "cba" ? "benefits" : group === "rp-sites" ? "ratepayer" : null);
  if (owner && state.activeView !== owner) activateView(owner);
  if (group === "cba") setActiveSubtab("ben", "agreements");
  if (group === "world") state.pendingCountry = null;
  setActiveSubtab(group, key);
}

function syncSectionNavigation() {
  const areas = document.getElementById("gov-areas");
  if (areas) areas.hidden = !GOV_VIEWS.includes(state.activeView);
  for (const nav of document.querySelectorAll('.section-navigation')) {
    nav.hidden = nav.dataset.view !== state.activeView;
    if (!nav.hidden && areas && GOV_VIEWS.includes(nav.dataset.view)) {
      if (areas.parentElement !== nav) nav.prepend(areas);
      const row = nav.querySelector(".section-navigation-row");
      if (row) row.hidden = !row.children.length;
      // Keep the open area in sight when the row scrolls on a phone.
      const current = areas.querySelector('[aria-current="page"]');
      if (current) {
        const left = current.offsetLeft - areas.offsetLeft;
        if (left < areas.scrollLeft || left + current.offsetWidth > areas.scrollLeft + areas.clientWidth) areas.scrollLeft = Math.max(0, left - 16);
      }
    }
    const nested = nav.querySelector('[data-group="cba"]');
    if (nested) nested.hidden = benefitsPane() !== "agreements";
    // The site cohorts belong to the Pledge sub-tab.
    const cohorts = nav.querySelector('[data-group="rp-sites"]');
    if (cohorts) cohorts.hidden = (_activeSubtab.pb || SUBTAB_GROUPS.pb[0]) !== "pledge";
  }
}

function wireSectionNavigation() {
  for (const view of VIEWS) {
    const groups = Object.entries(SUBTAB_GROUPS).filter(([group]) =>
      VIEW_SUBTAB_GROUP[view.name] === group || (view.name === "benefits" && group === "cba")
      || (view.name === "ratepayer" && group === "rp-sites"));
    if (!groups.length && !GOV_VIEWS.includes(view.name)) continue;
    const nav = el("div", "section-navigation");
    nav.id = `sections-${view.name}`;
    nav.dataset.view = view.name;
    nav.hidden = true;
    nav.setAttribute("role", "region");
    nav.setAttribute("aria-label", `${document.getElementById(view.tab).textContent.trim()} sections`);
    // Government actions: its areas take the first row, so the open area's
    // own strips share one scrolling row beneath them.
    const host = GOV_VIEWS.includes(view.name) ? nav.appendChild(el("div", "section-navigation-row")) : nav;
    for (const [group, keys] of groups) {
      const strip = document.getElementById(`subtab-${group}-${keys[0]}`)?.closest('[role="tablist"]');
      if (!strip) continue;
      strip.className = "section-navigation-group";
      strip.dataset.group = group;
      for (const key of keys) strip.append(document.getElementById(`subtab-${group}-${key}`));
      strip.setAttribute("aria-orientation", "horizontal");
      host.append(strip);
    }
    document.querySelector('.primary-nav').append(nav);
    const section = document.getElementById(view.section);
    if (!section.querySelector(".rp-stats, .hero-status")) {
      const source = nav.querySelector(".subtab-count[id]");
      if (source) {
        const line = el("p", "hero-status");
        line.dataset.countSource = source.id;
        // The count is of records, not of the tab's name ("17 companies").
        line.dataset.countLabel = { comparison: "companies", world: "countries", explorer: "sites" }[view.name]
          || document.getElementById(view.tab).textContent.trim().toLowerCase();
        section.querySelector(".hero")?.after(line);
      }
    }
  }
  for (const btn of document.querySelectorAll("#gov-level button")) {
    btn.addEventListener("click", () => setGovLevel(btn.dataset.level || ""));
  }
  document.addEventListener("dcb:subtab", syncSectionNavigation);
  syncSectionNavigation();
}

function wireSubtabs() {
  for (const btn of document.querySelectorAll("[data-guide-target]")) {
    btn.addEventListener("click", () => {
      activateView("benefits");
      setActiveSubtab("cba", btn.dataset.guideTarget);
      setActiveSubtab("ben", "agreements");
      const key = btn.dataset.guideTarget;
      const ready = key === "strongest" ? loadPoliciesData() : _planningGuidePromise;
      openWhenStillOn("benefits", ready, () => {
        if (benefitsPane() !== "agreements" || _activeSubtab.cba !== key) return;
        const pane = document.getElementById(`subpane-cba-${key}`);
        const target = key === "strongest" ? pane.querySelector(".cba-title") : pane;
        if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
          target.scrollIntoView({ block: "start", behavior: "instant" });
        }
      });
    });
  }
  for (const [group, keys] of Object.entries(SUBTAB_GROUPS)) {
    for (const key of keys) {
      const btn = document.getElementById(`subtab-${group}-${key}`);
      if (!btn || btn.dataset.wired === "1") continue;
      btn.dataset.wired = "1";
      btn.addEventListener("click", () => selectUserSubtab(group, key));
      // Arrow keys move between tabs in a tablist, per the ARIA pattern.
      btn.addEventListener("keydown", (e) => {
        const delta = ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 0;
        if (!delta) return;
        e.preventDefault();
        const next = keys[(keys.indexOf(key) + delta + keys.length) % keys.length];
        selectUserSubtab(group, next);
        const nextBtn = document.getElementById(`subtab-${group}-${next}`);
        if (nextBtn) nextBtn.focus();
      });
    }
  }
}

// Bare number for a sub-tab pill. setAccCount's "39 sites" phrasing is right in
// an accordion summary and far too wide in a tab.
function setSubtabCount(id, n) {
  const el = document.getElementById(id);
  if (!el) return;
  // Same rule as setAccCount: an empty cohort reads "0", not blank. A blank
  // pill on one tab beside numbers on the others reads as a broken tab.
  el.textContent = Number.isFinite(n) ? String(n) : "";
  const line = document.querySelector(`[data-count-source="${id}"]`);
  if (line) line.textContent = Number.isFinite(n) ? `${n} ${line.dataset.countLabel}` : "Not stated";
}

function goToPledgeTarget(name) {
  const target = PLEDGE_TARGETS[name];
  if (!target) return;
  // Pledge and BAAJA is one view: name the sub-tab before it opens.
  if (target.view === "ratepayer") _activeSubtab.pb = target.subtab && target.subtab.group === "pb" ? target.subtab.key : "pledge";
  activateView(target.view);
  // Set the promised pane first: an anchor inside a hidden sub-tab panel has
  // no box, so scrolling to it would land nowhere.
  if (target.view === "ratepayer") setActiveSubtab("pb", _activeSubtab.pb);
  if (target.subtab) setActiveSubtab(target.subtab.group, target.subtab.key);
  if (!target.anchor) return;
  // The Ratepayer view renders asynchronously; wait a frame so the anchor
  // exists before scrolling, and fail quietly if it never appears.
  requestAnimationFrame(() => {
    const anchor = document.getElementById(target.anchor);
    if (!anchor) return;
    openAccordionsFor(anchor);
    if (target.subtab) setActiveSubtab(target.subtab.group, target.subtab.key);
    anchor.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  });
}

function wirePledgeTargets(root) {
  for (const btn of (root || document).querySelectorAll("[data-path-target]")) {
    if (btn.dataset.wired === "1") continue;
    btn.dataset.wired = "1";
    btn.addEventListener("click", () => goToPledgeTarget(btn.dataset.pathTarget));
  }
}

function downloadMatrixCsv() {
  const counts = new Map();
  for (const c of state.claims) {
    const key = `${c.company_slug}|${c.theme}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const rows = [
    ["company_slug", "company_name", "theme", "theme_label", "claim_count", "Field evidence (JSON)"],
  ];
  for (const co of state.companies) {
    for (const t of THEMES) {
      const n = counts.get(`${co.slug}|${t}`) || 0;
      rows.push([co.slug, co.name, t, THEME_LABELS[t] || t, String(n), JSON.stringify(state.claims.filter((c) => c.company_slug === co.slug && c.theme === t).map((c) => ({id: c.id, field_evidence: c.field_evidence || null})))]);
    }
  }
  const csv = rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const today = new Date().toISOString().slice(0, 10);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dcb-matrix-${today}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Minimal RFC-4180 cell quoter.
function csvCell(v) {
  const s = String(v == null ? "" : v);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

// --------------------------------------------------------------------------
// Shared PDF export helper — builds a styled HTML document and saves via
// html2pdf (same lazy-loader used by moratoriums).
// --------------------------------------------------------------------------
async function _exportToPDF(title, bodyHtml, filename, evidenceRecords = []) {
  const evidence = await loadFieldEvidenceModule();
  const opt = {
    margin: 10, filename, image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { orientation: "landscape", unit: "mm", format: "a4" },
  };
  try {
    const chunks = evidence.buildPDFChunks(title, bodyHtml, evidenceRecords);
    const lib = await loadHtml2Pdf();
    await evidence.savePDFChunks(lib, opt, chunks);
  } catch (error) {
    console.error(error);
    alert("Could not create the PDF. Try again or export the field sources CSV.");
  }
}

function _pdfTable(headers, rows) {
  const th = headers.map((h) => `<th style="background:#f0f0f0;border:1px solid #ddd;padding:6px;text-align:left;">${escapeHtml(h)}</th>`).join("");
  const trs = rows.map((r) =>
    `<tr>${r.map((c) => `<td style="border:1px solid #ddd;padding:5px;font-size:10px;">${escapeHtml(String(c ?? ""))}</td>`).join("")}</tr>`
  ).join("");
  return `<table style="width:100%;border-collapse:collapse;margin-top:8px;"><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table>`;
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function _triggerDownload(csv, filename) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const today = localToday();
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.replace("TODAY", today);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --------------------------------------------------------------------------
// Comparison view PDF export
// --------------------------------------------------------------------------
async function exportComparisonToPDF() {
  if (!state.companies.length || !state.claims.length) {
    alert("No data loaded yet."); return;
  }
  const counts = new Map();
  for (const c of state.claims) counts.set(`${c.company_slug}|${c.theme}`, (counts.get(`${c.company_slug}|${c.theme}`) || 0) + 1);
  const headers = ["Company", ...THEMES.map((t) => THEME_LABELS[t] || t)];
  const rows = state.companies.map((co) => [
    co.name,
    ...THEMES.map((t) => counts.get(`${co.slug}|${t}`) || 0),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  await _exportToPDF(
    "Company × Theme Commitment Matrix",
    _pdfTable(headers, rows),
    `dcb-matrix-${today}.pdf`, state.claims
  );
}

// --------------------------------------------------------------------------
// Explorer CSV + PDF export (projects list, respects current filters)
// --------------------------------------------------------------------------
function _filteredProjects() {
  const { company, status, stance, state: stateFilter, theme, constituency } = state.explorerFilters;
  let list = state.projects.filter((p) => matchesSiteQuery(p, state.explorerFilters.q));
  if (company) list = list.filter((p) => p.company_slug === company);
  if (stateFilter) list = list.filter((p) => p.state === stateFilter);
  if (status) list = list.filter((p) => p.status === status);
  if (stance || constituency) {
    list = list.filter((p) => {
      const responses = state.responsesByProject.get(p.id) || [];
      if (stance && !responses.some((r) => r.stance === stance)) return false;
      if (constituency && !responses.some((r) => r.constituency === constituency)) return false;
      return true;
    });
  }
  return list;
}

function downloadExplorerCSV() {
  const projects = _filteredProjects();
  if (!projects.length) { alert("No projects match the current filters."); return; }
  const headers = ["company", "project_name", "city", "state", "status", "announced_year",
    "investment_usd", "unclassified_capacity_mw", "electrical_capacity_mw", "it_capacity_mw", "generation_capacity_mw", "jobs", "construction_jobs", "operational_jobs", "acreage", "claims_count",
    "positive_responses", "mixed_responses", "negative_responses", "source_url", "Field evidence (JSON)"];
  const rows = [headers.map(csvCell).join(",")];
  for (const p of projects) {
    const co = state.companiesBySlug.get(p.company_slug);
    const resp = state.responsesByProject.get(p.id) || [];
    const claims = state.claimsByProject.get(p.id) || [];
    rows.push([
      co ? co.name : p.company_slug,
      p.name, p.city, p.state, p.status,
      p.announced_year, p.claimed_investment_usd ?? "",
      p.power_mw ?? "", p.electrical_capacity_mw ?? "", p.it_capacity_mw ?? "", p.generation_capacity_mw ?? "", p.claimed_jobs ?? "", p.construction_jobs ?? "", p.operational_jobs ?? "", p.acreage ?? "",
      claims.length,
      resp.filter((r) => r.stance === "positive").length,
      resp.filter((r) => r.stance === "mixed").length,
      resp.filter((r) => r.stance === "negative").length,
      String(p.source_url), evidenceJSON(p),
    ].map(csvCell).join(","));
  }
  _triggerDownload(rows.join("\r\n"), "dcb-projects-TODAY.csv");
}

async function exportExplorerToPDF() {
  const projects = _filteredProjects();
  if (!projects.length) { alert("No projects match the current filters."); return; }
  const headers = ["Company", "Project", "City", "State", "Status", "Investment", "Capacity by type", "Jobs", "Responses"];
  const rows = projects.map((p) => {
    const co = state.companiesBySlug.get(p.company_slug);
    const resp = state.responsesByProject.get(p.id) || [];
    return [
      co ? co.name : p.company_slug, p.name, p.city, p.state, p.status,
      p.claimed_investment_usd ? formatUsd(p.claimed_investment_usd) : "—",
      projectCapacitySummary(p) || "—",
      p.claimed_jobs ?? "—",
      `+${resp.filter(r=>r.stance==="positive").length} ±${resp.filter(r=>r.stance==="mixed").length} -${resp.filter(r=>r.stance==="negative").length}`,
    ];
  });
  const today = new Date().toISOString().slice(0, 10);
  await _exportToPDF("Project Explorer", _pdfTable(headers, rows), `dcb-projects-${today}.pdf`, projectEvidenceRecords(projects));
}

// --------------------------------------------------------------------------
// Ratepayer PDF export
// --------------------------------------------------------------------------
async function exportRatepayerToPDF() {
  if (!state.projects.length) { alert("No data loaded yet."); return; }
  const assessed = ratepayerAssessedProjects();
  if (!assessed.length) { alert("No assessed projects to export."); return; }
  const headers = ["Company", "Project", "City", "State", "Status", "Assessment", "Source"];
  const rows = assessed.map((p) => {
    const co = state.companiesBySlug.get(p.company_slug);
    const rp = p.ratepayer;
    return [
      co ? co.name : p.company_slug, p.name, p.city, p.state, p.status,
      RATEPAYER_LABELS[rp.status] || rp.status,
      rp.summary || "",
    ];
  });
  const today = new Date().toISOString().slice(0, 10);
  await _exportToPDF("Ratepayer Protection Pledge Scorecard", _pdfTable(headers, rows), `ratepayer-pledge-${today}.pdf`, projectEvidenceRecords(assessed));
}

// --------------------------------------------------------------------------
// Moratoriums CSV export
// --------------------------------------------------------------------------
function downloadMoratoriumsCSV() {
  if (!state.moratoriums || !state.moratoriums.length) { alert("No moratoriums loaded."); return; }
  const list = filteredMoratoriums();
  const headers = ["id", "jurisdiction", "jurisdiction_type", "status", "enacted_date",
    "effective_date", "duration_description", "power_threshold_mw",
    "key_reasons", "bill_number", "sponsors", "enacted_by",
    "legislative_votes", "failure_reason", "summary", "source_url", "captured_at"];
  const rows = [headers.map(csvCell).join(",")];
  for (const m of list) {
    rows.push([
      m.id, m.jurisdiction, m.jurisdiction_type, effectiveStatus(m),
      m.enacted_date || "", m.effective_date || "",
      m.duration_description, m.power_threshold_mw ?? "",
      (m.key_reasons || []).join("; "),
      m.bill_number || "", m.sponsors ? m.sponsors.join("; ") : "",
      m.enacted_by || "", m.legislative_votes || m.city_council_vote || "",
      m.failure_reason || "", m.summary, String(m.source_url), m.captured_at,
    ].map(csvCell).join(","));
  }
  _triggerDownload(rows.join("\r\n"), "moratoriums-TODAY.csv");
}

// --------------------------------------------------------------------------
// Tariffs PDF export
// --------------------------------------------------------------------------
async function exportTariffsToPDF() {
  if (!state.tariffs || !state.tariffs.length) { alert("No tariffs loaded."); return; }
  const statusFilter = document.getElementById("tariff-status-filter")?.value || "";
  const stateFilter = document.getElementById("tariff-state-filter")?.value || "";
  let list = [...state.tariffs];
  if (statusFilter) list = list.filter((t) => t.status === statusFilter);
  if (stateFilter) list = list.filter((t) => t.state === stateFilter);
  const headers = ["Utility", "State", "Tariff", "Status", "Docket", "Min Load (MW)", "LBL Elements", "Summary"];
  const rows = list.map((t) => [
    t.utility, t.state, t.tariff_name,
    TARIFF_STATUS_LABELS[t.status] || t.status,
    t.docket_number || "—", t.min_load_mw ?? "—",
    `${tariffElementCount(t)} of ${TARIFF_TOP_ELEMENTS.length}`,
    (t.summary || "").substring(0, 150),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  await _exportToPDF("State Utility Tariff Designs for Large Loads", _pdfTable(headers, rows), `utility-tariffs-${today}.pdf`, list);
}

// --------------------------------------------------------------------------
// Aggregate CSV + PDF export
// --------------------------------------------------------------------------
function downloadAggregateCSV() {
  if (!state.projects.length) { alert("No data loaded yet."); return; }
  const coRows = buildCompanyRollups();
  const stRows = buildStateRollups();
  let csv = "BY COMPANY\r\n";
  const coHeaders = ["company", "projects", "electrical_capacity_sites", "investment_usd", "jobs", "claims", "positive", "mixed", "negative"];
  csv += coHeaders.map(csvCell).join(",") + "\r\n";
  for (const r of coRows) {
    csv += [r.name, r.projects, r.electrical_capacity_sites ?? "", r.capex ?? "", r.jobs ?? "",
      r.claims, r.positive, r.mixed, r.negative].map(csvCell).join(",") + "\r\n";
  }
  // All THREE advertised rollups, not two. A reader who selects the signatory
  // tab and hits Export was getting a file that omitted the table they were
  // looking at.
  csv += "\r\nBY SIGNATORY CATEGORY\r\n";
  const sigHeaders = ["category", "companies", "sites", "electrical_capacity_sites", "investment_usd", "assessed", "contested"];
  csv += sigHeaders.map(csvCell).join(",") + "\r\n";
  for (const r of buildSignatoryCategoryRollups()) {
    csv += [r.label, r.companies.size, r.projects, r.electrical_capacity_sites, r.capex || "",
      r.assessed, r.contested].map(csvCell).join(",") + "\r\n";
  }
  csv += "\r\nBY STATE\r\n";
  const stHeaders = ["state", "companies", "projects", "electrical_capacity_sites", "investment_usd", "jobs", "positive", "mixed", "negative"];
  csv += stHeaders.map(csvCell).join(",") + "\r\n";
  for (const r of stRows) {
    csv += [r.state, r.companies, r.projects, r.electrical_capacity_sites ?? "", r.capex ?? "",
      r.jobs ?? "", r.positive, r.mixed, r.negative].map(csvCell).join(",") + "\r\n";
  }
  csv += "\r\nBY UTILITY\r\n";
  const utHeaders = ["utility", "pledge_signatory", "states", "tariffs", "rate_cases", "served_sites"];
  csv += utHeaders.map(csvCell).join(",") + "\r\n";
  for (const r of buildUtilityRollups()) {
    csv += [r.name, r.sig ? r.sig.name : "", r.states.join(" "), r.tariffs || "",
      r.rateCases || "", r.sites || ""].map(csvCell).join(",") + "\r\n";
  }
  _triggerDownload(csv, "dcb-aggregate-TODAY.csv");
}

async function exportAggregateToPDF() {
  if (!state.projects.length) { alert("No data loaded yet."); return; }
  const coRows = buildCompanyRollups();
  const stRows = buildStateRollups();
  const coHtml = _pdfTable(
    ["Company", "Projects", "Sites with electrical capacity recorded", "Investment", "Jobs", "Claims", "+", "±", "−"],
    coRows.map((r) => [r.name, r.projects,
      r.electrical_capacity_sites != null ? String(r.electrical_capacity_sites) : "—",
      r.capex != null ? formatUsd(r.capex) : "—",
      r.jobs ?? "—", r.claims, r.positive, r.mixed, r.negative])
  );
  const stHtml = _pdfTable(
    ["State", "Companies", "Projects", "Sites with electrical capacity recorded", "Investment", "Jobs", "+", "±", "−"],
    stRows.map((r) => [r.state, r.companies, r.projects,
      r.electrical_capacity_sites != null ? String(r.electrical_capacity_sites) : "—",
      r.capex != null ? formatUsd(r.capex) : "—",
      r.jobs ?? "—", r.positive, r.mixed, r.negative])
  );
  const sigHtml = _pdfTable(
    ["Category", "Companies", "Sites", "Sites with electrical capacity recorded", "Investment", "Commitment records", "Cost estimates disputed"],
    buildSignatoryCategoryRollups().map((r) => [r.label, r.companies.size, r.projects,
      String(r.electrical_capacity_sites),
      r.capex ? formatUsd(r.capex) : "—",
      r.assessed, r.contested || "—"])
  );
  const utHtml = _pdfTable(
    ["Utility", "Pledge", "States", "Tariffs", "Rate cases", "Served sites"],
    buildUtilityRollups().map((r) => [r.name, r.sig ? "Signed" : "—",
      r.states.join(", ") || "—", r.tariffs || "—", r.rateCases || "—",
      r.sites || "—"])
  );
  const today = new Date().toISOString().slice(0, 10);
  await _exportToPDF(
    "Aggregate Totals",
    `<h2 style="font-size:14px;margin-top:0;">By Company</h2>${coHtml}` +
      `<h2 style="font-size:14px;margin-top:16px;">By Signatory Category</h2>${sigHtml}` +
      `<h2 style="font-size:14px;margin-top:16px;">By State</h2>${stHtml}` +
      `<h2 style="font-size:14px;margin-top:16px;">By Utility</h2>${utHtml}`,
    `dcb-aggregate-${today}.pdf`, projectEvidenceRecords(state.projects)
  );
}

// --------------------------------------------------------------------------
// Companies view (v5, 2026-10-08)
//
// The checkmark matrix answered "has this operator said anything about
// water?" and nothing else: 13 of 15 rows were solid ticks. Depth is the
// question a negotiator actually has: is there a NUMBER behind it? A claim
// with a structured `metric` is "specific"; a claim without one is "general".
// That is derived from the record, not a curator grade, so it can't drift.
// --------------------------------------------------------------------------

const DEPTH_LEVELS = ["specific", "general", "none"];
const DEPTH_LABELS = {
  specific: "Specific",
  general: "General",
  none: "None found",
};

// company|theme -> { n, quantified, claims[] }, rebuilt per render so a
// refresh of state.claims can't leave a stale index behind.
function claimDepthIndex() {
  const idx = new Map();
  for (const c of state.claims) {
    const key = `${c.company_slug}|${c.theme}`;
    if (!idx.has(key)) idx.set(key, { n: 0, quantified: 0, claims: [] });
    const e = idx.get(key);
    e.n += 1;
    if (c.metric) e.quantified += 1;
    e.claims.push(c);
  }
  return idx;
}

function depthOf(entry) {
  if (!entry || !entry.n) return "none";
  return entry.quantified ? "specific" : "general";
}

// Why a site counts as contested. Shared by the Companies cards and the
// Sites "Contested" pane so the two counts can't disagree. A site is
// contested when there is documented pushback, not when a curator thinks it
// should be: a negative community response, a contested ratepayer
// assessment, a contested/shortfall delivery finding, or a lawsuit.
function contestedReasons(p) {
  const reasons = [];
  // A withdrawn site is history, not a live dispute (mirrors refresh.py).
  if (!isLiveProject(p)) return reasons;
  const resps = (state.responsesByProject && state.responsesByProject.get(p.id)) || [];
  const neg = resps.filter((r) => r.stance === "negative");
  if (neg.length) reasons.push(`${neg.length} critical response${neg.length === 1 ? "" : "s"}`);
  if (p.ratepayer && p.ratepayer.status === "contested") reasons.push("ratepayer costs disputed");
  const claims = (state.claimsByProject && state.claimsByProject.get(p.id)) || [];
  if (claims.some((c) => c.delivered && ["contested", "shortfall"].includes(c.delivered.status))) {
    reasons.push("promise disputed");
  }
  if ((p.updates || []).some((u) => u.kind === "lawsuit")) reasons.push("in court");
  return reasons;
}

function isContestedSite(p) {
  return contestedReasons(p).length > 0;
}

// "3 operating · 7 building · 13 announced" — the words the old "3O 7C 13A"
// pills abbreviated.
function statusWords(counts) {
  const parts = [];
  if (counts.operational) parts.push(`${counts.operational} operating`);
  if (counts.construction) parts.push(`${counts.construction} building`);
  if (counts.announced) parts.push(`${counts.announced} announced`);
  if (counts.withdrawn) parts.push(`${counts.withdrawn} withdrawn`);
  return parts.join(" · ");
}

function renderMatrix() {
  const headRow = document.getElementById("matrix-head-row");
  const body = document.getElementById("matrix-body");
  // The "Company" corner cell is authored once in index.html (an empty <tr>
  // is invalid HTML); only the theme columns are rebuilt here.
  while (headRow.children.length > 1) headRow.lastElementChild.remove();
  body.innerHTML = "";
  setSubtabCount("matrix-count", state.claims.length);

  for (const t of THEMES) {
    const th = document.createElement("th");
    th.className = "col-theme-head";
    th.style.setProperty("--theme-color", `var(--theme-${t})`);
    th.scope = "col";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-head-btn";
    btn.textContent = THEME_LABELS[t];
    btn.setAttribute("aria-label", `Read every operator's ${THEME_LABELS[t]} statements`);
    btn.addEventListener("click", () => showThemeQuotes(t, null));
    th.appendChild(btn);
    headRow.appendChild(th);
  }

  const idx = claimDepthIndex();

  for (const co of state.companies) {
    const tr = document.createElement("tr");
    tr.dataset.company = co.slug;
    const openCompany = () => selectCompany(co.slug);

    const nameCell = document.createElement("th");
    nameCell.className = "col-company";
    nameCell.scope = "row";
    nameCell.style.setProperty("--co-color", `var(--co-${co.slug})`);
    nameCell.setAttribute("role", "button");
    nameCell.tabIndex = 0;
    nameCell.setAttribute("aria-label", `${co.name} — open company profile`);
    nameCell.innerHTML = `
      <span class="company-name">
        <span class="company-dot" aria-hidden="true"></span>
        ${escapeHtml(co.name)}
      </span>
    `;
    nameCell.addEventListener("click", openCompany);
    nameCell.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openCompany();
      }
    });
    tr.appendChild(nameCell);

    for (const t of THEMES) {
      const td = document.createElement("td");
      const entry = idx.get(`${co.slug}|${t}`);
      const level = depthOf(entry);
      td.dataset.company = co.slug;
      td.dataset.theme = t;
      td.dataset.depth = level;

      if (level === "none") {
        td.className = "cell empty";
        td.innerHTML = `<span class="depth-mark depth-none" aria-hidden="true"></span><span class="cell-none">none</span>`;
      } else {
        const n = entry.n;
        td.className = `cell depth-cell-${level}`;
        td.innerHTML = `<span class="depth-mark depth-${level}" aria-hidden="true"></span><span class="count">${n}</span>`;
        td.setAttribute("role", "button");
        td.tabIndex = 0;
        const fig = entry.quantified
          ? `, ${entry.quantified} with a figure`
          : ", none with a figure";
        td.setAttribute(
          "aria-label",
          `${co.name} ${THEME_LABELS[t]}: ${DEPTH_LABELS[level]} — ${n} statement${n === 1 ? "" : "s"}${fig}. Read the quotes.`
        );
        const open = () => showThemeQuotes(t, co.slug);
        td.addEventListener("click", open);
        td.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        });
        td.addEventListener("mouseenter", (e) => showMatrixTooltip(e.currentTarget, co.slug, t));
        td.addEventListener("mouseleave", hideMatrixTooltip);
        td.addEventListener("focus", (e) => showMatrixTooltip(e.currentTarget, co.slug, t));
        td.addEventListener("blur", hideMatrixTooltip);
      }
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }

  renderThemePicker();
  showThemeQuotes(state.quoteTheme || THEMES[0], state.quoteFocusCompany || null, { scroll: false });
}

function renderThemePicker() {
  const picker = document.getElementById("theme-picker");
  if (!picker || picker.dataset.built === "1") return;
  picker.dataset.built = "1";
  for (const t of THEMES) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "theme-pick";
    b.dataset.theme = t;
    b.style.setProperty("--theme-color", `var(--theme-${t})`);
    b.textContent = THEME_LABELS[t];
    b.addEventListener("click", () => showThemeQuotes(t, null, { scroll: false }));
    picker.appendChild(b);
  }
}

// Strongest statement first: one with a figure beats one without, then the
// most recently published. The reader gets each operator's best evidence,
// not whichever claim happened to be seeded first.
function rankClaims(claims) {
  const when = (c) => c.published_at || c.captured_at || "";
  return [...claims].sort((a, b) => {
    if (Boolean(b.metric) !== Boolean(a.metric)) return b.metric ? 1 : -1;
    return when(b).localeCompare(when(a));
  });
}

function showThemeQuotes(theme, focusSlug, opts = {}) {
  const list = document.getElementById("theme-quotes-list");
  const title = document.getElementById("theme-quotes-title");
  if (!list || !title) return;
  state.quoteTheme = theme;
  state.quoteFocusCompany = focusSlug || null;
  // A cell or theme click from another sub-tab should land on the quotes.
  if (_activeSubtab.co !== "commitments" && opts.scroll !== false) {
    setActiveSubtab("co", "commitments");
  }
  for (const b of document.querySelectorAll("#theme-picker .theme-pick")) {
    b.setAttribute("aria-pressed", b.dataset.theme === theme ? "true" : "false");
  }
  const label = THEME_LABELS[theme] || theme;
  const focusCo = focusSlug ? state.companiesBySlug.get(focusSlug) : null;
  title.textContent = focusCo ? `${focusCo.name} on ${label.toLowerCase()}` : `${label}: what each operator has published`;

  const idx = claimDepthIndex();
  const companies = focusCo ? [focusCo] : state.companies;
  // Specific before general before none, so the strongest commitments lead.
  const rows = companies
    .map((co) => ({ co, entry: idx.get(`${co.slug}|${theme}`) }))
    .sort((a, b) => DEPTH_LEVELS.indexOf(depthOf(a.entry)) - DEPTH_LEVELS.indexOf(depthOf(b.entry)));

  list.innerHTML = "";
  for (const { co, entry } of rows) {
    const level = depthOf(entry);
    const li = document.createElement("li");
    li.className = "tq-row";
    li.style.setProperty("--co-color", `var(--co-${co.slug})`);
    li.dataset.company = co.slug;
    const head = `<div class="tq-head">
        <span class="tq-co"><span class="company-dot" aria-hidden="true"></span>${escapeHtml(co.name)}</span>
        <span class="depth-chip depth-${level}">${DEPTH_LABELS[level]}</span>
        ${entry ? `<span class="tq-n muted">${entry.n} statement${entry.n === 1 ? "" : "s"}${entry.quantified ? ` · ${entry.quantified} with a figure` : ""}</span>` : ""}
      </div>`;
    if (!entry) {
      li.innerHTML = `${head}<p class="tq-none muted">No published statement on ${escapeHtml(label.toLowerCase())} found.</p>`;
      list.appendChild(li);
      continue;
    }
    const ranked = rankClaims(entry.claims);
    const shown = focusCo ? ranked : ranked.slice(0, 2);
    const quotes = shown
      .map((c) => {
        const where = claimSiteLinks(c) || "No site linkage recorded";
        const when = c.published_at || c.captured_at;
        const fig = c.metric ? `<span class="tq-fig">${escapeHtml(formatMetric(c.metric))}</span>` : "";
        return `<li class="tq-quote">
          <blockquote class="claim-quote">${escapeHtml(c.statement)}</blockquote>
          ${c.review_note ? `<p class="source-review-note">${escapeHtml(c.review_note)}</p>` : ""}
          <p class="tq-meta">${fig}<span>${where}</span> · <span>${escapeHtml(formatAsOf(when))}</span> ·
            <a href="${escapeAttr(c.source_url)}" target="_blank" rel="noopener">${escapeHtml(c.source_title || "Source")} ↗</a></p>${fieldEvidenceMarkup(c)}
        </li>`;
      })
      .join("");
    const more =
      !focusCo && ranked.length > shown.length
        ? `<button type="button" class="btn-link tq-more" data-company="${escapeAttr(co.slug)}">All ${ranked.length} ${escapeHtml(co.name)} statements →</button>`
        : "";
    li.innerHTML = `${head}<ol class="tq-quotes" role="list">${quotes}</ol>${more}`;
    const moreBtn = li.querySelector(".tq-more");
    if (moreBtn) moreBtn.addEventListener("click", () => showThemeQuotes(theme, co.slug, { scroll: false }));
    list.appendChild(li);
  }
  if (focusCo) {
    const back = document.createElement("li");
    back.className = "tq-back";
    back.innerHTML = `<button type="button" class="btn-link">← Every operator on ${escapeHtml(label.toLowerCase())}</button>`;
    back.querySelector("button").addEventListener("click", () => showThemeQuotes(theme, null, { scroll: false }));
    list.appendChild(back);
  }
  if (opts.scroll !== false) {
    document.getElementById("theme-quotes").scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  }
}


// "plus 2 sites abroad" for an operator with international records (v6), once
// the lazy international payload is in; empty until then (Sonnet review, #84).
function abroadWords(slug) {
  const d = state.intl;
  if (!d) return "";
  const n = d.projects.filter((p) => p.company_slug === slug).length;
  return n ? escapeHtml(` · plus ${n} site${n === 1 ? "" : "s"} abroad`) : "";
}

// Profiles: one card per operator. Renders from claims on first paint and
// re-renders when the projects/responses/roster payloads land.
function renderCompanyCards() {
  const list = document.getElementById("co-cards");
  if (!list) return;
  setSubtabCount("co-profiles-count", state.companies.length);
  const idx = claimDepthIndex();
  const projectsLoaded = state.projects && state.projects.length > 0;
  const rollups = projectsLoaded ? new Map(buildCompanyRollups().map((r) => [r.slug, r])) : new Map();

  // Biggest builders first, so the page opens on the operators with the
  // most at stake; ties by name.
  const ordered = [...state.companies].sort((a, b) => {
    const ra = rollups.get(a.slug);
    const rb = rollups.get(b.slug);
    const d = (rb ? rb.projects : 0) - (ra ? ra.projects : 0);
    return d || a.name.localeCompare(b.name);
  });

  list.innerHTML = "";
  // Phones page the profiles (~10 screens); a company a reader was sent to
  // (selectedCompanySlug) always renders.
  let coShown = phonePageSize("cocards", ordered.length, COMPANY_CARD_PHONE_PAGE);
  const coTarget = state.selectedCompanySlug ? ordered.findIndex((c) => c.slug === state.selectedCompanySlug) : -1;
  if (coTarget >= coShown) coShown = coTarget + 1;
  for (const co of ordered.slice(0, coShown)) {
    const r = rollups.get(co.slug);
    const sites = projectsLoaded ? state.projects.filter((p) => p.company_slug === co.slug) : [];
    const contested = sites.filter(isContestedSite).length;
    const signed = signatorySignedDate(co.slug);
    const pledge = co.ratepayer_pledge_signatory
      ? `<span class="co-pledge signed">Signed the Ratepayer Protection Pledge${signed ? ` · ${escapeHtml(formatAsOf(signed))}` : ""}</span>`
      : `<span class="co-pledge unsigned">Has not signed the Ratepayer Protection Pledge</span>`;
    const depthCounts = { specific: 0, general: 0, none: 0 };
    const chips = THEMES.map((t) => {
      const level = depthOf(idx.get(`${co.slug}|${t}`));
      depthCounts[level] += 1;
      return `<li><button type="button" class="depth-chip depth-${level}" data-theme="${t}" title="${escapeAttr(`${THEME_LABELS[t]}: ${DEPTH_LABELS[level]}`)}">${escapeHtml(THEME_LABELS[t])}</button></li>`;
    }).join("");

    const hasUnverified = field => sites.some(p => p[field] != null && p.field_evidence?.[field]?.status !== "supported");
    const facts = r
      ? `<dl class="co-facts">
          <div><dt>Sites tracked</dt><dd>${r.projects}<span class="co-sub">${escapeHtml(statusWords(r))}${abroadWords(co.slug)}</span></dd></div>
          <div><dt>Sites with electrical capacity recorded</dt><dd>${r.electrical_capacity_sites}</dd></div>
          <div><dt>Investment${hasUnverified("claimed_investment_usd") ? " (unverified)" : " reported"}</dt><dd>${r.capex ? formatSummaryUsd(r.capex) : "Not disclosed"}</dd></div>
          <div><dt>Jobs${hasUnverified("claimed_jobs") ? " (unverified)" : " reported"}</dt><dd>${r.jobs ? r.jobs.toLocaleString() : "Not disclosed"}</dd></div>
        </dl>`
      : projectsLoaded
      ? `<p class="co-sub muted">No sites tracked yet.</p>`
      : `<p class="co-sub muted">Loading sites…</p>`;

    const total = r ? r.positive + r.mixed + r.negative : 0;
    // Responses land after projects; until then a zero tally would read as
    // "no community responses", which is a finding, not a loading state.
    const response = !r || !state.responsesLoaded
      ? ""
      : total === 0
      ? `<p class="co-response muted">No community responses recorded yet.</p>`
      : `<div class="co-response">
          <p class="co-label">Community response <span class="muted">(${total} recorded)</span></p>
          <div class="stance-bar" aria-hidden="true">
            ${r.positive ? `<span class="positive" style="flex:${r.positive}"></span>` : ""}
            ${r.mixed ? `<span class="mixed" style="flex:${r.mixed}"></span>` : ""}
            ${r.negative ? `<span class="negative" style="flex:${r.negative}"></span>` : ""}
          </div>
          <p class="co-sub">${stanceWords(r.positive, r.mixed, r.negative)}</p>
        </div>`;

    const li = document.createElement("li");
    li.className = "co-card";
    li.dataset.company = co.slug;
    li.style.setProperty("--co-color", `var(--co-${co.slug})`);
    li.innerHTML = `
      <header class="co-card-head">
        <h3 class="co-card-name"><span class="company-dot" aria-hidden="true"></span>${escapeHtml(co.name)}</h3>
        <p class="co-sub">${escapeHtml(co.hq || "")}</p>
        ${pledge}
      </header>
      ${facts}
      <div class="co-depth">
        <p class="co-label">Commitments in writing <span class="muted">${depthCounts.specific} specific · ${depthCounts.general} general · ${depthCounts.none} none</span></p>
        <ul class="depth-chips" role="list">${chips}</ul>
      </div>
      ${response}
      <footer class="co-card-foot">
        <button type="button" class="btn-ghost co-open">Profile &amp; summary</button>
        ${sites.length ? `<button type="button" class="btn-link co-sites">Map →</button><button type="button" class="btn-link co-contested">Site directory →</button>` : ""}
        ${co.ratepayer_pledge_signatory ? '<button type="button" class="btn-link co-roster">Pledge record →</button>' : ""}

      </footer>`;
    li.querySelector(".co-open").addEventListener("click", () => selectCompany(co.slug));
    for (const chip of li.querySelectorAll(".depth-chip[data-theme]")) {
      chip.addEventListener("click", () => showThemeQuotes(chip.dataset.theme, co.slug));
    }
    const sitesBtn = li.querySelector(".co-sites");
    if (sitesBtn) sitesBtn.addEventListener("click", () => openCompanySites(co.slug, "map"));
    li.querySelector(".co-roster")?.addEventListener("click", () => {
      _activeSubtab.pb = "pledge";
      activateView("ratepayer");
      setActiveSubtab("pb", "pledge");
      openWhenStillOn("ratepayer", loadSignatoryData(), () => {
        const record = state.signatoryByCompany.get(co.slug);
        if (!record) return;
        _rosterFilter.category = "";
        _rosterFilter.q = record.name;
        const input = document.getElementById("rp-roster-q");
        input.value = record.name;
        renderSignatoryRoster();
        openAccordionsFor(input);
        input.focus();
      });
    });
    const conBtn = li.querySelector(".co-contested");
    if (conBtn) conBtn.addEventListener("click", () => openCompanySites(co.slug, "contested"));
    list.appendChild(li);
  }
  if (coShown < ordered.length) {
    list.append(
      showMoreControl("li", ordered.length - coShown, COMPANY_CARD_PHONE_PAGE, () => {
        phonePageMore("cocards", COMPANY_CARD_PHONE_PAGE);
        renderCompanyCards();
        focusNth(list, coShown);
      })
    );
  }
  // Quotes rendered before projects landed say "Company-wide" for every
  // site-tied claim; re-render them in place now the places are known.
  if (projectsLoaded && state.quoteTheme) {
    showThemeQuotes(state.quoteTheme, state.quoteFocusCompany, { scroll: false });
  }
}

// Jump to the Sites tab filtered to one operator, on the given sub-tab.
function openCompanySites(slug, subkey) {
  state.explorerFilters.company = slug;
  closeCompanyDetail();
  activateView("explorer");
  if (state.explorerLoaded) {
    syncExplorerFilterUIToState();
    refreshExplorer();
  }
  setActiveSubtab("sites", subkey);
}

// --------------------------------------------------------------------------
// Matrix cell tooltip (v1.17)
// --------------------------------------------------------------------------
// Shows the first claim statement for a company × theme cell on hover/focus.
// A single #matrix-tooltip div is reused (created lazily, never duplicated).

function _getMatrixTooltipEl() {
  return document.getElementById("matrix-tooltip");
}

function showMatrixTooltip(cellEl, slug, theme) {
  const tooltip = _getMatrixTooltipEl();
  if (!tooltip) return;

  // Find the first claim for this company/theme
  const claim = rankClaims(
    state.claims.filter((c) => c.company_slug === slug && c.theme === theme)
  )[0];
  if (!claim) return;

  const MAX = 160;
  const stmt = claim.statement.length > MAX
    ? claim.statement.slice(0, MAX).trimEnd() + "…"
    : claim.statement;

  tooltip.innerHTML = `
    <span class="mtt-theme" style="--theme-color:var(--theme-${escapeAttr(theme)})">${escapeHtml(THEME_LABELS[theme] || theme)}</span>
    <p class="mtt-quote">${escapeHtml(stmt)}</p>
    ${claim.review_note ? `<p class="source-review-note">${escapeHtml(claim.review_note)}</p>` : ""}
    <span class="mtt-hint">Click to read the quotes</span>
  `;
  tooltip.hidden = false;

  // Position below the cell, clamped inside the matrix-wrap.
  // Use getBoundingClientRect() AFTER making the tooltip visible so the
  // browser has done a layout pass and we get correct dimensions (not 0).
  const wrap = cellEl.closest(".matrix-wrap") || cellEl.offsetParent;
  const wrapRect = wrap ? wrap.getBoundingClientRect() : { left: 0, top: 0 };
  const cellRect = cellEl.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();

  const left = Math.min(
    cellRect.left - wrapRect.left,
    (wrap ? wrap.clientWidth : 600) - tooltipRect.width - 8
  );
  const top = cellRect.bottom - wrapRect.top + 6;

  tooltip.style.left = `${Math.max(4, left)}px`;
  tooltip.style.top = `${top}px`;
}

function hideMatrixTooltip() {
  const tooltip = _getMatrixTooltipEl();
  if (tooltip) tooltip.hidden = true;
}

// --------------------------------------------------------------------------
// Company pop-out (Comparison view) — opens on company-row / cell click
// --------------------------------------------------------------------------

function wireCompanyDetail() {
  const closeBtn = document.getElementById("company-detail-close");
  if (closeBtn && !closeBtn.dataset.wired) {
    closeBtn.addEventListener("click", closeCompanyDetail);
    closeBtn.dataset.wired = "1";
  }

  const viewProjectsBtn = document.getElementById("cd-view-projects");
  if (viewProjectsBtn && !viewProjectsBtn.dataset.wired) {
    viewProjectsBtn.addEventListener("click", () => {
      const slug = state.selectedCompanySlug;
      if (!slug) return;
      // Pre-set the explorer company filter, switch view. If the explorer
      // is already loaded (subsequent visit), sync the select UI + refresh
      // the list/map. On first load, renderExplorerView() will pick up the
      // pre-set state.explorerFilters.company itself.
      state.explorerFilters.company = slug;
      closeCompanyDetail();
      setActiveSubtab("sites", "map");
      activateView("explorer");
      if (state.explorerLoaded) {
        syncExplorerFilterUIToState();
        refreshExplorer();
      }
    });
    viewProjectsBtn.dataset.wired = "1";
  }

  // Esc closes the pop-out, but only when comparison is the active view
  // (the explorer view has its own Esc binding for the project detail).
  if (!document._dcbCompanyEscWired) {
    document.addEventListener("keydown", (e) => {
      if (
        e.key === "Escape" &&
        state.activeView === "comparison" &&
        state.selectedCompanySlug
      ) {
        closeCompanyDetail();
      }
    });
    document._dcbCompanyEscWired = true;
  }
}

function selectCompany(slug) {
  const co = state.companiesBySlug.get(slug);
  if (!co) return;
  state.selectedCompanySlug = slug;

  const panel = document.getElementById("company-detail");
  panel.style.setProperty("--co-color", `var(--co-${slug})`);

  document.getElementById("cd-hq").textContent = co.hq;
  document.getElementById("cd-name").textContent = co.name;

  const summaryEl = document.getElementById("cd-summary");
  if (co.summary) {
    summaryEl.textContent = co.summary;
    summaryEl.classList.remove("muted");
  } else {
    summaryEl.textContent =
      "No community-impact summary captured for this company yet.";
    summaryEl.classList.add("muted");
  }

  setKvLink(
    "cd-page-link",
    co.dedicated_page_url,
    co.dedicated_page_url ? "Open page →" : null
  );

  const claimCount = state.claims.filter((c) => c.company_slug === slug).length;
  setKv(
    "cd-claim-count",
    claimCount === 0 ? null : `${claimCount} claim${claimCount === 1 ? "" : "s"}`
  );

  // Project count requires the explorer payload, which may not be loaded yet.
  // Populate optimistically; if not loaded, show "Open Project Explorer to view".
  const projects = state.projects.filter((p) => p.company_slug === slug);
  if (state.explorerLoaded) {
    setKv(
      "cd-project-count",
      projects.length === 0
        ? null
        : `${projects.length} project${projects.length === 1 ? "" : "s"}`
    );
  } else {
    setKv("cd-project-count", "Open Project Explorer to load");
  }

  setKv("cd-last-reviewed", co.last_reviewed);

  // Constituency breakdown — populate if project data is already loaded;
  // otherwise lazy-load and update once it arrives.
  const breakdownSection = document.getElementById("cd-responses-breakdown");
  if (state.projects.length > 0) {
    renderConstituencyBreakdown(slug);
  } else {
    if (breakdownSection) breakdownSection.hidden = true;
    loadProjectData().then(() => {
      if (state.selectedCompanySlug === slug) renderConstituencyBreakdown(slug);
    });
  }

  panel.hidden = false;
  document.getElementById("company-detail-close").focus({ preventScroll: true });
  panel.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" });

  refreshActiveCompanyRow();
  setRecordUrl("company", slug);
}

function closeCompanyDetail() {
  state.selectedCompanySlug = null;
  clearRecordUrl("company");
  const panel = document.getElementById("company-detail");
  if (panel) panel.hidden = true;
  refreshActiveCompanyRow();
}

// Build and render the constituency × stance breakdown for a company in
// the company detail pop-out. Shows how different groups have responded
// to this company's projects. Requires project + responses data to be loaded.
function renderConstituencyBreakdown(slug) {
  const section = document.getElementById("cd-responses-breakdown");
  const body = document.getElementById("cd-breakdown-body");
  if (!section || !body) return;

  // Collect all responses for projects owned by this company
  const coProjects = new Set(
    state.projects.filter((p) => p.company_slug === slug).map((p) => p.id)
  );
  const resps = state.responses.filter((r) => coProjects.has(r.project_id));

  if (resps.length === 0) {
    section.hidden = true;
    return;
  }

  // Tally by constituency
  const tally = {};
  for (const r of resps) {
    if (!tally[r.constituency]) tally[r.constituency] = { positive: 0, mixed: 0, negative: 0 };
    tally[r.constituency][r.stance]++;
  }

  // Sort by total responses desc
  const sorted = Object.entries(tally).sort(
    (a, b) => (b[1].positive + b[1].mixed + b[1].negative) - (a[1].positive + a[1].mixed + a[1].negative)
  );

  body.innerHTML = sorted
    .map(([constituency, counts]) => {
      const total = counts.positive + counts.mixed + counts.negative;
      const label = CONSTITUENCY_LABELS[constituency] || constituency;
      return `<div class="cb-row">
        <span class="cb-label">${escapeHtml(label)}</span>
        <span class="cb-bars">
          ${counts.positive ? `<span class="cb-seg positive" style="flex:${counts.positive}" title="${counts.positive} positive"></span>` : ""}
          ${counts.mixed ? `<span class="cb-seg mixed" style="flex:${counts.mixed}" title="${counts.mixed} mixed"></span>` : ""}
          ${counts.negative ? `<span class="cb-seg negative" style="flex:${counts.negative}" title="${counts.negative} negative"></span>` : ""}
        </span>
        <span class="cb-total">${total}</span>
      </div>`;
    })
    .join("");

  const totalAll = resps.length;
  body.insertAdjacentHTML(
    "beforeend",
    `<p class="cb-summary">${totalAll} total response${totalAll === 1 ? "" : "s"} across ${coProjects.size} project${coProjects.size === 1 ? "" : "s"}</p>`
  );

  section.hidden = false;
}

function refreshActiveCompanyRow() {
  document
    .querySelectorAll("#matrix-body tr.active")
    .forEach((el) => el.classList.remove("active"));
  if (!state.selectedCompanySlug) return;
  const row = document.querySelector(
    `#matrix-body tr[data-company="${state.selectedCompanySlug}"]`
  );
  if (row) row.classList.add("active");
}

function renderClaimCard(c) {
  const co = state.companiesBySlug.get(c.company_slug);
  const li = document.createElement("li");
  li.className = "claim-card";
  li.dataset.claimId = c.id;
  li.style.setProperty("--co-color", `var(--co-${c.company_slug})`);

  const meta = document.createElement("div");
  meta.className = "claim-meta";
  // Prefer the source's own publication date when known; fall back to the
  // curator's capture date. The visible date is "when was this said?",
  // which is rarely the same day we recorded it.
  const displayDate = c.published_at || c.captured_at;
  meta.innerHTML = `
    <span class="claim-company">${escapeHtml(co ? co.name : c.company_slug)}</span>
    <span class="claim-theme" style="--theme-color: var(--theme-${c.theme});">
      ${escapeHtml(THEME_LABELS[c.theme] || c.theme)}
    </span>
    <span title="${c.published_at ? 'Published' : 'Recorded'}: ${escapeHtml(displayDate)}">${escapeHtml(displayDate)}</span>
    ${c.metric ? renderMetricBadge(c.metric) : ""}
    ${c.formal_agreement === null ? `<span class="claim-agreement-unknown">Agreement status unverified</span>` : ""}
    ${c.formal_agreement ? `<span class="claim-cba-badge" title="Backed by a formally published pledge or signed community benefit agreement">Formal agreement</span>` : ""}
  `;

  const quote = document.createElement("p");
  quote.className = "claim-quote";
  quote.textContent = c.statement;

  // Use wayback_url as fallback when the original source is known-dead.
  const sourceHref = escapeAttr(c.wayback_url || c.source_url);
  const sourceLabel = c.wayback_url
    ? `${escapeHtml(c.source_title)} (archived)`
    : escapeHtml(c.source_title);
  const source = document.createElement("p");
  source.className = "claim-source";
  source.innerHTML = `Source: <a href="${sourceHref}" target="_blank" rel="noopener noreferrer">${sourceLabel}</a>`;

  li.appendChild(meta);
  li.appendChild(quote);
  const siteLinks = claimSiteLinks(c);
  if (siteLinks) {
    const sites = el("p", "claim-sites");
    sites.innerHTML = `Related sites${c.field_evidence?.project_ids?.status === "unverified" ? " (linkage unverified)" : ""}: ${siteLinks}`;
    li.appendChild(sites);
  }
  if (c.review_note) li.appendChild(el("p", "source-review-note", c.review_note));
  li.appendChild(source);
  li.insertAdjacentHTML("beforeend", fieldEvidenceMarkup(c));
  if (c.delivered) li.appendChild(renderDeliveredPanel(c.delivered));
  return li;
}

// Render the delivery-assessment panel attached to a claim. Status is
// surfaced as a badge with a CSS-var-driven color (per stance palette
// precedent — see CLAUDE.md "Color tokens are CSS-var-driven").
function renderDeliveredPanel(d) {
  const div = document.createElement("div");
  div.className = `claim-delivered delivered-${d.status}`;
  const label = DELIVERED_LABELS[d.status] || d.status;
  const tip = DELIVERED_DESCRIPTIONS[d.status] || "";
  const assessed = d.assessed_at || "";
  div.innerHTML = `
    <div class="delivered-header">
      <span class="delivered-badge" title="${escapeAttr(tip)}">${escapeHtml(label)}</span>
      <span class="delivered-label">Delivered vs promised</span>
      ${assessed ? `<span class="delivered-date" title="Curator assessed on">${escapeHtml(assessed)}</span>` : ""}
    </div>
    <p class="delivered-summary">${escapeHtml(d.summary)}</p>
    <p class="delivered-source">Evidence: <a href="${escapeAttr(d.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(d.source_title)}</a></p>
  `;
  return div;
}

function renderMetricBadge(m) {
  const formatted = formatMetric(m);
  return `<span class="claim-metric" title="Structured value attached to this claim">${escapeHtml(
    formatted
  )}</span>`;
}

function formatMetric(m) {
  // Null-safe: this runs inside the Companies render on claims arrival, and a
  // throw there would leave the quotes panel and the matrix blank.
  if (!m || m.value == null) return "";
  const v = m.value;
  if (m.unit === "usd") {
    if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B${m.kind ? ` ${m.kind}` : ""}`;
    if (v >= 1e6) return `$${(v / 1e6).toFixed(0)}M${m.kind ? ` ${m.kind}` : ""}`;
    return `$${v.toLocaleString()}${m.kind ? ` ${m.kind}` : ""}`;
  }
  return `${v.toLocaleString()} ${m.unit}${m.kind ? ` (${m.kind})` : ""}`;
}

// --------------------------------------------------------------------------
// Explorer view rendering
// --------------------------------------------------------------------------

function renderExplorerView() {
  populateCompanyFilter();
  populateStateFilter();
  renderThemeFilterChips();
  wireExplorerFilters();
  syncExplorerFilterUIToState();
  renderProjectList();
  renderProjectMap();
  renderContestedSites();

  // If the page loaded with ?project=<id>, open that project's detail panel
  // now that data + DOM are ready. selectProject is a no-op for unknown ids.
  if (state.pendingProjectId) {
    const pid = state.pendingProjectId;
    state.pendingProjectId = null;
    selectProject(pid);
  }
}

function syncExplorerFilterUIToState() {
  const f = state.explorerFilters;
  const co = document.getElementById("f-company");
  const stt = document.getElementById("f-state");
  const st = document.getElementById("f-status");
  const sn = document.getElementById("f-stance");
  const cn = document.getElementById("f-constituency");
  const so = document.getElementById("f-sort");
  const q = document.getElementById("f-q");
  if (q) q.value = f.q || "";
  if (co) co.value = f.company || "";
  if (stt) stt.value = f.state || "";
  if (st) st.value = f.status || "";
  if (sn) sn.value = f.stance || "";
  if (cn) cn.value = f.constituency || "";
  if (so) so.value = state.explorerSort || "composite";
  // Reflect the active theme into the chip row.
  const row = document.getElementById("theme-filter-row");
  if (row) {
    for (const btn of row.querySelectorAll(".theme-filter-chip")) {
      const active = btn.dataset.theme === (f.theme || "");
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    }
  }
}

function populateStateFilter() {
  const sel = document.getElementById("f-state");
  if (!sel || sel.options.length > 1) return;
  const states = Array.from(
    new Set(state.projects.map((p) => p.state).filter(Boolean))
  ).sort();
  for (const s of states) {
    const opt = document.createElement("option");
    opt.value = s;
    opt.textContent = s;
    sel.appendChild(opt);
  }
}

// Theme-filter chip row. Click a chip to narrow the Explorer to projects with
// ≥1 claim under that theme; click the active chip again to clear. Reads the
// canonical THEMES vocab so a new theme auto-gets a chip.
function renderThemeFilterChips() {
  const row = document.getElementById("theme-filter-row");
  if (!row || row.childElementCount > 0) return;
  for (const t of THEMES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-filter-chip";
    btn.dataset.theme = t;
    btn.setAttribute("aria-pressed", "false");
    btn.style.setProperty("--theme-color", `var(--theme-${t})`);
    btn.innerHTML = `<span class="theme-filter-dot" aria-hidden="true"></span>${escapeHtml(
      THEME_LABELS[t] || t
    )}`;
    btn.addEventListener("click", () => {
      const cur = state.explorerFilters.theme || "";
      state.explorerFilters.theme = cur === t ? "" : t;
      syncExplorerFilterUIToState();
      refreshExplorer();
    });
    row.appendChild(btn);
  }
}

function populateCompanyFilter() {
  const sel = document.getElementById("f-company");
  // Skip if already populated (re-renders).
  if (sel.options.length > 1) return;
  const present = new Set(state.projects.map((p) => p.company_slug));
  for (const co of state.companies) {
    if (!present.has(co.slug)) continue;
    const opt = document.createElement("option");
    opt.value = co.slug;
    opt.textContent = co.name;
    sel.appendChild(opt);
  }
}

// --------------------------------------------------------------------------
// Sites > Contested (v5, 2026-10-08)
//
// Replaces the six-card "Recently contested" rail. Every site with documented
// pushback (contestedReasons) gets a card with a dated local timeline that
// merges the site's typed `updates` (hearings, votes, permits, suits,
// filings) with its community responses. Upcoming announced dates lead.
// --------------------------------------------------------------------------

const SITE_UPDATE_KINDS = [
  "hearing", "vote", "permit", "lawsuit", "filing", "agreement", "construction", "news",
];
const SITE_UPDATE_LABELS = {
  hearing: "Hearing",
  vote: "Vote",
  permit: "Permit",
  lawsuit: "Lawsuit",
  filing: "Filing",
  agreement: "Agreement",
  construction: "Construction",
  news: "News",
};
const CONTESTED_TIMELINE_PREVIEW = 3;
const CONTESTED_PAGE_SIZE = 12;

// Today as YYYY-MM-DD on the READER's calendar. UTC would turn a same-day
// hearing into "Outcome not yet recorded" every US evening, once UTC has
// rolled over (Codex, PR #62).
function todayIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// One merged, dated event list for a site. A typed update is a fact (a vote
// happened); a response is a stance (who said what) and keeps its colour.
function siteTimeline(p) {
  const today = todayIso();
  const events = [];
  for (const u of p.updates || []) {
    events.push({
      date: u.date,
      kind: u.kind,
      label: SITE_UPDATE_LABELS[u.kind] || u.kind,
      title: u.title,
      summary: u.summary || "",
      authority: u.authority || "",
      // A date flagged upcoming that has since passed is "awaiting outcome",
      // not still upcoming -- the refresh hasn't confirmed what happened.
      upcoming: Boolean(u.upcoming) && u.date >= today,
      awaiting: Boolean(u.upcoming) && u.date < today,
      source_url: u.source_url,
      source_title: u.source_title,
    });
  }
  for (const r of (state.responsesByProject && state.responsesByProject.get(p.id)) || []) {
    events.push({
      date: r.date,
      kind: "response",
      stance: r.stance,
      label: `${STANCE_LABELS[r.stance] || r.stance} · ${CONSTITUENCY_LABELS[r.constituency] || r.constituency}`,
      title: r.summary,
      summary: "",
      authority: "",
      upcoming: false,
      awaiting: false,
      source_url: r.source_url,
      source_title: r.source_title,
    });
  }
  // Upcoming first (soonest first), then everything else newest first.
  const up = events.filter((e) => e.upcoming).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((e) => !e.upcoming).sort((a, b) => b.date.localeCompare(a.date));
  return [...up, ...past];
}

function timelineItemHtml(e) {
  // Kind and stance ride on data- attributes (styled by attribute selector)
  // rather than interpolated class names, so the dead-CSS guard can see
  // every class this template applies.
  const flag = e.upcoming
    ? `<span class="tl-flag tl-flag-upcoming">Upcoming</span>`
    : e.awaiting
    ? `<span class="tl-flag tl-flag-awaiting">Outcome not yet recorded</span>`
    : "";
  return `<li class="tl-item" data-kind="${escapeAttr(e.kind)}"${e.stance ? ` data-stance="${escapeAttr(e.stance)}"` : ""}>
    <span class="tl-dot" aria-hidden="true"></span>
    <div class="tl-body">
      <p class="tl-meta"><time datetime="${escapeAttr(e.date)}">${escapeHtml(formatAsOf(e.date))}</time>
        <span class="tl-kind">${escapeHtml(e.label)}</span>${flag}</p>
      <p class="tl-title">${escapeHtml(e.title)}</p>
      ${e.summary ? `<p class="tl-summary">${escapeHtml(e.summary)}</p>` : ""}
      <p class="tl-src">${e.authority ? `${escapeHtml(e.authority)} · ` : ""}<a href="${escapeAttr(e.source_url)}" target="_blank" rel="noopener">${escapeHtml(e.source_title || "Source")} ↗</a></p>
    </div>
  </li>`;
}

// Render a site's timeline into `ol`. `limit` shows a preview with a
// "Show all" toggle; null shows everything.
function renderTimelineInto(ol, p, limit) {
  const events = siteTimeline(p);
  if (!events.length) {
    ol.innerHTML = `<li class="muted">No dated local events recorded for this site yet.</li>`;
    return 0;
  }
  const draw = (all) => {
    const shown = all || !limit ? events : events.slice(0, limit);
    ol.innerHTML = shown.map(timelineItemHtml).join("");
    if (!all && limit && events.length > limit) {
      const li = document.createElement("li");
      li.className = "tl-more";
      li.innerHTML = `<button type="button" class="btn-link">Show all ${events.length} events</button>`;
      li.querySelector("button").addEventListener("click", () => draw(true));
      ol.appendChild(li);
    }
  };
  draw(false);
  return events.length;
}

function contestedSites() {
  return state.projects;
}

function latestActivity(p) {
  const ev = siteTimeline(p).filter((e) => !e.upcoming);
  return ev.length ? ev[0].date : "";
}

function nextUpcoming(p) {
  return siteTimeline(p).find((e) => e.upcoming) || null;
}

function populateContestedFilters(sites) {
  const st = document.getElementById("c-state");
  const co = document.getElementById("c-company");
  if (st && st.options.length === 1) {
    for (const s of [...new Set(sites.map((p) => p.state))].sort()) {
      st.add(new Option(STATE_NAMES[s] || s, s));
    }
  }
  if (co && co.options.length === 1) {
    const present = new Set(sites.map((p) => p.company_slug));
    for (const c of state.companies) if (present.has(c.slug)) co.add(new Option(c.name, c.slug));
  }
  for (const id of ["c-state", "c-company", "c-sort", "c-records"]) {
    const sel = document.getElementById(id);
    if (sel && sel.dataset.wired !== "1") {
      sel.dataset.wired = "1";
      sel.addEventListener("change", renderContestedSites);
    }
  }
}

function renderContestedSites() {
  const list = document.getElementById("contested-list");
  if (!list || !state.projects.length) return;
  const all = contestedSites();
  setSubtabCount("sites-contested-count", all.length);
  populateContestedFilters(all);

  // The company filter is shared with the map: a Companies-card
  // "N contested →" link sets the Explorer company filter, and the reader
  // expects that operator here too.
  const coSel = document.getElementById("c-company");
  // Synced on every change of the shared filter, including back to "" when
  // Map & list's Reset clears it (Codex, PR #62).
  const shared = state.explorerFilters.company || "";
  if (coSel && coSel.dataset.synced !== shared) {
    coSel.value = shared;
    coSel.dataset.synced = shared;
  }
  const fState = (document.getElementById("c-state") || {}).value || "";
  const fCo = (coSel || {}).value || "";
  const sort = (document.getElementById("c-sort") || {}).value || "recent";
  const recordKind = document.getElementById("c-records")?.value || "";

  let sites = all.filter((p) => (!fState || p.state === fState) && (!fCo || p.company_slug === fCo));
  sites = sites.filter(p => !recordKind || (recordKind === "responses"
    ? (state.responsesByProject.get(p.id) || []).length > 0
    : (p.updates || []).some(u => recordKind === "lawsuit" ? u.kind === "lawsuit" : true)));
  const negCount = (p) =>
    ((state.responsesByProject.get(p.id) || []).filter((r) => r.stance === "negative")).length;
  if (sort === "critical") {
    sites.sort((a, b) => negCount(b) - negCount(a) || latestActivity(b).localeCompare(latestActivity(a)));
  } else if (sort === "upcoming") {
    const nd = (p) => (nextUpcoming(p) || {}).date || "9999";
    sites.sort((a, b) => nd(a).localeCompare(nd(b)) || latestActivity(b).localeCompare(latestActivity(a)));
  } else {
    sites.sort((a, b) => latestActivity(b).localeCompare(latestActivity(a)));
  }

  const meta = document.getElementById("contested-meta");
  if (meta) meta.textContent = `${sites.length} of ${all.length} sites`;

  list.innerHTML = "";
  if (!sites.length) {
    list.innerHTML = `<li class="muted">No sites match these filters.</li>`;
    return;
  }
  // Paged: all 58 cards with timelines ran ~47,000px on a phone. A filter
  // change resets to the first page (the key captures every filter).
  const key = `${fState}|${fCo}|${sort}|${recordKind}`;
  if (state.contestedPageKey !== key) {
    state.contestedPageKey = key;
    state.contestedShown = CONTESTED_PAGE_SIZE;
  }
  const shown = sites.slice(0, state.contestedShown);
  for (const p of shown) list.appendChild(renderContestedCard(p));
  const left = sites.length - shown.length;
  if (left > 0) {
    const li = document.createElement("li");
    li.className = "contested-more";
    li.innerHTML = `<button type="button" class="btn-ghost">Show ${Math.min(left, CONTESTED_PAGE_SIZE)} more (${left} not shown)</button>`;
    li.querySelector("button").addEventListener("click", () => {
      state.contestedShown += CONTESTED_PAGE_SIZE;
      renderContestedSites();
    });
    list.appendChild(li);
  }
}

function renderContestedCard(p) {
  const co = state.companiesBySlug.get(p.company_slug);
  const li = document.createElement("li");
  li.className = "contested-card";
  li.dataset.projectId = p.id;
  li.style.setProperty("--co-color", `var(--co-${p.company_slug})`);
  const facts = [
    `${p.city}, ${p.state}`,
    STATUS_LABELS[p.status] || p.status,
    projectCapacitySummary(p),
    p.claimed_investment_usd ? formatProjectField(p, "claimed_investment_usd", formatUsd) : null,
  ].filter(Boolean);
  const next = nextUpcoming(p);
  const responses = state.responsesByProject.get(p.id) || [];
  const reasons = responses.length ? `<li class="reason-chip">${responses.length} community response${responses.length === 1 ? "" : "s"}</li>` : "";
  li.innerHTML = `
    <header class="contested-head">
      <h3 class="contested-name">${escapeHtml(p.name)}</h3>
      <p class="contested-facts">${[co ? co.name : p.company_slug, ...facts].map(escapeHtml).join(" · ")}</p>
      <ul class="reason-chips" role="list" aria-label="Related records">${reasons}</ul>
    </header>
    ${
      next
        ? `<p class="contested-next"><span class="tl-flag tl-flag-upcoming">Next</span>
            <time datetime="${escapeAttr(next.date)}">${escapeHtml(formatAsOf(next.date))}</time> — ${escapeHtml(next.title)}</p>`
        : ""
    }
    <ol class="timeline" role="list" aria-label="Local timeline"></ol>
    <footer class="contested-foot">
      <button type="button" class="btn-ghost contested-open">Full site record</button>
    </footer>`;
  renderTimelineInto(li.querySelector(".timeline"), p, CONTESTED_TIMELINE_PREVIEW);
  li.querySelector(".contested-open").addEventListener("click", () => {
    setActiveSubtab("sites", "map");
    selectProject(p.id);
    const d = document.getElementById("project-detail");
    if (d) d.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  });
  return li;
}

// "Last checked" line for a detail panel (#72). captured_at is when a curator
// last read the source, not when the status was confirmed today; an open
// record (proposed / pending) that old may have moved, so say so rather than
// let the global refresh stamp imply it was rechecked.
const STALE_OPEN_DAYS = 21;
function checkedLine(rec, today = new Date()) {
  const d = rec.captured_at;
  if (!d) return "Last checked: not recorded";
  let line = `Last checked against source: ${d}`;
  const open = rec.status === "proposed" || rec.status === "pending";
  // Calendar days in UTC, so a DST change can't move the 21-day boundary.
  const then = Date.parse(d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.floor((now - then) / 86400000);
  if (open && Number.isFinite(days) && days > STALE_OPEN_DAYS) {
    line += ` · status not re-checked in ${days} days; it may have changed`;
  }
  return line;
}

function truncate(s, n) {
  if (!s) return "";
  return s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…";
}

function wireExplorerFilters() {
  // Guard against double-wiring on Explorer re-render.
  const root = document.querySelector(".explorer-filters");
  if (root && root.dataset.wired === "1") return;
  if (root) root.dataset.wired = "1";

  document.getElementById("f-q").addEventListener("input", (e) => {
    state.explorerFilters.q = e.target.value.trim();
    refreshExplorer({ deferMap: true });
  });
  document.getElementById("f-company").addEventListener("change", (e) => {
    state.explorerFilters.company = e.target.value;
    refreshExplorer();
  });
  const stateSel = document.getElementById("f-state");
  if (stateSel) {
    stateSel.addEventListener("change", (e) => {
      state.explorerFilters.state = e.target.value;
      refreshExplorer();
    });
  }
  document.getElementById("f-status").addEventListener("change", (e) => {
    state.explorerFilters.status = e.target.value;
    refreshExplorer();
  });
  document.getElementById("f-stance").addEventListener("change", (e) => {
    state.explorerFilters.stance = e.target.value;
    refreshExplorer();
  });
  const constituencySel = document.getElementById("f-constituency");
  if (constituencySel) {
    constituencySel.addEventListener("change", (e) => {
      state.explorerFilters.constituency = e.target.value;
      refreshExplorer();
    });
  }
  const sortSel = document.getElementById("f-sort");
  if (sortSel) {
    sortSel.addEventListener("change", (e) => {
      const v = e.target.value;
      state.explorerSort = SORT_OPTIONS.includes(v) ? v : "composite";
      renderProjectList();
    });
  }
  document.getElementById("f-reset").addEventListener("click", () => {
    state.explorerFilters = { ...EMPTY_EXPLORER_FILTERS };
    state.explorerSort = "composite";
    if (sortSel) sortSel.value = "composite";
    syncExplorerFilterUIToState();
    refreshExplorer();
  });
  document.getElementById("detail-close").addEventListener("click", closeDetail);
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      state.activeView === "explorer" &&
      state.selectedProjectId
    ) {
      closeDetail();
    }
  });
  wireDetailTabs();
  wireBtn("explorer-csv-btn", downloadExplorerCSV);
  wireBtn("explorer-pdf-btn", exportExplorerToPDF);
}

// --------------------------------------------------------------------------
// Detail-panel tabs (Overview / Claims / Community)
// --------------------------------------------------------------------------

// The user's last explicitly-clicked detail tab persists *within session*.
// Page reload resets to "overview". Per CLAUDE.md cross-project lesson —
// hardcoded snap-back to Overview on every selectProject() forces users
// browsing the same tab across projects to re-click on every selection.
let _lastDetailTab = "overview";

const DETAIL_TABS = ["overview", "claims", "responses", "timeline"];

function wireDetailTabs() {
  for (const name of DETAIL_TABS) {
    const btn = document.getElementById(`dtab-${name}`);
    if (!btn) continue;
    btn.addEventListener("click", () => {
      _lastDetailTab = name;
      setActiveDetailTab(name);
    });
  }
}


// Wire up moratoriums view filter controls
function wireMoratoriumsFilters() {
  const statusFilter = document.getElementById("moratorium-status-filter");
  const typeFilter = document.getElementById("moratorium-type-filter");

  if (statusFilter && !statusFilter.dataset.wired) {
    statusFilter.dataset.wired = "1";
    statusFilter.addEventListener("change", () => {
      renderMoratoriumsView();
    });
  }
  if (typeFilter && !typeFilter.dataset.wired) {
    typeFilter.dataset.wired = "1";
    typeFilter.addEventListener("change", () => {
      renderMoratoriumsView();
    });
  }
  const q = document.getElementById("moratorium-q");
  if (q && !q.dataset.wired) {
    q.dataset.wired = "1";
    q.addEventListener("input", () => renderMoratoriumsView());
  }
}

function wireMoratoriumDetail() {
  const overlay = document.getElementById("moratorium-modal");
  const closeBtn = document.getElementById("moratorium-detail-close");
  if (closeBtn && !closeBtn.dataset.wired) {
    closeBtn.dataset.wired = "1";
    closeBtn.addEventListener("click", closeMoratoriumDetail);
  }
  if (overlay && !overlay.dataset.wired) {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.closest("[data-moratorium-close]")) {
        closeMoratoriumDetail();
      }
    });
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !overlay.hidden) trapModalFocus(e, overlay);
    });
    overlay.dataset.wired = "1";
  }
  if (!document._moratoriumEscWired) {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMoratoriumDetail();
    });
    document._moratoriumEscWired = true;
  }

  wireBtn("moratoriums-csv-btn", downloadMoratoriumsCSV);
  wireBtn("moratoriums-pdf-btn", exportMoratoriumsToPDF);
}

// Lazy-load html2pdf from cdnjs on first use (the moratorium PDF export) rather
// than blocking first paint — and every Playwright `page.goto(..., "load")` — on
// an external CDN script in <head>. Cached so repeat clicks don't re-inject; the
// SRI hash is the official cdnjs value so the loaded bundle is still verified.
const HTML2PDF_SRC =
  "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
const HTML2PDF_SRI =
  "sha512-GsLlZN/3F2ErC5ifS5QtgpiJtWd43JWSuIgh7mbzZ8zBps+dvLusV+eNQATqgA/HdeKFVgA5v3S/cIrLF7QnIg==";
let _html2pdfPromise = null;
function loadHtml2Pdf() {
  if (window.html2pdf) return Promise.resolve(window.html2pdf);
  if (_html2pdfPromise) return _html2pdfPromise;
  _html2pdfPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = HTML2PDF_SRC;
    s.integrity = HTML2PDF_SRI;
    s.crossOrigin = "anonymous";
    s.referrerPolicy = "no-referrer";
    s.onload = () => resolve(window.html2pdf);
    s.onerror = () => {
      _html2pdfPromise = null; // allow a retry on the next click
      reject(new Error("Failed to load html2pdf"));
    };
    document.head.appendChild(s);
  });
  return _html2pdfPromise;
}

// Hardcoded status palette for the standalone PDF artifact. html2canvas
// rasterizes a snapshot and won't reliably resolve the app's CSS custom
// properties, so the export carries its own (light-theme) colors.
const MPDF_STATUS = {
  enacted: { ink: "#2f7a4d", soft: "#e8f2ec", label: "Enacted" },
  proposed: { ink: "#b07024", soft: "#f6edda", label: "Proposed" },
  failed: { ink: "#a3372f", soft: "#f6e1de", label: "Failed" },
  lifted: { ink: "#4b5563", soft: "#e5e7eb", label: "Lifted" },
  expired: { ink: "#4b5563", soft: "#e5e7eb", label: "Expired" },
};

function _mpdfPill(status) {
  const s = MPDF_STATUS[status] || { ink: "#555", soft: "#eee", label: status };
  return `<span class="mpdf-pill" style="color:${s.ink};background:${s.soft}">${escapeHtml(s.label)}</span>`;
}

function _mpdfMiniBars(rows, accent) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return rows
    .map(
      (r) => `<div class="mpdf-bar-row">
        <span class="mpdf-bar-label">${escapeHtml(r.label)}</span>
        <span class="mpdf-bar-track"><span class="mpdf-bar-fill" style="width:${(r.value / max) * 100}%;background:${r.color || accent}"></span></span>
        <span class="mpdf-bar-val">${r.value}</span>
      </div>`
    )
    .join("");
}

function _mpdfSourcesList(m) {
  const items = [];
  if (m.source_url) {
    items.push({ url: String(m.source_url), title: m.source_title || "Primary source", primary: true });
  }
  (m.resources || []).forEach((r) => {
    if (r && r.url) items.push({ url: String(r.url), title: r.title || "Source", primary: false });
  });
  if (!items.length) return "";
  const seen = new Set();
  const lis = items
    .filter((i) => (seen.has(i.url) ? false : seen.add(i.url)))
    .map(
      (i) => `<li>${i.primary ? '<span class="mpdf-src-tag">primary</span>' : ""}<a href="${escapeAttr(i.url)}">${escapeHtml(i.title)}</a><span class="mpdf-src-url">${escapeHtml(i.url)}</span></li>`
    )
    .join("");
  return `<ul class="mpdf-src">${lis}</ul>`;
}

async function exportMoratoriumsToPDF() {
  if (!state.moratoriums || state.moratoriums.length === 0) {
    alert("No moratoriums to export");
    return;
  }

  const statusFilter = document.getElementById("moratorium-status-filter")?.value || "";
  const typeFilter = document.getElementById("moratorium-type-filter")?.value || "";
  const filtered = filteredMoratoriums();

  // Sort: enacted (date desc) → proposed → failed, matching the on-screen table.
  filtered.sort((a, b) => {
    const order = { enacted: 0, proposed: 1, failed: 2, lifted: 3, expired: 4 };
    if (order[effectiveStatus(a)] !== order[effectiveStatus(b)]) return order[effectiveStatus(a)] - order[effectiveStatus(b)];
    if (a.enacted_date && b.enacted_date) return new Date(b.enacted_date) - new Date(a.enacted_date);
    return a.jurisdiction.localeCompare(b.jurisdiction);
  });

  // ---- Aggregates for the summary page ----
  const count = (fn) => filtered.filter(fn).length;
  const statusRows = MOR_DISPLAY_STATUSES.map((s) => ({
    label: MOR_STATUS_LABELS[s],
    value: count((m) => effectiveStatus(m) === s),
    color: MPDF_STATUS[s].ink,
  })).filter((r) => r.value > 0);
  const jurOrder = ["state", "county", "city", "federal", "tribal"];
  const jurLabels = { state: "State", county: "County", city: "City", federal: "Federal", tribal: "Tribal" };
  const jurRows = jurOrder
    .map((t) => ({ label: jurLabels[t], value: count((m) => m.jurisdiction_type === t) }))
    .filter((r) => r.value > 0);
  const reasonCounts = {};
  MORATORIUM_REASON_TYPES.forEach((r) => (reasonCounts[r] = 0));
  filtered.forEach((m) => (m.key_reasons || []).forEach((r) => {
    if (reasonCounts[r] !== undefined) reasonCounts[r]++;
  }));
  const reasonRows = MORATORIUM_REASON_TYPES.map((r) => ({
    label: MORATORIUM_REASON_LABELS[r] || r,
    value: reasonCounts[r],
  })).filter((r) => r.value > 0).sort((a, b) => b.value - a.value);

  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const filterBits = [];
  if (statusFilter) filterBits.push(`status: ${MOR_STATUS_LABELS[statusFilter] || statusFilter}`);
  if (typeFilter) filterBits.push(`level: ${jurLabels[typeFilter] || typeFilter}`);
  const filterNote = filterBits.length ? ` · filtered by ${filterBits.join(", ")}` : "";

  // ---- Directory table rows ----
  const tableRows = filtered
    .map((m, i) => {
      const reasons = (m.key_reasons || []).map((r) => MORATORIUM_REASON_LABELS[r] || r).join(", ");
      const dur = escapeHtml(m.duration_description || "—");
      const eff = m.enacted_date || m.effective_date || "—";
      return `<tr class="${i % 2 ? "alt" : ""}">
        <td class="jur">${escapeHtml(m.jurisdiction)}${m.bill_number ? `<span class="billid">${escapeHtml(m.bill_number)}</span>` : ""}</td>
        <td>${escapeHtml(m.jurisdiction_type)}</td>
        <td>${_mpdfPill(effectiveStatus(m))}</td>
        <td>${dur}</td>
        <td class="num">${escapeHtml(eff)}</td>
        <td class="reasons">${escapeHtml(reasons || "—")}</td>
      </tr>`;
    })
    .join("");

  // ---- Per-record detail cards (grouped by status) ----
  const cards = filtered
    .map((m) => {
      const meta = [];
      meta.push(`${escapeHtml(m.jurisdiction_type)}`);
      if (m.duration_description) meta.push(escapeHtml(m.duration_description));
      if (m.enacted_date) meta.push(`enacted ${escapeHtml(m.enacted_date)}`);
      else if (m.effective_date) meta.push(`effective ${escapeHtml(m.effective_date)}`);
      if (m.power_threshold_mw) meta.push(`≥ ${m.power_threshold_mw} MW`);
      if (m.bill_number) meta.push(escapeHtml(m.bill_number));
      const vote = m.legislative_votes || m.city_council_vote;
      if (vote) meta.push(`vote ${escapeHtml(vote)}`);
      const reasonChips = (m.key_reasons || [])
        .map((r) => `<span class="mpdf-chip">${escapeHtml(MORATORIUM_REASON_LABELS[r] || r)}</span>`)
        .join("");
      const failNote = m.status === "failed" && m.failure_reason
        ? `<p class="mpdf-note">Why it failed: ${escapeHtml(m.failure_reason)}</p>` : "";
      return `<div class="mpdf-card">
        <div class="mpdf-card-head">
          <h3>${escapeHtml(m.jurisdiction)}</h3>
          ${_mpdfPill(effectiveStatus(m))}
        </div>
        <div class="mpdf-card-meta">${meta.join(" &nbsp;·&nbsp; ")}</div>
        ${reasonChips ? `<div class="mpdf-chips">${reasonChips}</div>` : ""}
        <p class="mpdf-card-summary">${escapeHtml(m.summary || "")}</p>
        ${failNote}
        ${_mpdfSourcesList(m)}
      </div>`;
    })
    .join("");

  const style = `<style>
    .mpdf { font-family: -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; color: #1a1a1a; font-size: 11px; line-height: 1.45; -webkit-font-feature-settings: "tnum" 1; font-feature-settings: "tnum" 1; }
    .mpdf h1, .mpdf h2, .mpdf h3 { font-family: Georgia, "Times New Roman", serif; }
    .mpdf-cover { border-bottom: 2px solid #1a1a1a; padding-bottom: 14px; margin-bottom: 18px; }
    .mpdf-kicker { text-transform: uppercase; letter-spacing: 0.09em; font-size: 9.5px; color: #6b6b6b; font-weight: 600; }
    .mpdf-cover h1 { font-size: 27px; margin: 5px 0 6px; line-height: 1.1; color: #111; }
    .mpdf-dek { font-size: 12.5px; color: #3a3a3a; max-width: 34em; margin: 0 0 9px; line-height: 1.4; }
    .mpdf-meta { font-size: 10px; color: #6b6b6b; }
    .mpdf-stats { display: flex; gap: 9px; margin: 16px 0 14px; }
    .mpdf-stat { flex: 1; border: 1px solid #e2e2e2; border-radius: 7px; padding: 9px 11px; border-top: 3px solid #999; }
    .mpdf-stat .n { display: block; font-family: Georgia, serif; font-size: 22px; font-weight: 700; line-height: 1; }
    .mpdf-stat .l { display: block; font-size: 9.5px; color: #6b6b6b; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 3px; }
    .mpdf-summary { display: flex; gap: 22px; margin: 4px 0 8px; }
    .mpdf-summary > div { flex: 1; }
    .mpdf-summary h2 { font-size: 12px; margin: 0 0 7px; color: #333; }
    .mpdf-bar-row { display: grid; grid-template-columns: 82px 1fr 20px; align-items: center; gap: 6px; margin-bottom: 4px; }
    .mpdf-bar-label { font-size: 9.5px; text-align: right; color: #333; }
    .mpdf-bar-track { background: #eee; border-radius: 3px; height: 11px; overflow: hidden; }
    .mpdf-bar-fill { display: block; height: 100%; }
    .mpdf-bar-val { font-size: 9.5px; font-weight: 700; }
    .mpdf-pill { display: inline-block; padding: 1px 7px; border-radius: 999px; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
    h2.mpdf-h2 { font-size: 15px; margin: 20px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #ddd; color: #111; }
    table.mpdf-table { width: 100%; border-collapse: collapse; font-size: 10px; }
    table.mpdf-table th { text-align: left; font-family: Georgia, serif; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.04em; color: #555; border-bottom: 1.5px solid #333; padding: 5px 6px; }
    table.mpdf-table td { padding: 5px 6px; border-bottom: 1px solid #eee; vertical-align: top; }
    table.mpdf-table tr.alt td { background: #fafafa; }
    table.mpdf-table td.jur { font-weight: 600; }
    table.mpdf-table td .billid { display: block; font-size: 8.5px; color: #888; font-weight: 400; }
    table.mpdf-table td.reasons { color: #555; font-size: 9px; }
    .mpdf-cards { margin-top: 6px; }
    .mpdf-card { border: 1px solid #e5e5e5; border-left: 3px solid #bbb; border-radius: 6px; padding: 9px 12px; margin-bottom: 9px; page-break-inside: avoid; }
    .mpdf-card-head { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
    .mpdf-card-head h3 { font-size: 13.5px; margin: 0; color: #111; }
    .mpdf-card-meta { font-size: 9.5px; color: #666; margin: 3px 0 5px; }
    .mpdf-chips { margin-bottom: 5px; }
    .mpdf-chip { display: inline-block; background: #eef1f4; color: #34506b; font-size: 8.5px; padding: 1px 6px; border-radius: 4px; margin: 0 3px 3px 0; }
    .mpdf-card-summary { margin: 0 0 5px; font-size: 10.5px; color: #2a2a2a; line-height: 1.45; }
    .mpdf-note { margin: 0 0 5px; font-size: 9.5px; color: #a3372f; }
    ul.mpdf-src { list-style: none; margin: 4px 0 0; padding: 6px 0 0; border-top: 1px dashed #e0e0e0; }
    ul.mpdf-src li { font-size: 9px; margin-bottom: 3px; line-height: 1.35; }
    ul.mpdf-src a { color: #2f5d8a; text-decoration: none; font-weight: 600; }
    .mpdf-src-tag { display: inline-block; background: #2f5d8a; color: #fff; font-size: 7.5px; text-transform: uppercase; letter-spacing: 0.04em; padding: 0 4px; border-radius: 3px; margin-right: 5px; vertical-align: middle; }
    .mpdf-src-url { display: block; color: #999; font-size: 8px; word-break: break-all; }
    .mpdf-section { page-break-before: always; }
    .mpdf-foot { margin-top: 8px; font-size: 8.5px; color: #999; border-top: 1px solid #eee; padding-top: 6px; }
  </style>`;

  const html = `${style}<div class="mpdf">
    <div class="mpdf-cover">
      <div class="mpdf-kicker">Data Center Policy Tracker</div>
      <h1>Data Center Moratoriums &amp; Restrictions</h1>
      <p class="mpdf-dek">Enacted, proposed, and failed limits on data center development across U.S. city, county, state, and federal jurisdictions.</p>
      <div class="mpdf-meta">As of ${today} · ${filtered.length} record${filtered.length === 1 ? "" : "s"}${filterNote}</div>
    </div>

    <div class="mpdf-stats">
      <div class="mpdf-stat" style="border-top-color:#333"><span class="n">${filtered.length}</span><span class="l">Total</span></div>
      <div class="mpdf-stat" style="border-top-color:${MPDF_STATUS.enacted.ink}"><span class="n">${count((m) => effectiveStatus(m) === "enacted")}</span><span class="l">Enacted</span></div>
      <div class="mpdf-stat" style="border-top-color:${MPDF_STATUS.proposed.ink}"><span class="n">${count((m) => effectiveStatus(m) === "proposed")}</span><span class="l">Proposed</span></div>
      <div class="mpdf-stat" style="border-top-color:${MPDF_STATUS.failed.ink}"><span class="n">${count((m) => effectiveStatus(m) === "failed")}</span><span class="l">Failed</span></div>
      <div class="mpdf-stat" style="border-top-color:${MPDF_STATUS.lifted.ink}"><span class="n">${count((m) => effectiveStatus(m) === "lifted")}</span><span class="l">Lifted</span></div>
      <div class="mpdf-stat" style="border-top-color:${MPDF_STATUS.expired.ink}"><span class="n">${count((m) => effectiveStatus(m) === "expired")}</span><span class="l">Expired</span></div>
    </div>

    <div class="mpdf-summary">
      <div><h2>By jurisdiction level</h2>${_mpdfMiniBars(jurRows, "#2f5d8a")}</div>
      <div><h2>Concerns cited</h2>${_mpdfMiniBars(reasonRows, "#2f5d8a")}</div>
    </div>

    <h2 class="mpdf-h2">Directory</h2>
    <table class="mpdf-table">
      <thead><tr><th>Jurisdiction</th><th>Level</th><th>Status</th><th>Duration</th><th>Effective</th><th>Concerns</th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table>

    <h2 class="mpdf-h2 mpdf-section">Record details &amp; sources</h2>
    <div class="mpdf-cards">${cards}</div>

    <div class="mpdf-foot">Generated from the Data Center Policy Tracker. Every record links to its primary government or authoritative source. Stance and status reflect the capture date; policies change — verify against the linked source before relying on any record.</div>
  </div>`;

  const element = document.createElement("div");
  element.innerHTML = html;

  const opt = {
    margin: [12, 12, 14, 12],
    filename: `moratoriums-${new Date().toISOString().split("T")[0]}.pdf`,
    // scale 1.6 + jpeg 0.9 keeps 10px table text crisp while roughly halving the
    // file vs scale:2 (a 90-record export with per-record cards runs ~30 pages).
    image: { type: "jpeg", quality: 0.9 },
    html2canvas: { scale: 1.6, useCORS: true, letterRendering: true },
    jsPDF: { orientation: "portrait", unit: "mm", format: "a4", compress: true },
    pagebreak: { mode: ["css", "legacy"], avoid: ".mpdf-card" },
  };

  let lib;
  try {
    lib = await loadHtml2Pdf();
  } catch (err) {
    console.error(err);
    alert("Could not load the PDF library. Check your connection and try again.");
    return;
  }
  lib().set(opt).from(element).save();
}

function setActiveDetailTab(name) {
  if (!DETAIL_TABS.includes(name)) name = "overview";
  for (const t of DETAIL_TABS) {
    const btn = document.getElementById(`dtab-${t}`);
    const pane = document.getElementById(`dpane-${t}`);
    const active = t === name;
    if (btn) btn.setAttribute("aria-selected", active ? "true" : "false");
    if (pane) pane.hidden = !active;
  }
}

function resetDetailTabs() {
  setActiveDetailTab(_lastDetailTab);
}

function updateDetailTabCounts(claimsCount, responsesCount) {
  const claimsBadge = document.getElementById("dtab-claims-count");
  const respBadge = document.getElementById("dtab-responses-count");
  if (claimsBadge) {
    if (claimsCount > 0) {
      claimsBadge.textContent = String(claimsCount);
      claimsBadge.hidden = false;
    } else {
      claimsBadge.hidden = true;
    }
  }
  if (respBadge) {
    if (responsesCount > 0) {
      respBadge.textContent = String(responsesCount);
      respBadge.hidden = false;
    } else {
      respBadge.hidden = true;
    }
  }
}

// The list and URL update on every keystroke (cheap, and Back must see the
// query); the map's markers and fitBounds wait until typing pauses, so the
// map doesn't rebuild and jump on each letter.
let _explorerMapTimer = null;
function refreshExplorer({ deferMap = false } = {}) {
  state.sitesShown = SITES_PAGE;
  renderContestedSites();
  renderProjectList();
  clearTimeout(_explorerMapTimer);
  if (deferMap) _explorerMapTimer = setTimeout(refreshMapMarkers, 200);
  else refreshMapMarkers();
  writeFiltersToUrl();
}

// Free-text site search: name, place, operator. Every word must match, so
// "memphis xai" narrows rather than widens.
function matchesSiteQuery(p, q) {
  if (!q) return true;
  const co = state.companiesBySlug.get(p.company_slug);
  const words = [p.name, p.city, STATE_NAMES[p.state], co && co.name, p.company_slug]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  // Each query word must start a word in the record. A two-letter state
  // code means that state only: "va" finds Virginia, not Nevada or "Valley".
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) =>
      w.length === 2 && STATE_NAMES[w.toUpperCase()]
        ? w === String(p.state).toLowerCase()
        : words.some((x) => x.startsWith(w))
    );
}

function filteredProjects() {
  const f = state.explorerFilters;
  const items = state.projects.filter((p) => {
    if (!matchesSiteQuery(p, f.q)) return false;
    if (f.company && p.company_slug !== f.company) return false;
    if (f.state && p.state !== f.state) return false;
    if (f.status && p.status !== f.status) return false;
    if (f.theme) {
      const cs = state.claimsByProject.get(p.id) || [];
      if (!cs.some((c) => c.theme === f.theme)) return false;
    }
    if (f.stance) {
      const rs = state.responsesByProject.get(p.id) || [];
      if (!rs.some((r) => r.stance === f.stance)) return false;
    }
    if (f.constituency) {
      const rs = state.responsesByProject.get(p.id) || [];
      if (!rs.some((r) => r.constituency === f.constituency)) return false;
    }
    return true;
  });
  return sortProjects(items, state.explorerSort);
}

// Per-project benefit metric extractors. Null/undefined investment or jobs
// counts as 0 — projects that haven't disclosed a number rank below ones
// that have, which matches the "most benefit" framing (undisclosed = not
// yet visible to the public).
function projectInvestment(p) {
  return p.claimed_investment_usd || 0;
}
function projectJobs(p) {
  return p.claimed_jobs || 0;
}
function projectClaimsCount(p) {
  const cs = state.claimsByProject.get(p.id);
  return cs ? cs.length : 0;
}

// Composite score = equal-weight average of three normalized axes
// (investment, jobs, claim count). Normalization is min-max against the
// full dataset (not the filtered subset) so a project's score doesn't
// shift as the user filters — the ranking represents the project's
// standing in the catalog as a whole. Returns [0, 1].
function buildCompositeScorer() {
  const maxInv = Math.max(1, ...state.projects.map(projectInvestment));
  const maxJobs = Math.max(1, ...state.projects.map(projectJobs));
  const maxClaims = Math.max(1, ...state.projects.map(projectClaimsCount));
  return (p) => {
    const inv = projectInvestment(p) / maxInv;
    const jobs = projectJobs(p) / maxJobs;
    const claims = projectClaimsCount(p) / maxClaims;
    return (inv + jobs + claims) / 3;
  };
}

function sortProjects(items, sortKey) {
  let scoreFn;
  switch (sortKey) {
    case "investment":
      scoreFn = projectInvestment;
      break;
    case "jobs":
      scoreFn = projectJobs;
      break;
    case "claims":
      scoreFn = projectClaimsCount;
      break;
    case "composite":
    default:
      scoreFn = buildCompositeScorer();
      break;
  }
  // Descending by score; stable tiebreaker on project name so
  // re-renders don't reshuffle equal-scoring items.
  return items
    .map((p) => ({ p, score: scoreFn(p) }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.p.name.localeCompare(b.p.name);
    })
    .map((x) => x.p);
}

const SITES_PAGE = 20;
const RATE_CASE_PHONE_PAGE = 10;
const TARIFF_PHONE_PAGE = 15;
const COMPANY_CARD_PHONE_PAGE = 8;
const SITES_PAGED_QUERY = "(max-width: 700px)";

// Phone paging (#79): how many of `total` rows to render for list `key`.
// The count resets whenever `filterKey` (the list's current filters) changes,
// so a new search starts from the top page again. Desktop renders everything.
const _phonePages = {};
function phonePageSize(key, total, page, filterKey = "") {
  if (!window.matchMedia(SITES_PAGED_QUERY).matches) return total;
  return listPageSize(key, total, page, filterKey);
}
// Pages a list at every width (the moratorium directory ran 27 desktop
// screens unpaged). Same state and "Show more" control as phonePageSize.
function listPageSize(key, total, page, filterKey = "") {
  const cur = _phonePages[key];
  if (!cur || cur.filterKey !== filterKey) _phonePages[key] = { shown: page, filterKey };
  return Math.min(total, _phonePages[key].shown);
}
function phonePageMore(key, page) {
  _phonePages[key].shown += page;
}
// After "Show more" re-renders a list, the clicked button is gone; move
// focus to the first newly shown item so keyboard and screen-reader users
// continue where they were instead of restarting at <body>.
function focusNth(container, n) {
  const item = container && container.children[n];
  if (!item) return;
  const inner = item.querySelector(".project-card-btn");
  if (inner) {
    inner.focus({ preventScroll: false });
    return;
  }
  if (!item.hasAttribute("tabindex")) item.tabIndex = -1;
  item.focus({ preventScroll: false });
}
// Crossing the phone breakpoint (rotation, resize) switches lists between
// paged and full; re-render whichever are on the page.
if (window.matchMedia) {
  window.matchMedia(SITES_PAGED_QUERY).addEventListener("change", () => {
    if (state.explorerLoaded) renderProjectList();
    if (state.moratoriums && state.moratoriums.length) renderMoratoriumsView();
    if (document.getElementById("rp-scorecard")?.children.length) renderRatepayerScorecard();
    if (state.companies && state.companies.length && document.getElementById("co-cards")?.children.length) renderCompanyCards();
    if (state.tariffs && state.tariffs.length && document.getElementById("tariffs-tbody")?.children.length) renderTariffsTable();
    if (state.rateCases && state.rateCases.length && document.getElementById("rate-cases-list")?.children.length) renderRateCases();
    if (state.activeView === "benefits" && benefitsPane() === "agreements" && state.policies.length) renderAgreementsView();
  });
}
// A "Show N more" control as an <li> (lists) or a full-width <tr> (tables).
function showMoreControl(tag, remaining, page, onClick, colspan = 1) {
  const btn = el("button", "btn-ghost", `Show ${Math.min(page, remaining)} more of ${remaining}`);
  btn.type = "button";
  btn.addEventListener("click", onClick);
  if (tag === "tr") {
    const tr = el("tr", "project-list-more");
    const td = el("td");
    td.colSpan = colspan;
    td.append(btn);
    tr.append(td);
    return tr;
  }
  const li = el("li", "project-list-more");
  li.append(btn);
  return li;
}

function renderProjectList() {
  const list = document.getElementById("project-list");
  const meta = document.getElementById("explorer-meta");
  list.innerHTML = "";
  const items = filteredProjects();
  meta.textContent = `${items.length} of ${state.projects.length} sites`;
  setSubtabCount("sites-map-count", state.projects.length);
  const fc = document.getElementById("explorer-filter-count");
  if (fc) fc.textContent = items.length === state.projects.length ? "" : `${items.length} match`;

  if (items.length === 0) {
    const li = document.createElement("li");
    li.className = "muted";
    li.textContent = "No projects match the current filter.";
    list.appendChild(li);
    return;
  }

  // Phones: 20 cards, then "Show more" (#79: the full list ran ~21 screens).
  // Desktop scrolls the list inside the map sidebar, so it renders them all.
  // A selected site always renders, even past the current page.
  const paged = window.matchMedia(SITES_PAGED_QUERY).matches;
  const shown = paged ? Math.min(state.sitesShown, items.length) : items.length;
  for (const p of items.slice(0, shown)) {
    list.appendChild(renderProjectCard(p));
  }
  // A selected site past the page renders on its own, after the page, rather
  // than expanding the page to its index (Codex review of #82: picking the
  // last marker restored the full ~21-screen list).
  const sel = items.findIndex((p) => p.id === state.selectedProjectId);
  if (sel >= shown) list.appendChild(renderProjectCard(items[sel]));
  if (shown < items.length) {
    const li = el("li", "project-list-more");
    const btn = el("button", "btn-ghost", `Show ${Math.min(SITES_PAGE, items.length - shown)} more of ${items.length - shown}`);
    btn.type = "button";
    btn.addEventListener("click", () => {
      state.sitesShown = shown + SITES_PAGE;
      renderProjectList();
      focusNth(list, shown);
    });
    li.append(btn);
    list.appendChild(li);
  }
}

function renderProjectCard(p) {
  const co = state.companiesBySlug.get(p.company_slug);
  const responses = state.responsesByProject.get(p.id) || [];
  const stances = new Set(responses.map((r) => r.stance));
  const moratoriums = state.projectMoratoriums?.get(p.id) || [];

  const li = document.createElement("li");
  li.className = "project-card";
  li.dataset.projectId = p.id;
  li.style.setProperty("--co-color", `var(--co-${p.company_slug})`);

  if (state.selectedProjectId === p.id) li.classList.add("active");

  const tally = { positive: 0, mixed: 0, negative: 0 };
  for (const r of responses) tally[r.stance] = (tally[r.stance] || 0) + 1;
  const contested = isContestedSite(p);
  const next = nextUpcoming(p);

  const moratoriumBadges = moratoriums
    .map((m) => `<span class="badge badge-moratorium badge-moratorium-${effectiveStatus(m)}" title="Affected by ${m.jurisdiction} ${effectiveStatus(m)} moratorium">${escapeHtml(m.jurisdiction)}</span>`)
    .join("");

  const figures = [
    projectCapacitySummary(p),
    p.claimed_investment_usd ? formatProjectField(p, "claimed_investment_usd", formatUsd) : null,
  ].filter(Boolean);

  li.innerHTML = `
    <div class="project-card-top">
      <span class="status-pill status-${escapeAttr(p.status)}">${escapeHtml(STATUS_LABELS[p.status] || p.status)}</span>

    </div>
    <p class="project-name"><button type="button" class="project-card-btn" aria-label="${escapeAttr(p.name)} — view details">${escapeHtml(p.name)}</button></p>
    <div class="project-meta">
      <span>${escapeHtml(co ? co.name : p.company_slug)}</span>
      <span>${escapeHtml(p.city)}, ${escapeHtml(p.state)}</span>
      ${figures.map((f) => `<span>${escapeHtml(f)}</span>`).join("")}
    </div>
    ${responses.length ? `<p class="project-stance-row stance-words">${stanceWords(tally.positive, tally.mixed, tally.negative)}</p>` : ""}
    ${next ? `<p class="project-next">Next: ${escapeHtml(formatAsOf(next.date))} — ${escapeHtml(truncate(next.title, 70))}</p>` : ""}
    ${moratoriumBadges ? `<div class="project-moratoriums-row">${moratoriumBadges}</div>` : ""}
  `;

  // The whole card is clickable for pointer users; the name button (stretched
  // over the card in CSS) carries focus and Enter/Space natively.
  li.addEventListener("click", () => selectProject(p.id));
  return li;
}

// --------------------------------------------------------------------------
// Map (Leaflet, lazy-loaded)
// --------------------------------------------------------------------------

async function ensureLeaflet() {
  if (state.leafletLoaded) return;
  await Promise.all([loadCss(LEAFLET_CSS_URL), loadScript(LEAFLET_JS_URL)]);
  state.leafletLoaded = true;
}

const LEAFLET_CSS_URL = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS_URL = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

function loadCss(href) {
  return new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.crossOrigin = "anonymous";
    link.onload = () => resolve();
    link.onerror = () => reject(new Error("Failed to load " + href));
    document.head.appendChild(link);
  });
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.crossOrigin = "anonymous";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load " + src));
    document.head.appendChild(s);
  });
}

function renderProjectMap() {
  const el = document.getElementById("map");
  if (!window.L) {
    el.innerHTML = `<div class="map-empty">Map library failed to load.</div>`;
    return;
  }
  if (state.map) {
    refreshMapMarkers();
    return;
  }

  state.map = L.map(el, {
    center: [38.5, -97.0],
    zoom: 4,
    minZoom: 3,
    maxZoom: 12,
    worldCopyJump: false,
    tap: false,
  });

  // CARTO's keyless basemap endpoints started serving an "API KEY REQUIRED"
  // placeholder tile (seen 2026-10-08), so the map rendered as a watermark.
  // Esri's light-gray canvas is keyless with attribution and reads the same.
  // A base layer plus a separate label layer keeps place names above the
  // muted fill.
  setMapTiles();
  // The map is often created while its Sites pane is hidden (a #explorer/
  // contested deep link, or Companies -> "N contested"). Leaflet then caches
  // a 0x0 size and fits bounds against it; re-measure when the pane shows.
  document.addEventListener("dcb:subtab", (e) => {
    if (e.detail.group !== "sites" || e.detail.key !== "map" || !state.map) return;
    requestAnimationFrame(() => {
      state.map.invalidateSize();
      refreshMapMarkers();
    });
  });

  refreshMapMarkers();
}

// Tiles follow the theme: light or dark gray canvas, swapped in place when
// the theme toggles (they were picked once at creation and went stale).
function setMapTiles() {
  if (!state.map || !window.L) return;
  for (const layer of state.mapTileLayers || []) state.map.removeLayer(layer);
  const esri = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas";
  const dark = document.documentElement.getAttribute("data-theme") === "dark";
  const shade = dark ? "World_Dark_Gray" : "World_Light_Gray";
  const tileOpts = {
    attribution: "Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors",
    maxZoom: 16,
  };
  state.mapTileLayers = [
    L.tileLayer(`${esri}/${shade}_Base/MapServer/tile/{z}/{y}/{x}`, tileOpts),
    L.tileLayer(`${esri}/${shade}_Reference/MapServer/tile/{z}/{y}/{x}`, { ...tileOpts, attribution: "" }),
  ];
  for (const layer of state.mapTileLayers) layer.addTo(state.map);
}

function refreshMapMarkers() {
  if (!state.map || !window.L) return;
  for (const m of state.markers.values()) state.map.removeLayer(m);
  state.markers.clear();

  const items = filteredProjects();
  for (const p of items) {
    // Skip projects without coordinates
    if (p.lat === undefined || p.lon === undefined || p.lat === null || p.lon === null) {
      continue;
    }

    const color = cssVar(`--co-${p.company_slug}`) || cssVar("--accent");

    // Scale marker radius by power capacity (5–20 MW = size 6, 1000+ MW = size 14)
    let radius = 8;
    if (p.electrical_capacity_mw) {
      radius = Math.min(14, Math.max(6, 6 + (p.electrical_capacity_mw / 100)));
    }

    // Opacity reflects status: announced=0.4, construction=0.65, operational=0.9
    const opacityMap = { announced: 0.4, construction: 0.65, operational: 0.9, withdrawn: 0.12 };
    const fillOpacity = opacityMap[p.status] || 0.65;

    // Border weight reflects status: more prominent for operational
    const weight = p.status === 'operational' ? 3 : 2;

    const marker = L.circleMarker([p.lat, p.lon], {
      radius,
      color,
      fillColor: color,
      fillOpacity,
      weight,
      className: `marker-${p.status}`,
    });

    // Rich tooltip with key metrics
    // bindTooltip renders HTML: every data value is escaped.
    let tooltip = `<strong>${escapeHtml(p.name)}</strong><br>`;
    tooltip += `<small>${escapeHtml(p.city)}, ${escapeHtml(p.state)} · ${escapeHtml(p.status)}</small>`;
    if (projectCapacitySummary(p)) tooltip += `<br>${escapeHtml(projectCapacitySummary(p))}`;
    if (p.claimed_jobs) tooltip += `<br>${escapeHtml(String(p.claimed_jobs))} jobs`;
    if (p.claimed_investment_usd) tooltip += `<br>$${(p.claimed_investment_usd / 1e9).toFixed(1)}B`;

    marker.bindTooltip(tooltip, { direction: "top" });
    marker.on("click", () => selectProject(p.id));
    marker.addTo(state.map);
    state.markers.set(p.id, marker);
  }

  // Calculate bounds only for projects with valid coordinates
  const validItems = items.filter((p) => p.lat !== undefined && p.lon !== undefined && p.lat !== null && p.lon !== null);
  if (validItems.length > 0) {
    const bounds = L.latLngBounds(validItems.map((p) => [p.lat, p.lon]));
    state.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 7 });
  }

  // Add map legend
  renderMapLegend();
}

function renderMapLegend() {
  if (!state.map || !window.L) return;

  // Remove existing legend
  const existing = document.querySelector(".map-legend");
  if (existing) existing.remove();

  // Create legend container
  const legend = L.control({ position: "bottomright" });
  legend.onAdd = function () {
    const div = L.DomUtil.create("div", "map-legend");
    div.innerHTML = `
      <div class="legend-content">
        <h3>Map Legend</h3>
        <div class="legend-section">
          <strong>Marker Size</strong>
          <div class="legend-item"><span class="legend-dot" style="width: 8px; height: 8px;"></span> &lt;100 MW</div>
          <div class="legend-item"><span class="legend-dot" style="width: 11px; height: 11px;"></span> 100–500 MW</div>
          <div class="legend-item"><span class="legend-dot" style="width: 14px; height: 14px;"></span> 1000+ MW</div>
        </div>
        <div class="legend-section">
          <strong>Status</strong>
          <div class="legend-item"><span class="legend-item-opacity-40">●</span> Announced</div>
          <div class="legend-item"><span class="legend-item-opacity-65">●</span> Under Construction</div>
          <div class="legend-item"><span class="legend-item-opacity-90">●</span> Operational</div>
          <div class="legend-item"><span class="legend-item-opacity-12">●</span> Withdrawn</div>
        </div>
      </div>
    `;
    L.DomEvent.disableClickPropagation(div);
    return div;
  };
  legend.addTo(state.map);
}

function cssVar(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

// --------------------------------------------------------------------------
// Ratepayer Protection Pledge view (v1.15)
//
// Three blocks, all derived from data already in state:
//   1. Stat tiles — signatories, post-pledge sites, site-specific commitments.
//   2. Signatory roster — who signed; non-signatory ratepayer commitments flagged.
//   3. Per-site scorecard — every signatory site announced since the pledge,
//      with its curated `project.ratepayer` assessment + evidence quote.
//
// The pledge date is read from the data (the assessed sites + a fallback const)
// rather than hard-coded in two places.
// --------------------------------------------------------------------------

const RATEPAYER_PLEDGE_DATE = "2026-03-04";
// Canonical source: the White House proclamation. The five commitments quoted
// in index.html are pulled verbatim from this page.
const RATEPAYER_PLEDGE_URL =
  "https://www.whitehouse.gov/releases/2026/03/ratepayer-protection-pledge/";

function renderRatepayerView() {
  // Pledge date + source link in the hero.
  const dateEl = document.getElementById("rp-pledge-date");
  if (dateEl) dateEl.textContent = formatLongDate(RATEPAYER_PLEDGE_DATE);
  // Both the hero link and the commitments-source link point at the canonical
  // White House proclamation.
  for (const id of ["rp-pledge-link", "rp-commitments-link"]) {
    const el = document.getElementById(id);
    if (el) el.href = RATEPAYER_PLEDGE_URL;
  }

  renderPledgeCommitments();
  renderCoverageStats();
  // The proportional roster bar and the 50-state strip render into the
  // Coverage section here (they moved from the Home band in the v3 minimal
  // landing — Home now carries numbers only, this tab carries the shape).
  renderPledgeCoverageBar();
  renderPledgeStateStrip();
  renderSignatoryRoster();
  renderRatepayerLegend();
  renderRatepayerScorecard();
}

// --------------------------------------------------------------------------
// 1. The pledge — five commitments as the page's spine
// --------------------------------------------------------------------------

// Tally how the assessed sites score on each of the five principles.
// Sites without a per-principle assessment are counted in NOTHING — an
// unassessed site is a gap in our work, not a passing or failing grade, and
// rolling it into "unknown" would make the gap look like a finding.
function principleTallies() {
  const tallies = {};
  for (const key of PLEDGE_PRINCIPLES) {
    tallies[key] = { met: 0, partial: 0, not_met: 0, unknown: 0, assessed: 0 };
  }
  for (const p of (state.projects || []).filter(isLiveProject)) {
    const principles = p.ratepayer && p.ratepayer.principles;
    if (!principles) continue;
    for (const key of PLEDGE_PRINCIPLES) {
      const entry = principles[key];
      if (!entry || !entry.status) continue;
      const bucket = tallies[key];
      if (bucket[entry.status] === undefined) continue;
      bucket[entry.status] += 1;
      bucket.assessed += 1;
    }
  }
  return tallies;
}

const ROMAN = ["I", "II", "III", "IV", "V"];

function renderPledgeCommitments() {
  const ol = document.getElementById("rp-commitments");
  if (!ol) return;
  const tallies = principleTallies();
  setAccCount("rp-commitments-count", PLEDGE_PRINCIPLES.length, "commitment");

  ol.replaceChildren(
    ...PLEDGE_PRINCIPLES.map((key, i) => {
      const t = tallies[key];
      const li = el("li", "rp-commit");
      li.append(el("span", "rp-commit-num", ROMAN[i] || String(i + 1)));

      const body = el("div", "rp-commit-body");
      body.append(
        el("h4", "rp-commit-title", PLEDGE_PRINCIPLE_LABELS[key] || key),
        el("p", "rp-commit-dek", PLEDGE_PRINCIPLE_DESCRIPTIONS[key] || "")
      );

      const meter = el("div", "rp-commit-meter");
      if (t.assessed === 0) {
        meter.append(el("span", "rp-commit-empty", "No sites assessed on this commitment yet"));
      } else {
        for (const status of PLEDGE_PRINCIPLE_STATUSES) {
          if (!t[status]) continue;
          const chip = el("span", `rp-commit-chip is-${status}`);
          chip.append(
            el("span", "rp-commit-chip-num", String(t[status])),
            el(
              "span",
              "rp-commit-chip-lbl",
              PLEDGE_PRINCIPLE_STATUS_LABELS[status] || status
            )
          );
          meter.append(chip);
        }
      }
      body.append(meter);
      li.append(body);
      return li;
    })
  );
}

// --------------------------------------------------------------------------
// 2. Coverage — categories + states
// --------------------------------------------------------------------------

function renderCoverageStats() {
  // Category counts render as the proportional bar + key (see
  // renderPledgeCoverageBar) — this handles the section chrome around it.
  if (!state.signatoriesLoaded) return;

  const counts = signatoryCounts();
  setAccCount(
    "rp-coverage-count",
    (state.signatories || []).length,
    "signatory",
    "signatories",
    rosterAsOfNote()
  );

  const sub = document.getElementById("rp-roster-sub");
  if (sub && state.rosterAsOf) {
    sub.textContent =
      `${counts.organizations} organizations and ${counts.governor} governors ` +
      `as of ${formatAsOf(state.rosterAsOf)}.`;
  }

  // Surface the source page's self-disagreement rather than quietly picking a
  // number. See SignatoriesPayload.drift_note.
  const note = document.getElementById("rp-drift-note");
  if (note) {
    if (state.rosterDriftNote) {
      note.textContent = state.rosterDriftNote;
      note.hidden = false;
    } else {
      note.hidden = true;
    }
  }
}

// Every state we can say something about: a governor signature, a tracked
// site, a tariff, or a moratorium. Governor states with no records still get
// a chip — an honest empty is more useful than an absent one, because "my
// governor signed and nothing is on file" is itself the answer.
// "XX" is the sentinel a few records use for virtual / multi-site partnerships
// with no physical location (city "Virtual", null lat/lon). It is not a place,
// so it must never become a chip.
const NON_GEOGRAPHIC_STATE = "XX";

function coverageStates() {
  const states = new Map();
  const touch = (code) => {
    if (!code) return null;
    const key = String(code).toUpperCase();
    if (key === NON_GEOGRAPHIC_STATE) return null;
    if (!states.has(key)) {
      states.set(key, {
        code: key,
        governor: null,
        projects: 0,
        tariffs: 0,
        moratoriums: 0,
        rate_cases: 0,
        policies: 0,
      });
    }
    return states.get(key);
  };

  for (const [code, rec] of state.governorByState || []) {
    const entry = touch(code);
    if (entry) entry.governor = rec;
  }

  // Prefer the precomputed rollup: it covers all three record types, whereas
  // the live arrays only hold whatever the visitor's tab history happens to
  // have loaded. Falls back to live counts when the rollup is unavailable.
  if (state.coverageLoaded) {
    for (const [code, counts] of Object.entries(state.coverage || {})) {
      const entry = touch(code);
      if (!entry) continue;
      entry.projects = counts.projects || 0;
      entry.tariffs = counts.tariffs || 0;
      entry.moratoriums = counts.moratoriums || 0;
      entry.rate_cases = counts.rate_cases || 0;
      entry.policies = counts.policies || 0;
    }
  } else {
    for (const p of state.projects || []) {
      const entry = touch(p.state);
      if (entry) entry.projects += 1;
    }
    for (const t of statTariffs()) {
      const entry = touch(t.state);
      if (entry) entry.tariffs += 1;
    }
    for (const m of state.moratoriums || []) {
      const entry = touch(moratoriumStateCode(m));
      if (entry) entry.moratoriums += 1;
    }
    for (const p of state.policies || []) {
      const entry = touch(p.state_code);
      if (entry) entry.policies += 1;
    }
  }
  // Rate cases come from their own (deferred) payload; when it has landed,
  // its live counts win over whatever the precomputed rollup carried.
  if (state.rateCasesLoaded) {
    for (const entry of states.values()) entry.rate_cases = 0;
    for (const rc of state.rateCases || []) {
      if (isFederalRateCase(rc)) continue; // "US" is not a state cell
      const entry = touch(rc.state_code);
      if (entry) entry.rate_cases += 1;
    }
  }

  return [...states.values()].sort((a, b) => {
    // Governor states first (that is the pledge-relevant cohort), then by how
    // much we can actually show, then alphabetically.
    if (!!b.governor !== !!a.governor) return b.governor ? 1 : -1;
    const load = (s) => s.projects + s.tariffs + s.moratoriums + s.rate_cases + s.policies;
    const d = load(b) - load(a);
    if (d !== 0) return d;
    return a.code.localeCompare(b.code);
  });
}

// --------------------------------------------------------------------------
// 3. Signatory roster — the full published list
// --------------------------------------------------------------------------

// --------------------------------------------------------------------------
// State panel (deep-linkable at #state/XX)
// --------------------------------------------------------------------------

const STATE_NAMES = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
  MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire",
  NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina",
  ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee",
  TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington",
  WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia",
};

// Moratoriums carry an explicit `state_code` (backfilled in v2) rather than a
// parsed one — `jurisdiction` is a bare place name with no state in it.
function moratoriumStateCode(m) {
  return m && m.state_code ? String(m.state_code).toUpperCase() : null;
}

// Utility signatories operating in a state, resolved through the curated alias
// map on the tariffs filed there. Exact joins only — no name fuzzing.
// Tariffs counted in tiles and coverage: excluded_from_stats records (a state
// excise tax) stay in the directory but not in the numbers.
function statTariffs() {
  return (state.tariffs || []).filter((t) => !t.excluded_from_stats);
}

function stateUtilitySignatories(code) {
  const found = new Map();
  for (const t of state.tariffs || []) {
    if (String(t.state || "").toUpperCase() !== code) continue;
    const sig = state.signatoryByUtilityAlias.get(t.utility);
    if (sig) found.set(sig.id, sig);
  }
  return [...found.values()];
}

// Open the panel for a state. Loads whatever payloads are still missing first,
// because a visitor can reach this from the landing page without ever having
// opened the Tariffs or Moratoriums tabs — and a panel that silently showed
// "no tariffs" because the payload had not loaded would be a lie.
async function openStatePanel(code) {
  const key = String(code || "").toUpperCase();
  if (!STATE_NAMES[key]) return;

  const overlay = document.getElementById("state-modal");
  const body = document.getElementById("sd-body");
  if (!overlay || !body) return;

  state._stateReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  overlay.hidden = false;
  document.body.classList.add("state-modal-open");
  document.getElementById("sd-name").textContent = STATE_NAMES[key];
  body.replaceChildren(el("p", "state-loading", "Loading records…"));
  const closeBtn = document.getElementById("state-detail-close");
  if (closeBtn) closeBtn.focus();
  history.replaceState(null, "", `#state/${key}`);

  const sources = ["projects", "signatories", "moratoriums", "tariffs", "rate_cases", "policies"];
  const results = await Promise.allSettled([
    loadProjectData(),
    loadSignatoryData(),
    loadMoratoriumsData(),
    state.tariffsLoaded ? Promise.resolve() : loadTariffsData(),
    state.rateCasesLoaded ? Promise.resolve() : loadRateCasesData(),
    loadPoliciesData(),
  ]);
  const failedSources = new Set();
  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      failedSources.add(sources[index]);
      console.error("State panel data load failed:", result.reason);
    }
  }

  // Bail if the user closed the panel (or opened another state) while loading.
  if (overlay.hidden || !window.location.hash.endsWith(`/${key}`)) return;
  renderStatePanel(key, failedSources);
}

function renderStatePanel(code, failedSources = new Set()) {
  const body = document.getElementById("sd-body");
  if (!body) return;

  const gov = state.governorByState.get(code);
  const govLine = document.getElementById("sd-governor");
  if (govLine) {
    govLine.replaceChildren();
    if (gov) {
      govLine.append(
        el("span", "sd-gov-name", `${gov.name} signed the governors' addendum`)
      );
      const a = document.createElement("a");
      a.href = String(gov.source_url);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.className = "sd-gov-link";
      a.textContent = "Source ↗";
      govLine.append(a);
    } else {
      govLine.append(
        el(
          "span",
          "sd-gov-none",
          "Governor has not signed the addendum."
        )
      );
    }
  }

  const projects = (state.projects || []).filter(
    (p) => String(p.state || "").toUpperCase() === code
  );
  const tariffs = (state.tariffs || []).filter(
    (t) => String(t.state || "").toUpperCase() === code
  );
  const moratoriums = (state.moratoriums || []).filter(
    (m) => moratoriumStateCode(m) === code
  );
  const rateCases = (state.rateCases || []).filter(
    (rc) => String(rc.state_code || "").toUpperCase() === code
  );
  const utilities = stateUtilitySignatories(code);
  const policies = (state.policies || []).filter(
    (pol) => String(pol.state_code || "").toUpperCase() === code
  );

  const sections = [
    {
      title: "Data-center sites",
      source: "projects",
      empty: "No tracked sites in this state yet.",
      items: projects.map((p) => ({
        label: p.name,
        meta: [
          (state.companiesBySlug.get(p.company_slug) || {}).name || p.company_slug,
          STATUS_LABELS[p.status] || p.status,
          p.ratepayer ? RATEPAYER_LABELS[p.ratepayer.status] : null,
        ]
          .filter(Boolean)
          .join(" · "),
        onClick: () => {
          closeStatePanel();
          activateView("explorer");
          selectProject(p.id);
        },
      })),
    },
    {
      title: "Utility tariffs",
      source: "tariffs",
      empty: "No large-load tariff on file for this state yet.",
      items: tariffs.map((t) => ({
        label: t.tariff_name,
        meta: [t.utility, TARIFF_STATUS_LABELS[t.status] || t.status]
          .filter(Boolean)
          .join(" · "),
        onClick: () => {
          closeStatePanel();
          activateView("tariffs");
          requestAnimationFrame(() => showTariffDetail(t));
        },
      })),
    },
    {
      title: "Rate cases & proceedings",
      source: "rate_cases",
      empty: "No tracked rate case for this state yet.",
      items: rateCases.map((rc) => ({
        label: rc.title,
        meta: [
          rc.utility,
          rc.docket_number ? `Docket ${rc.docket_number}` : null,
          RATE_CASE_STATUS_LABELS[rc.status] || rc.status,
          rc.next_milestone ? `Next: ${rc.next_milestone}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        onClick: () => {
          closeStatePanel();
          // Sets the Rate cases sub-tab before scrolling (it may be hidden).
          goToPledgeTarget("ratecases");
        },
      })),
    },
    {
      title: "Moratoriums",
      source: "moratoriums",
      empty: "No moratorium records for this state yet.",
      items: moratoriums.map((m) => ({
        label: m.jurisdiction,
        meta: [
          m.jurisdiction_type,
          MOR_STATUS_LABELS[effectiveStatus(m)] || effectiveStatus(m),
          m.duration_description,
        ]
          .filter(Boolean)
          .join(" · "),
        onClick: () => {
          closeStatePanel();
          activateView("moratoriums");
          setActiveSubtab("mor", "directory");
          requestAnimationFrame(() => showMoratoriumDetail(m));
        },
      })),
    },
    {
      title: "Policies & agreements",
      source: "policies",
      empty: "No state policy, local ordinance or benefit agreement on file for this state yet.",
      items: policies.map((pol) => ({
        label: pol.title,
        meta: [
          POLICY_INSTRUMENT_LABELS[pol.instrument] || pol.instrument,
          pol.jurisdiction,
          POLICY_STATUS_LABELS[pol.status] || pol.status,
        ]
          .filter(Boolean)
          .join(" · "),
        onClick: () => {
          closeStatePanel();
          activateView("policies");
          openWhenStillOn("policies", new Promise(requestAnimationFrame), () => showPolicyDetail(pol));
        },
      })),
    },
    {
      title: "Utility signatories",
      source: "signatories",
      empty:
        "No utility in this state's records matches the roster.",
      items: utilities.map((u) => ({
        label: u.name,
        meta: SIGNATORY_TRACK_LABELS[u.signed_track] || u.signed_track,
        onClick: null,
      })),
    },
  ];

  body.replaceChildren(
    ...sections.map((sec) => {
      const wrap = el("section", "sd-section");
      const h = el("h4", "sd-section-title", sec.title);
      const failed = failedSources.has(sec.source);
      const n = el("span", "sd-section-count", failed ? "—" : String(sec.items.length));
      h.append(n);
      wrap.append(h);

      if (!sec.items.length) {
        wrap.append(el("p", "sd-empty", failed ? "Records unavailable. Reopen this state to retry." : sec.empty));
        return wrap;
      }

      const ul = el("ul", "sd-list");
      for (const item of sec.items) {
        const li = el("li", "sd-item");
        if (item.onClick) {
          const btn = el("button", "sd-item-btn");
          btn.type = "button";
          btn.append(el("span", "sd-item-label", item.label));
          if (item.meta) btn.append(el("span", "sd-item-meta", item.meta));
          btn.addEventListener("click", item.onClick);
          li.append(btn);
        } else {
          li.append(el("span", "sd-item-label", item.label));
          if (item.meta) li.append(el("span", "sd-item-meta", item.meta));
        }
        ul.append(li);
      }
      wrap.append(ul);
      return wrap;
    })
  );
}

function closeStatePanel() {
  const overlay = document.getElementById("state-modal");
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  document.body.classList.remove("state-modal-open");
  if (window.location.hash.startsWith("#state/") && !state._routing) {
    history.replaceState(null, "", "#ratepayer");
  }
  const ret = state._stateReturnFocus;
  state._stateReturnFocus = null;
  returnFocus(ret);
}

function wireStatePanel() {
  const overlay = document.getElementById("state-modal");
  const closeBtn = document.getElementById("state-detail-close");
  if (closeBtn && !closeBtn.dataset.wired) {
    closeBtn.dataset.wired = "1";
    closeBtn.addEventListener("click", closeStatePanel);
  }
  if (overlay && !overlay.dataset.wired) {
    overlay.dataset.wired = "1";
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.closest("[data-state-close]")) {
        closeStatePanel();
      }
    });
    // Without this, Tab walks straight out of an aria-modal dialog into the
    // page behind it — the other two modals already guard against that.
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !overlay.hidden) trapModalFocus(e, overlay);
    });
  }
  if (!document.body.dataset.stateEscWired) {
    document.body.dataset.stateEscWired = "1";
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeStatePanel();
    });
  }
}

const _rosterFilter = { q: "", category: "" };

function renderSignatoryRoster() {
  const ul = document.getElementById("rp-roster");
  if (!ul) return;

  renderRosterFilters();
  for (const chip of document.querySelectorAll("#rp-roster-filters .rp-roster-chip")) {
    chip.setAttribute("aria-pressed", String(chip.dataset.category === _rosterFilter.category));
  }

  const q = _rosterFilter.q.trim().toLowerCase();
  const rows = (state.signatories || []).filter((s) => {
    if (_rosterFilter.category && s.category !== _rosterFilter.category) return false;
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.website_domain || "").toLowerCase().includes(q)
    );
  });

  const count = document.getElementById("rp-roster-count");
  if (count) {
    count.textContent = `Showing ${rows.length} of ${(state.signatories || []).length}`;
  }
  // Summary chip counts the WHOLE roster, not the filtered subset — it has to
  // read correctly while the panel is collapsed and no filter is visible.
  setAccCount(
    "rp-roster-total",
    (state.signatories || []).length,
    "signatory",
    "signatories",
    rosterAsOfNote()
  );

  ul.replaceChildren(
    ...rows.map((s) => {
      const li = el("li", `rp-sig-row cat-${s.category}`);
      li.append(el("span", "rp-sig-name", s.name));
      li.append(
        el("span", `rp-sig-cat cat-${s.category}`, SIGNATORY_CATEGORY_LABELS[s.category] || s.category)
      );
      li.append(
        el("span", "rp-sig-track", SIGNATORY_TRACK_LABELS[s.signed_track] || s.signed_track)
      );
      if (s.website_domain) {
        const a = document.createElement("a");
        a.className = "rp-sig-domain";
        a.href = `https://${s.website_domain}`;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = s.website_domain;
        li.append(a);
      }
      if (s.matched_company_slug) {
        const tag = el("span", "rp-sig-tracked", "Tracked here");
        li.append(tag);
      }

      // The row IS the lens (spec 7.4): no per-signatory pages for 300 orgs,
      // but a row we can say something concrete about expands to say it.
      const lens = signatoryLensSummary(s);
      if (lens) {
        li.classList.add("has-lens");
        const btn = el("button", "rp-sig-expand");
        btn.type = "button";
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = lens;
        const panel = el("div", "rp-sig-lens");
        panel.hidden = true;
        btn.addEventListener("click", async () => {
          const open = btn.getAttribute("aria-expanded") === "true";
          btn.setAttribute("aria-expanded", String(!open));
          panel.hidden = open;
          if (!open && panel.dataset.filled !== "1") {
            panel.dataset.filled = "1";
            await renderSignatoryLens(s, panel);
          }
        });
        li.append(btn, panel);
      }
      return li;
    })
  );
}

// What we can show for a roster row, or null when the honest answer is
// "nothing beyond what the roster itself publishes".
//
// Counts come from data already loaded on this view (projects) plus tariffs,
// which may not be loaded yet — so the label reports only what it can count
// without a fetch, and the panel fills in the rest on expand.
function signatoryLensSummary(s) {
  const parts = [];
  if (s.matched_company_slug) {
    const n = (state.projects || []).filter(
      (p) => p.company_slug === s.matched_company_slug
    ).length;
    if (n) parts.push(`${n} tracked site${n === 1 ? "" : "s"}`);
  }
  const served = (state.projects || []).filter(
    (p) => p.serving_utility_signatory_id === s.id
  ).length;
  if (served) parts.push(`serves ${served} tracked site${served === 1 ? "" : "s"}`);
  // An alias can resolve to a tariff, a rate case, or both (Ameren and
  // NiSource's aliases currently only match rate_cases.json) — say
  // "proceedings" rather than committing to "tariffs" without checking which.
  if ((s.utility_aliases || []).length) parts.push("proceedings on file");
  if (!parts.length) return null;
  return `${parts.join(" · ")} ▾`;
}

async function renderSignatoryLens(s, panel) {
  panel.replaceChildren(el("p", "rp-sig-lens-loading", "Loading…"));
  // Tariffs and rate cases each live behind their own tab; a reader can reach
  // this row without having opened either. loadTariffsData() already loads
  // rate cases alongside it, but call both explicitly so this doesn't depend
  // on that internal detail.
  if (!state.tariffsLoaded) {
    await loadTariffsData().catch((err) =>
      console.error("Tariff load for signatory lens failed:", err)
    );
  }
  if (!state.rateCasesLoaded) {
    await loadRateCasesData().catch((err) =>
      console.error("Rate case load for signatory lens failed:", err)
    );
  }

  const sections = [];

  if (s.matched_company_slug) {
    const own = (state.projects || []).filter(
      (p) => p.company_slug === s.matched_company_slug
    );
    if (own.length) {
      sections.push({ title: "Sites it operates", items: own });
    }
  }

  const served = (state.projects || []).filter(
    (p) => p.serving_utility_signatory_id === s.id
  );
  if (served.length) sections.push({ title: "Sites it serves", items: served });

  const aliases = new Set(s.utility_aliases || []);
  const tariffs = (state.tariffs || []).filter((t) => aliases.has(t.utility));
  // Some signatories' aliases (Ameren, NiSource) currently only resolve to a
  // rate case, not a tariff — without this, those proceedings were invisible
  // here and the roster read as "Nothing tracked" for a signatory that does
  // have a tracked docket.
  const rateCases = (state.rateCases || []).filter((rc) => aliases.has(rc.utility));

  const frag = document.createDocumentFragment();

  for (const sec of sections) {
    frag.append(el("h5", "rp-sig-lens-h", sec.title));
    const ul = el("ul", "rp-sig-lens-list");
    for (const p of sec.items) {
      const li = el("li");
      const btn = el("button", "rp-sig-lens-link");
      btn.type = "button";
      btn.textContent = `${p.name} — ${p.city}, ${p.state}`;
      btn.addEventListener("click", () => {
        activateView("explorer");
        selectProject(p.id);
      });
      li.append(btn);
      ul.append(li);
    }
    frag.append(ul);
  }

  if (tariffs.length) {
    frag.append(el("h5", "rp-sig-lens-h", "Large-load tariffs"));
    const ul = el("ul", "rp-sig-lens-list");
    for (const t of tariffs) {
      const li = el("li");
      const btn = el("button", "rp-sig-lens-link");
      btn.type = "button";
      btn.textContent = `${t.tariff_name} (${t.state}) — ${
        TARIFF_STATUS_LABELS[t.status] || t.status
      }`;
      btn.addEventListener("click", () => {
        activateView("tariffs");
        requestAnimationFrame(() => showTariffDetail(t));
      });
      li.append(btn);
      ul.append(li);
    }
    frag.append(ul);
  }

  if (rateCases.length) {
    frag.append(el("h5", "rp-sig-lens-h", "Rate cases & proceedings"));
    const ul = el("ul", "rp-sig-lens-list");
    for (const rc of rateCases) {
      const li = el("li");
      const btn = el("button", "rp-sig-lens-link");
      btn.type = "button";
      btn.textContent = `${rc.title} — ${
        RATE_CASE_STATUS_LABELS[rc.status] || rc.status
      }`;
      btn.addEventListener("click", () => goToPledgeTarget("ratecases"));
      li.append(btn);
      ul.append(li);
    }
    frag.append(ul);
  }

  if (tariffs.length || rateCases.length) {
    if (s.notes) frag.append(el("p", "rp-sig-lens-note", s.notes));
  }

  if (!frag.childNodes.length) {
    frag.append(
      el(
        "p",
        "rp-sig-lens-note",
        "Nothing tracked for this signatory beyond the roster entry itself."
      )
    );
  }
  panel.replaceChildren(frag);
}

function renderRosterFilters() {
  const wrap = document.getElementById("rp-roster-filters");
  if (!wrap || wrap.dataset.built === "1") return;
  wrap.dataset.built = "1";

  const counts = signatoryCounts();
  const options = [
    { key: "", label: "All", n: counts.total },
    ...SIGNATORY_CATEGORIES.map((c) => ({
      key: c,
      label: SIGNATORY_CATEGORY_SHORT[c] || c,
      n: counts[c] || 0,
    })),
  ];

  wrap.replaceChildren(
    ...options.map((o) => {
      const btn = el("button", "rp-roster-chip");
      btn.type = "button";
      btn.dataset.category = o.key;
      btn.setAttribute("aria-pressed", String(_rosterFilter.category === o.key));
      btn.append(el("span", null, o.label), el("span", "rp-roster-chip-n", String(o.n)));
      btn.addEventListener("click", () => {
        _rosterFilter.category = o.key;
        renderSignatoryRoster();
      });
      return btn;
    })
  );

  const input = document.getElementById("rp-roster-q");
  if (input && input.dataset.wired !== "1") {
    input.dataset.wired = "1";
    input.addEventListener("input", () => {
      _rosterFilter.q = input.value;
      renderSignatoryRoster();
    });
  }
}

// Signatory companies, in roster order (signatories first, by claim presence).
function ratepayerSignatories() {
  return state.companies.filter((c) => c.ratepayer_pledge_signatory);
}

// Projects that carry a curated ratepayer assessment (the post-pledge cohort).
function ratepayerAssessedProjects() {
  return state.projects
    .filter((p) => p.ratepayer) // a withdrawn site stays, labelled by its status
    .sort((a, b) => {
      // affirmed first, then by company, then name — stable, scannable order.
      const rank = (s) => RATEPAYER_STATUSES.indexOf(s);
      const d = rank(a.ratepayer.status) - rank(b.ratepayer.status);
      if (d !== 0) return d;
      if (a.company_slug !== b.company_slug)
        return a.company_slug.localeCompare(b.company_slug);
      return a.name.localeCompare(b.name);
    });
}

// The pledge's original year; operator-specific dates below govern site timing.
const RATEPAYER_PLEDGE_YEAR = Number(RATEPAYER_PLEDGE_DATE.slice(0, 4));

// The date THIS project's operator joined the pledge — not the pledge's own
// date. Since the July 2026 expansion the two differ: CoreWeave, Crusoe and
// Prologis signed on 2026-07-23, so a CoreWeave site announced in May 2026 is
// pre-*their*-pledge even though it postdates the White House event.
//
// Falls back to the White House date while the roster payload is still in
// flight, which keeps the original seven bucketed correctly on a cold
// deep-link instead of briefly showing every site as non-signatory.
function projectPledgeDate(p) {
  const fromRoster = signatorySignedDate(p.company_slug);
  if (state.signatoriesLoaded || fromRoster) return fromRoster;
  const co = state.companiesBySlug.get(p.company_slug);
  return co && co.ratepayer_pledge_signatory ? RATEPAYER_PLEDGE_DATE : null;
}

// True when the project predates its operator's signature. Year-only
// announcements are pre-pledge only when the year is earlier than the signing
// year — a bare "2026" can't be placed either side of a specific day, so it
// stays in the pledge-era (awaiting assessment) bucket rather than being
// mislabeled.
function isPrePledgeProject(p) {
  const signed = projectPledgeDate(p);
  if (!signed) return false;
  if (p.announced_date) return p.announced_date < signed;
  return p.announced_year < Number(signed.slice(0, 4));
}

function rosterSort(a, b) {
  if (a.company_slug !== b.company_slug)
    return a.company_slug.localeCompare(b.company_slug);
  return a.name.localeCompare(b.name);
}

// Signatory sites announced before the pledge with no post-pledge commitment
// captured. Shown in a separate section beneath the assessed cohort.
function ratepayerPrePledgeProjects() {
  const signatorySlugs = new Set(ratepayerSignatories().map((c) => c.slug));
  return state.projects
    .filter(
      (p) =>
        signatorySlugs.has(p.company_slug) &&
        !p.ratepayer &&
        isLiveProject(p) &&
        isPrePledgeProject(p)
    )
    .sort(rosterSort);
}

// Unassessed signatory sites that are not demonstrably pre-pledge. Unknown
// signing dates stay visible with an explicit timing note, not a dated claim.
function ratepayerUnassessedProjects() {
  const signatorySlugs = new Set(ratepayerSignatories().map((c) => c.slug));
  return state.projects
    .filter(
      (p) =>
        signatorySlugs.has(p.company_slug) &&
        !p.ratepayer &&
        isLiveProject(p) &&
        !isPrePledgeProject(p)
    )
    .sort(rosterSort);
}

// Sites from companies that never signed the pledge at all (CoreWeave, Crusoe,
// Anthropic, Wonder Valley, Prologis, ...). Not part of the assessed cohort —
// there's no pledge to have complied with — shown only when the reader
// explicitly opts in via the "Show non-signatory companies" toggle, so the
// default view stays scoped to what the pledge actually covers.
function ratepayerNonSignatoryProjects() {
  const signatorySlugs = new Set(ratepayerSignatories().map((c) => c.slug));
  return state.projects
    .filter((p) => !signatorySlugs.has(p.company_slug) && isLiveProject(p))
    .sort(rosterSort);
}

// Format an announced date for display. Uses announced_date (ISO) when
// present, falling back to announced_year as a plain string.
function formatAnnouncedDate(p) {
  if (p.announced_date) return formatLongDate(p.announced_date);
  return String(p.announced_year);
}

// Claim language that reads as a ratepayer / pay-our-own-way commitment.
// Used as the company-wide fallback on a scorecard card when a site has no
// site-specific claim of its own, so a card can still show what the operator
// has committed to in general rather than rendering empty.
const RATEPAYER_CLAIM_KEYWORDS = [
  "ratepayer",
  "pay our own way",
  "pay our way",
  "100% of the power",
  "100% of the cost of power",
  "100% of the energy",
  "100% of the grid",
  "fund 100%",
  "pay the full cost",
  "pay the full costs",
  "full costs of",
  "cover the infrastructure",
  "without raising power costs",
  "don't increase",
  "do not increase",
  "electricity prices",
];

function renderRatepayerLegend() {
  const wrap = document.getElementById("rp-legend");
  if (!wrap) return;
  wrap.innerHTML = "";
  // Only show statuses that actually appear in the cohort, so the legend
  // doesn't promise a "contested" chip with no backing card (honest-absence
  // principle, same as the delivered legend).
  const present = new Set(
    ratepayerAssessedProjects().map((p) => p.ratepayer.status)
  );
  for (const status of RATEPAYER_STATUSES) {
    if (!present.has(status)) continue;
    const chip = document.createElement("span");
    chip.className = "rp-legend-chip";
    chip.style.setProperty("--rp-color", `var(--ratepayer-${status})`);
    chip.title = RATEPAYER_DESCRIPTIONS[status];
    chip.textContent = RATEPAYER_LABELS[status];
    wrap.appendChild(chip);
  }
}

// --------------------------------------------------------------------------
// CSV export
// --------------------------------------------------------------------------

function escapeCSV(val) {
  if (val == null) return "";
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function buildRatepayerCSV() {
  const PRINCIPLE_KEYS = [
    "new_generation",
    "delivery_infra",
    "separate_rate",
    "local_jobs",
    "grid_resilience",
  ];

  const headers = [
    "Company",
    "Signing Track",
    "Company Signed Date",
    "Project Name",
    "City",
    "State",
    "Project Status",
    "Announced Date",
    "First Pledge Reference",
    "Claimed Investment (USD)",
    "Unclassified capacity (MW)",
    "Electrical capacity (MW)", "IT capacity (MW)", "Generation capacity (MW)",
    "Acreage",
    "Claimed Jobs",
    "Water / Cooling Type",
    "Pledge Assessment",
    "Assessment Summary",
    "Evidence Source Title",
    "Evidence Source URL",
    "Assessment Date",
    "Building, bringing, or buying new power supply",
    "Paying for new power delivery infrastructure upgrades",
    "Paying whether they use the power or not",
    "Investing in local job creation and workforce development",
    "Contributing to electric and community resilience",
    "Field evidence (JSON)",
  ];

  const rows = [headers.map(escapeCSV).join(",")];

  // Assessed projects (post-pledge or pre-pledge with confirmed adherence).
  for (const p of ratepayerAssessedProjects()) {
    const co = state.companiesBySlug.get(p.company_slug);
    const rp = p.ratepayer;

    // Evidence source (affirmed only)
    let evidenceTitle = "";
    let evidenceUrl = "";
    if (rp.evidence_claim_id) {
      const claim = state.claims.find((c) => claimHasId(c, rp.evidence_claim_id));
      if (claim) {
        evidenceTitle = claim.source_title;
        evidenceUrl = String(claim.source_url);
      }
    }

    // Water/cooling from at_a_glance
    const waterNote = p.at_a_glance?.water || "";

    // Announced date: prefer announced_date, fall back to announced_year
    const announcedDate = p.announced_date || String(p.announced_year);

    // Per-principle: met → note text; anything else → N/A
    const principleVals = PRINCIPLE_KEYS.map((key) => {
      const assessment = rp.principles?.[key];
      if (assessment?.status === "met") return assessment.note;
      return "N/A";
    });

    // Which pledge round the operator signed in. Since the July expansion the
    // cohort spans three tracks, and a scorecard row is not interpretable
    // without knowing which pledge the site is being measured against.
    const sig = state.signatoryByCompany && state.signatoryByCompany.get(p.company_slug);

    const row = [
      co ? co.name : p.company_slug,
      sig ? SIGNATORY_TRACK_LABELS[sig.signed_track] || sig.signed_track : "Not a signatory",
      sig && sig.signed_date ? sig.signed_date : "",
      p.name,
      p.city,
      p.state,
      p.status,
      announcedDate,
      rp.assessed_at || "",
      p.claimed_investment_usd,
      p.power_mw, p.electrical_capacity_mw, p.it_capacity_mw, p.generation_capacity_mw,
      p.acreage,
      p.claimed_jobs,
      waterNote,
      rp.status,
      rp.summary,
      evidenceTitle,
      evidenceUrl,
      rp.assessed_at,
      ...principleVals,
      JSON.stringify(projectEvidenceRecords([p]).map((r) => ({id:r.id,field_evidence:r.field_evidence || null}))),
    ];
    rows.push(row.map(escapeCSV).join(","));
  }

  // Unassessed signatory sites: pledge-era (assessment pending) and
  // pre-pledge (out of cohort), each labeled honestly.
  const unassessedBuckets = [
    [
      ratepayerUnassessedProjects(),
      "not-yet-assessed",
      "Announced during the pledge era; per-site assessment pending.",
    ],
    [
      ratepayerPrePledgeProjects(),
      "pre-pledge",
      "Announced before the pledge; no site-specific commitment captured.",
    ],
  ];
  for (const [bucket, assessment, summary] of unassessedBuckets) {
    for (const p of bucket) {
      const co = state.companiesBySlug.get(p.company_slug);
      const announcedDate = p.announced_date || String(p.announced_year);
      // Must stay column-for-column identical to the assessed row above —
      // adding a header without touching this block shifts every later value.
      const sig = state.signatoryByCompany && state.signatoryByCompany.get(p.company_slug);
      const row = [
        co ? co.name : p.company_slug,
        sig ? SIGNATORY_TRACK_LABELS[sig.signed_track] || sig.signed_track : "Not a signatory",
        sig && sig.signed_date ? sig.signed_date : "",
        p.name,
        p.city,
        p.state,
        p.status,
        announcedDate,
        "", // First Pledge Reference — not captured
        p.claimed_investment_usd,
        p.power_mw, p.electrical_capacity_mw, p.it_capacity_mw, p.generation_capacity_mw,
        p.acreage,
        p.claimed_jobs,
        p.at_a_glance?.water || "",
        assessment, // Pledge Assessment
        projectPledgeDate(p) ? summary : "Signing date unpublished; pledge timing is not established.",
        "", "", "", // Evidence Title, URL, Assessment Date
        ...PRINCIPLE_KEYS.map(() => "N/A"),
        JSON.stringify(projectEvidenceRecords([p]).map((r) => ({id:r.id,field_evidence:r.field_evidence || null}))),
      ];
      rows.push(row.map(escapeCSV).join(","));
    }
  }

  return rows.join("\r\n");
}

function downloadRatepayerCSV() {
  const csv = buildRatepayerCSV();
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ratepayer-pledge-scorecard.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Scorecard filter state. Deliberately module-level and NOT persisted: a
// returning reader should see the whole cohort, not whatever slice they left
// behind — same reasoning as _lastDetailTab not going to localStorage.
const _rpFilter = { q: "", status: "", concernsOnly: false };

// Sites matching the current filter, concern-first.
//
// Ordering is the point of the sort: a site where someone has documented costs
// reaching ratepayers is the most consequential thing on the page, and it was
// previously buried alphabetically among 39 cards.
function filteredAssessedProjects() {
  const q = _rpFilter.q.trim().toLowerCase();
  const rows = ratepayerAssessedProjects().filter((p) => {
    if (_rpFilter.status && p.ratepayer.status !== _rpFilter.status) return false;
    if (_rpFilter.concernsOnly && !rpConflictingReports(p).length) return false;
    if (!q) return true;
    const co = state.companiesBySlug.get(p.company_slug);
    // Match the spelled-out state too — records store "GA", but people type
    // "Georgia", and a search that silently returns nothing reads as "no sites
    // here" rather than "wrong query".
    const stateName = STATE_NAMES[String(p.state || "").toUpperCase()] || "";
    return (
      p.name.toLowerCase().includes(q) ||
      (co ? co.name : p.company_slug).toLowerCase().includes(q) ||
      String(p.state || "").toLowerCase().includes(q) ||
      stateName.toLowerCase().includes(q) ||
      String(p.city || "").toLowerCase().includes(q)
    );
  });

  return rows.sort((a, b) => {
    const concern = (p) => (rpConflictingReports(p).length ? 0 : 1);
    const d = concern(a) - concern(b);
    if (d !== 0) return d;
    return 0; // ratepayerAssessedProjects already sorts within the group
  });
}

function renderRatepayerFilterBar() {
  const wrap = document.getElementById("rp-status-filter");
  if (!wrap) return;

  if (wrap.dataset.built !== "1") {
    wrap.dataset.built = "1";
    const all = ratepayerAssessedProjects();
    const options = [
      { key: "", label: "All", n: all.length },
      ...RATEPAYER_STATUSES.map((s) => ({
        key: s,
        label: RATEPAYER_LABELS[s] || s,
        n: all.filter((p) => p.ratepayer.status === s).length,
      })).filter((o) => o.n > 0), // honest-absence: no zero chips
    ];
    wrap.replaceChildren(
      ...options.map((o) => {
        const btn = el("button", `rp-filter-chip is-${o.key || "all"}`);
        btn.type = "button";
        btn.dataset.status = o.key;
        btn.setAttribute("aria-pressed", String(_rpFilter.status === o.key));
        btn.append(el("span", null, o.label), el("span", "rp-filter-chip-n", String(o.n)));
        btn.addEventListener("click", () => {
          _rpFilter.status = o.key;
          for (const other of wrap.querySelectorAll(".rp-filter-chip")) {
            other.setAttribute("aria-pressed", String(other.dataset.status === o.key));
          }
          renderRatepayerScorecard();
        });
        return btn;
      })
    );
  }

  const input = document.getElementById("rp-q");
  if (input && input.dataset.wired !== "1") {
    input.dataset.wired = "1";
    input.addEventListener("input", () => {
      _rpFilter.q = input.value;
      renderRatepayerScorecard();
    });
  }
  const only = document.getElementById("rp-only-concerns");
  if (only && only.dataset.wired !== "1") {
    only.dataset.wired = "1";
    only.addEventListener("change", () => {
      _rpFilter.concernsOnly = only.checked;
      renderRatepayerScorecard();
    });
  }
}

const SCORECARD_PHONE_PAGE = 10;

function renderRatepayerScorecard() {
  renderRatepayerFilterBar();
  setSubtabCount("rp-scorecard-count", ratepayerAssessedProjects().length);

  const ul = document.getElementById("rp-scorecard");
  if (ul) {
    ul.innerHTML = "";
    const total = ratepayerAssessedProjects().length;
    const assessed = filteredAssessedProjects();
    const count = document.getElementById("rp-filter-count");
    if (count) {
      count.textContent =
        assessed.length === total
          ? `${total} assessed site${total === 1 ? "" : "s"}`
          : `Showing ${assessed.length} of ${total} assessed sites`;
    }
    if (total === 0) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "No assessed data centers yet.";
      ul.appendChild(li);
    } else if (assessed.length === 0) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "No assessed sites match these filters.";
      ul.appendChild(li);
    } else {
      const key = JSON.stringify(_rpFilter);
      const shown = phonePageSize("scorecard", assessed.length, SCORECARD_PHONE_PAGE, key);
      for (const p of assessed.slice(0, shown)) {
        ul.appendChild(renderRatepayerCard(p));
      }
      if (shown < assessed.length) {
        ul.appendChild(
          showMoreControl("li", assessed.length - shown, SCORECARD_PHONE_PAGE, () => {
            phonePageMore("scorecard", SCORECARD_PHONE_PAGE);
            renderRatepayerScorecard();
            focusNth(document.getElementById("rp-scorecard"), shown);
          })
        );
      }
    }
  }

  // Wire export buttons (includes both assessed + pre-pledge rows).
  const exportBtn = document.getElementById("rp-export-csv");
  if (exportBtn) exportBtn.onclick = downloadRatepayerCSV;
  wireBtn("rp-export-pdf", exportRatepayerToPDF);

  // Unassessed signatory sites; unknown signing dates are labeled separately.
  const unassessedUl = document.getElementById("rp-unassessed");
  if (unassessedUl) {
    unassessedUl.innerHTML = "";
    const unassessed = ratepayerUnassessedProjects();
    setSubtabCount("rp-unassessed-count", unassessed.length);
    if (unassessed.length === 0) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "No other signatory sites recorded.";
      unassessedUl.appendChild(li);
    } else {
      for (const p of unassessed) {
        unassessedUl.appendChild(
          renderPrePledgeCard(p, projectPledgeDate(p)
            ? "Pledge era — assessment pending"
            : "Signing date unpublished — pledge timing unknown")
        );
      }
    }
  }

  // Pre-pledge section.
  const prePledgeUl = document.getElementById("rp-pre-pledge");
  if (prePledgeUl) {
    prePledgeUl.innerHTML = "";
    const prePledge = ratepayerPrePledgeProjects();
    setSubtabCount("rp-pre-pledge-count", prePledge.length);
    if (prePledge.length === 0) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "No pre-pledge sites found.";
      prePledgeUl.appendChild(li);
    } else {
      for (const p of prePledge) {
        prePledgeUl.appendChild(renderPrePledgeCard(p, prePledgeNote(p)));
      }
    }
  }

  // Non-signatory section: rendered once regardless of toggle state (cheap —
  // same card renderer as the other sections), visibility is toggle-only.
  const nonSigUl = document.getElementById("rp-non-signatory");
  if (nonSigUl) {
    nonSigUl.replaceChildren();
    const nonSig = ratepayerNonSignatoryProjects();
    setSubtabCount("rp-non-signatory-count", nonSig.length);
    if (nonSig.length === 0) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "No non-signatory sites tracked.";
      nonSigUl.appendChild(li);
    } else {
      for (const p of nonSig) {
        nonSigUl.appendChild(renderPrePledgeCard(p, "Not a pledge signatory"));
      }
    }
  }
  // Every cohort's total, so the collapsed accordion says how many sites are
  // tracked in all — the sub-tab pills break that down once it's open.
  setAccCount(
    "rp-sites-count",
    ratepayerAssessedProjects().length +
      ratepayerUnassessedProjects().length +
      ratepayerPrePledgeProjects().length +
      ratepayerNonSignatoryProjects().length,
    "site"
  );
  wireSubtabs();
  setActiveSubtab("rp-sites", _activeSubtab["rp-sites"] || "assessed");
}

// True when the project's company is a pledge signatory at all (regardless of
// whether this specific site has been assessed) — used to keep non-signatory
// cards (the "Show non-signatory companies" toggle) from citing or labeling
// content as pledge-related when the company never signed it.
function isRatepayerSignatoryCompany(companySlug) {
  const signatorySlugs = new Set(ratepayerSignatories().map((c) => c.slug));
  return signatorySlugs.has(companySlug);
}

// Build an always-visible "Sources" footer for a ratepayer site. Guarantees
// EVERY card — including pledge_only and unassessed sites with no evidence
// claim — links to a traceable source, fixing the "no links for evidence"
// gap. Order: site-specific evidence claim (affirmed/contested) → company
// project page → record source → the pledge proclamation (signatory
// companies only — a non-signatory's card must not cite the pledge as one of
// its sources). Deduped by URL and robust to claims not being loaded yet (the
// project's own source_url is always present and required by the schema).
function rpCardSourcesHtml(p) {
  const rp = p.ratepayer;
  const links = [];
  const seen = new Set();
  const add = (url, label) => {
    if (!url) return;
    const u = String(url);
    if (seen.has(u)) return;
    seen.add(u);
    links.push([u, label]);
  };
  if (rp && rp.evidence_claim_id) {
    const claim = state.claims.find((c) => claimHasId(c, rp.evidence_claim_id));
    if (claim) add(claim.source_url, claim.source_title || "Site commitment source");
  }
  add(p.project_page_url, "Company project page");
  add(p.source_url, p.source_title || "Record source");
  if (isRatepayerSignatoryCompany(p.company_slug)) {
    add(RATEPAYER_PLEDGE_URL, "The pledge");
  }
  const anchors = links
    .map(
      ([u, label]) =>
        `<a href="${escapeAttr(u)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ↗</a>`
    )
    .join('<span class="rp-src-sep"> · </span>');
  const claim = rp?.evidence_claim_id ? state.claims.find(c => claimHasId(c, rp.evidence_claim_id)) : null;
  const note = claim?.review_note ? `<p class="source-review-note">${escapeHtml(claim.review_note)}</p>` : "";
  return `<div class="rp-card-sources"><span class="rp-sources-label">Sources:</span> ${anchors}${note}${fieldEvidenceMarkup(p)}${claim ? fieldEvidenceMarkup(claim) : ""}</div>`;
}

// Per-claim audit trail: every claim tied to this site, each linked to its own
// source. Falls back to company-level ratepayer pledge claims (up to 3) when no
// project-specific claims exist, labeled distinctly so readers know the scope.
// Depends on state.claimsByProject (populated after claims.json loads).
function rpCardClaimsHtml(p) {
  const projectClaims = (state.claimsByProject && state.claimsByProject.get(p.id)) || [];
  const evidenceId = p.ratepayer && p.ratepayer.evidence_claim_id;

  // Fall back to company-wide ratepayer pledge claims when no site-specific ones.
  let claims = projectClaims;
  let isCompanyFallback = false;
  if (!claims.length && state.claims) {
    claims = state.claims
      .filter(
        (c) =>
          c.company_slug === p.company_slug &&
          !claimProjectIds(c).length &&
          RATEPAYER_CLAIM_KEYWORDS.some((k) => c.statement.toLowerCase().includes(k))
      )
      .slice(0, 3);
    isCompanyFallback = claims.length > 0;
  }

  if (!claims.length) return "";

  const items = claims
    .map((c) => {
      const label = THEME_LABELS[c.theme] || c.theme;
      const date = c.published_at || c.captured_at || "";
      const isEvidence = !isCompanyFallback && evidenceId && claimHasId(c, evidenceId);
      const flag = isEvidence
        ? `<span class="rp-claim-flag" title="Cited as this site's ratepayer evidence">Site evidence</span>`
        : "";
      return `<li class="rp-claim-src">
        <span class="rp-claim-theme" style="--theme-color: var(--theme-${escapeAttr(c.theme)});">${escapeHtml(label)}</span>
        <a href="${escapeAttr(String(c.source_url))}" target="_blank" rel="noopener noreferrer" class="rp-claim-link">${escapeHtml(c.source_title || "Source")} ↗</a>
        ${date ? `<span class="rp-claim-date">${escapeHtml(date)}</span>` : ""}
        ${flag}${fieldEvidenceMarkup(c)}
      </li>`;
    })
    .join("");

  const sectionLabel = isCompanyFallback
    ? isRatepayerSignatoryCompany(p.company_slug)
      ? `Company-wide pledge sources (${claims.length}) — no site-specific claims on file:`
      : `Company's own related claims (${claims.length}) — not pledge-affiliated, no site-specific claims on file:`
    : `Claim sources (${claims.length}) — every claim, individually cited:`;

  return `<div class="rp-card-claims">
    <span class="rp-claims-label">${sectionLabel}</span>
    <ul class="rp-claims-list">${items}</ul>
  </div>`;
}

// "Did the company claim this exact site, or only sign the national pledge?"
// Basis is derived from whether a site-specific evidence claim backs the record:
//   individual  → an explicit, site-specific first-party commitment exists
//   company-wide → covered only by the company's national pledge signature
function rpClaimBasis(p) {
  const rp = p.ratepayer;
  if (rp && rp.evidence_claim_id) return "individual";
  return "company-wide";
}

const RP_BASIS_LABELS = {
  individual: "Claimed individually",
  "company-wide": "Company-wide pledge only",
};

function rpBasisBadgeHtml(p) {
  const basis = rpClaimBasis(p);
  const title =
    basis === "individual"
      ? "The company published a ratepayer commitment for this exact site."
      : "Covered only by the company's national pledge.";
  return `<span class="rp-basis rp-basis--${basis}" title="${escapeAttr(title)}">${RP_BASIS_LABELS[basis]}</span>`;
}

// Independent reports that conflict with the claim of meeting the pledge:
// negative-stance community responses for this site whose summary touches
// ratepayer / cost-shift / rate / bill / utility. Surfaced on every card
// (affirmed, pledge_only, contested) so a reader sees the counter-evidence.
const RP_CONFLICT_KEYWORDS = [
  "ratepayer", "rate payer", "cost-shift", "cost shift", "cost shifting",
  "shift cost", "shifting cost", "cost onto", "onto residential",
  "rate increase", "rate hike", "electricity bill", "utility bill", "energy bill",
  "subsidiz", "subsidy", "grid cost", "grid-cost", "monthly bill", "residential rate",
  "residential customer", "residential bill", "rate class", "pass the cost",
  "passing the cost", "raise rates", "higher rates",
];

function rpConflictingReports(p) {
  const responses = (state.responsesByProject && state.responsesByProject.get(p.id)) || [];
  return responses.filter((r) => {
    if (r.stance !== "negative") return false;
    // Curated ratepayer-conflict responses carry "ratepayer" in their id — the
    // reliable signal (the Synapse contested-site responses and the added
    // regulator/report conflicts both use it), independent of summary wording.
    if ((r.id || "").toLowerCase().includes("ratepayer")) return true;
    const s = (r.summary || "").toLowerCase();
    return RP_CONFLICT_KEYWORDS.some((k) => s.includes(k));
  });
}

function rpConflictsHtml(p) {
  const reports = rpConflictingReports(p);
  if (!reports.length) return "";
  const items = reports
    .map((r) => {
      const date = r.date ? `<span class="rp-conflict-date">${escapeHtml(r.date)}</span>` : "";
      const who = r.constituency
        ? `<span class="rp-conflict-who">${escapeHtml(CONSTITUENCY_LABELS[r.constituency] || r.constituency)}</span>`
        : "";
      const single = r.single_source
        ? `<span class="rp-conflict-single" title="Single-source claim">single source</span>`
        : "";
      return `<li class="rp-conflict-item">
        <p class="rp-conflict-summary">${escapeHtml(r.summary)}</p>
        <div class="rp-conflict-meta">${who}${date}${single}
          <a href="${escapeAttr(String(r.source_url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.source_title || "Source")} ↗</a>
        </div>
      </li>`;
    })
    .join("");
  return `<div class="rp-conflicts">
    <div class="rp-conflicts-head">Ratepayer cost-shift concerns (${reports.length}) — independent findings affecting this site or its utility system</div>
    <ul class="rp-conflicts-list">${items}</ul>
  </div>`;
}

function rpConflictFlagHtml(p) {
  // Small always-visible header flag when independent reports raise a ratepayer
  // cost-shift concern for this site or the utility system it sits on.
  return rpConflictingReports(p).length ? `<span class="rp-conflict-flag" title="Independent reports raise a ratepayer cost-shift concern for this site or its utility">Ratepayer concern</span>` : "";
}

function renderRatepayerCard(p) {
  const co = state.companiesBySlug.get(p.company_slug);
  const rp = p.ratepayer;
  const li = document.createElement("li");
  li.className = "rp-card";
  li.dataset.status = rp.status;
  li.style.setProperty("--co-color", `var(--co-${p.company_slug})`);
  li.style.setProperty("--rp-color", `var(--ratepayer-${rp.status})`);

  // Resolve evidence claim once — used for "met" principle source links.
  const evidenceClaim = rp.evidence_claim_id
    ? state.claims.find((c) => claimHasId(c, rp.evidence_claim_id))
    : null;

  const loc = `${escapeHtml(p.city)}, ${escapeHtml(p.state)}`;

  // X/5 met pill — count principles with status === 'met'
  const metCount = PLEDGE_PRINCIPLES.filter(
    (key) => rp.principles?.[key]?.status === "met"
  ).length;
  const metClass =
    metCount === 5 ? "met" : metCount >= 3 ? "partial" : "low";

  // Per-principle rows. Each row carries an inline source link so readers can
  // immediately verify how each element is assessed — no separate evidence
  // blockquote or per-claim audit trail needed.
  let principlesHtml = "";
  if (rp.principles && Object.keys(rp.principles).length > 0) {
    const rows = PLEDGE_PRINCIPLES.map((key) => {
      const assessment = rp.principles[key] || {};
      const status = assessment.status || "unknown";
      const note = assessment.note || "";
      const label = PLEDGE_PRINCIPLE_LABELS[key];
      const statusLabel = PLEDGE_PRINCIPLE_STATUS_LABELS[status] || status;

      // Derive per-principle source link:
      //   met      → evidence claim (the site-specific backing claim)
      //   partial  → the national pledge proclamation
      //   not_met  → the project's source (contested-evidence article)
      //   unknown  → no link
      let srcUrl = null;
      let srcTitle = null;
      if (status === "met" && evidenceClaim) {
        srcUrl = String(evidenceClaim.source_url);
        srcTitle = evidenceClaim.source_title;
      } else if (status === "partial") {
        srcUrl = RATEPAYER_PLEDGE_URL;
        srcTitle = "Ratepayer Protection Pledge";
      } else if (status === "not_met") {
        srcUrl = String(p.source_url);
        srcTitle = p.source_title || "Project source";
      }
      const srcHtml = srcUrl
        ? ` <a href="${escapeAttr(srcUrl)}" target="_blank" rel="noopener noreferrer" class="pp-row-src" title="${escapeAttr(srcTitle || "")}">↗</a>`
        : "";

      const noteHtml = note
        ? `<span class="pp-row-note">${escapeHtml(note)}</span>`
        : "";
      return `<li class="pp-row pp-row--${escapeAttr(status)}">
        <div class="pp-row-body">
          <span class="pp-row-label">${escapeHtml(label)}</span>
          ${noteHtml}
        </div>
        <span class="pp-row-status">${escapeHtml(statusLabel)}${srcHtml}</span>
      </li>`;
    }).join("");
    principlesHtml = `<ul class="rp-principles" aria-label="Pledge principles fulfillment">${rows}</ul>`;
  }

  // Date metadata row: announced date + first pledge reference.
  const announcedStr = formatAnnouncedDate(p);
  const pledgeRefStr = rp.assessed_at ? formatLongDate(rp.assessed_at) : "";
  const datesHtml = `<span class="rp-card-dates">Announced: ${escapeHtml(announcedStr)}${pledgeRefStr ? ` · First pledge ref: ${escapeHtml(pledgeRefStr)}` : ""}</span>`;

  // Collapsible card — header is always visible; body expands on click.
  // Sources footer is the single consolidated reference list; the separate
  // evidence blockquote and per-claim audit trail have been removed.
  li.innerHTML = `
    <details class="rp-card-details">
      <summary class="rp-card-head">
        <div class="rp-card-title">
          <span class="rp-card-name">${escapeHtml(p.name)}</span>
          <span class="rp-card-loc">${escapeHtml(co ? co.name : p.company_slug)} · ${loc} · ${escapeHtml(STATUS_LABELS[p.status] || p.status)}</span>
          <span class="rp-card-badges">${rpBasisBadgeHtml(p)}${rpConflictFlagHtml(p)}</span>
          ${datesHtml}
        </div>
        <span class="rp-met-pill rp-met-pill--${escapeAttr(metClass)}">${metCount}/5 met</span>
      </summary>
      <div class="rp-card-body">
        <p class="rp-card-summary">${escapeHtml(rp.summary)}</p>
        ${principlesHtml}
        ${rpConflictsHtml(p)}
        ${rpCardSourcesHtml(p)}
      </div>
    </details>
  `;
  return li;
}

// Compact card for unassessed signatory sites (no ratepayer assessment).
// Used by both the pre-pledge section (default note) and the pledge-era
// awaiting-assessment section (caller passes a note).
// Why a given site sits in the pre-pledge bucket. Since the July expansion
// there are two distinct reasons, and collapsing them would misread the July
// cohort: a Meta site from 2024 predates a pledge that already existed by the
// time we started tracking, whereas a CoreWeave site from May 2026 predates
// CoreWeave's own signature by two months. The second is not a gap in the
// company's follow-through; it is simply outside the window.
function prePledgeNote(p) {
  const signed = projectPledgeDate(p);
  if (signed && signed !== RATEPAYER_PLEDGE_DATE) {
    return `Announced before this operator signed (${formatLongDate(signed)})`;
  }
  return "National pledge — no site assessment";
}

function renderPrePledgeCard(p, note = "National pledge — no site assessment") {
  const co = state.companiesBySlug.get(p.company_slug);
  const li = document.createElement("li");
  li.className = "rp-pre-card";
  li.style.setProperty("--co-color", `var(--co-${p.company_slug})`);
  const announcedStr = formatAnnouncedDate(p);
  li.innerHTML = `
    <span class="rp-pre-company">${escapeHtml(co ? co.name : p.company_slug)}</span>
    <span class="rp-pre-name">${escapeHtml(p.name)}</span>
    <span class="rp-pre-loc">${escapeHtml(p.city)}, ${escapeHtml(p.state)} · ${escapeHtml(STATUS_LABELS[p.status] || p.status)}</span>
    <span class="rp-pre-dates">Announced: ${escapeHtml(announcedStr)} · ${escapeHtml(note)}</span>
    ${rpCardClaimsHtml(p)}
    ${rpCardSourcesHtml(p)}
  `;
  return li;
}

// "2026-03-04" -> "March 4, 2026". Parsed as UTC to avoid TZ off-by-one.
function formatLongDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

// --------------------------------------------------------------------------
// Aggregate view
// --------------------------------------------------------------------------

function renderAggregateView() {
  // Build rollups once and pass to each renderer to avoid triple iteration.
  const coRows = buildCompanyRollups();
  const stRows = buildStateRollups();
  renderCompanyRollup(coRows);
  renderCompanyCards();
  renderSignatoryCategoryRollup();
  renderStateRollup(stRows);
  renderUtilityRollup(sortAggRows(buildUtilityRollups(), "utility"));
  wireAggSort();
  wireBtn("agg-csv-btn", downloadAggregateCSV);
  wireBtn("agg-pdf-btn", exportAggregateToPDF);
}

// Roll the record up by the utility at the center of it. Grouping is
// exact-match only: a tariff/rate-case utility string resolves through the
// hand-curated utility_aliases map, a project through its
// serving_utility_signatory_id; records that resolve to the same roster row
// merge, everything else groups by its verbatim string. No fuzzy matching —
// AEP Ohio and AEP Texas are different companies (CLAUDE.md).
function buildUtilityRollups() {
  const rows = new Map();
  const touch = (utilityStr, sig) => {
    const key = sig ? `sig:${sig.id}` : `str:${utilityStr}`;
    if (!rows.has(key)) {
      rows.set(key, {
        names: new Map(),
        sig: sig || null,
        states: new Set(),
        tariffs: 0,
        rateCases: 0,
        sites: 0,
      });
    }
    const r = rows.get(key);
    r.names.set(utilityStr, (r.names.get(utilityStr) || 0) + 1);
    return r;
  };

  for (const t of statTariffs()) {
    const sig = state.signatoryByUtilityAlias.get(t.utility) || null;
    const r = touch(t.utility, sig);
    r.tariffs += 1;
    if (!isFederalTariff(t)) r.states.add(t.state);
  }
  for (const rc of state.rateCases || []) {
    const sig = state.signatoryByUtilityAlias.get(rc.utility) || null;
    const r = touch(rc.utility, sig);
    r.rateCases += 1;
    if (!isFederalRateCase(rc)) r.states.add(rc.state_code);
  }
  for (const p of (state.projects || []).filter(isLiveProject)) {
    if (!p.serving_utility) continue;
    const sig = p.serving_utility_signatory_id
      ? state.signatoriesById.get(p.serving_utility_signatory_id) || null
      : null;
    const r = touch(p.serving_utility, sig);
    r.sites += 1;
    if (p.state && p.state !== NON_GEOGRAPHIC_STATE) r.states.add(p.state);
  }

  return [...rows.values()]
    .map((r) => {
      // Display name: a group that merged MORE THAN ONE DISTINCT operating
      // utility via the roster (Duke IN + Duke Carolinas; Entergy LA + MS)
      // shows the roster row's name — the entity that actually signed.
      // Single-string rows keep their operating name (SWEPCO stays SWEPCO
      // even though its parent resolves), and unresolved rows show the
      // shortest string seen ("NV Energy" over its parenthetical variants).
      //
      // "More than one string" is NOT the same test as "more than one
      // utility" — "NV Energy" / "NV Energy (Sierra Pacific Power)" / "NV
      // Energy (tariff proposed by Microsoft)" are three strings for ONE
      // utility. Strip a trailing parenthetical before comparing so spelling
      // variants of the same operating name don't get flattened up to the
      // signatory's holding company (CLAUDE.md: record holding-company /
      // subsidiary pairs, don't flatten them).
      const baseName = (s) => s.replace(/\s*\([^)]*\)\s*$/, "").trim();
      const shortest = [...r.names.keys()].sort((a, b) => a.length - b.length)[0];
      const distinctUtilities = new Set([...r.names.keys()].map(baseName));
      const name = r.sig && distinctUtilities.size > 1 ? r.sig.name : shortest;
      return {
        name,
        sig: r.sig,
        states: [...r.states].sort(),
        tariffs: r.tariffs,
        rateCases: r.rateCases,
        sites: r.sites,
        total: r.tariffs + r.rateCases + r.sites,
      };
    })
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

function renderUtilityRollup(rows) {
  const tbody = document.getElementById("agg-utility-tbody");
  if (!tbody) return;
  setAccCount("agg-utility-count", rows.length, "utility", "utilities");
  const sub = document.getElementById("agg-utility-sub");
  if (sub) {
    const signed = rows.filter((r) => r.sig).length;
    sub.textContent = `${rows.length} utilities in the tariff, rate-case, and site records. ${signed} signed the pledge.`;
  }
  tbody.replaceChildren(
    ...rows.map((r) => {
      const tr = document.createElement("tr");
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = r.name;
      const pledge = document.createElement("td");
      if (r.sig) {
        const chip = el("span", "agg-utility-signed", "Signed");
        chip.title = `${r.sig.name} — ${
          SIGNATORY_TRACK_LABELS[r.sig.signed_track] || r.sig.signed_track
        }`;
        pledge.append(chip);
      } else {
        pledge.textContent = "—";
        pledge.title = "No roster match for this utility string";
      }
      const states = document.createElement("td");
      states.textContent = r.states.join(", ") || "—";
      const t = document.createElement("td");
      t.className = "num";
      t.textContent = String(r.tariffs || "—");
      const rc = document.createElement("td");
      rc.className = "num";
      rc.textContent = String(r.rateCases || "—");
      const s = document.createElement("td");
      s.className = "num";
      s.textContent = String(r.sites || "—");
      tr.append(name, pledge, states, t, rc, s);
      return tr;
    })
  );
}

// Wire click-to-sort on all [data-sort-key] <th> in both aggregate tables.
// Called once after first render; handlers re-render the relevant tbody only.
function wireAggSort() {
  document.querySelectorAll(".agg-table th[data-sort-key]").forEach((th) => {
    if (th.dataset.sortWired) return;
    th.dataset.sortWired = "1";
    th.style.cursor = "pointer";
    th.setAttribute("role", "columnheader");
    th.addEventListener("click", () => {
      const table = th.dataset.sortTable; // "company" | "state"
      const key = th.dataset.sortKey;
      if (_aggSort[table].key === key) {
        _aggSort[table].dir *= -1; // flip direction
      } else {
        _aggSort[table].key = key;
        _aggSort[table].dir = key === "name" || key === "state" ? 1 : -1;
      }
      // Re-render the whole view so _aggSort state is picked up correctly.
      // renderAggregateView() is cheap (O(n) with n<=100) and keeps the
      // sort indicators, stats, and both tables in sync.
      renderAggregateView();
    });
  });
  updateAggSortIndicators();
}

function updateAggSortIndicators() {
  document.querySelectorAll(".agg-table th[data-sort-key]").forEach((th) => {
    const table = th.dataset.sortTable;
    const key = th.dataset.sortKey;
    const ind = th.querySelector(".sort-ind");
    if (!ind) return;
    const isCurrent = _aggSort[table].key === key;
    ind.textContent = isCurrent ? (_aggSort[table].dir === 1 ? " ▲" : " ▼") : "";
    th.setAttribute("aria-sort", isCurrent ? (_aggSort[table].dir === 1 ? "ascending" : "descending") : "none");
  });
}

function sortAggRows(rows, tableKey) {
  const { key, dir } = _aggSort[tableKey];
  return [...rows].sort((a, b) => {
    let av = key === "responses" ? (a.positive + a.mixed + a.negative) : (a[key] ?? null);
    let bv = key === "responses" ? (b.positive + b.mixed + b.negative) : (b[key] ?? null);
    // Nulls always sort last regardless of direction
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    if (typeof av === "string") return dir * av.localeCompare(bv);
    return dir * (av - bv);
  });
}

// Build per-company rollup from state.projects + state.responses + state.claims.
function buildCompanyRollups() {
  const map = new Map();
  for (const co of state.companies) {
    map.set(co.slug, {
      slug: co.slug,
      name: co.name,
      projects: 0,
      announced: 0,
      construction: 0,
      operational: 0,
      withdrawn: 0,
      capex: 0,
      jobs: 0,
      electrical_capacity_sites: 0,
      claims: 0,
      positive: 0,
      mixed: 0,
      negative: 0,
    });
  }
  for (const p of state.projects) {
    const r = map.get(p.company_slug);
    if (!r) continue;
    r.projects++;
    if (p.status in r) r[p.status]++;
    if (!isLiveProject(p)) continue;
    if (p.claimed_investment_usd) r.capex += p.claimed_investment_usd;
    if (p.claimed_jobs) r.jobs += p.claimed_jobs;
    if (p.electrical_capacity_mw != null) r.electrical_capacity_sites += 1;
  }
  for (const c of state.claims) {
    const r = map.get(c.company_slug);
    if (r) r.claims++;
  }
  for (const resp of state.responses) {
    const proj = state.projects.find((p) => p.id === resp.project_id);
    if (!proj) continue;
    const r = map.get(proj.company_slug);
    if (!r) continue;
    if (resp.stance === "positive") r.positive++;
    else if (resp.stance === "mixed") r.mixed++;
    else if (resp.stance === "negative") r.negative++;
  }
  return [...map.values()].filter((r) => r.projects > 0).sort((a, b) => b.capex - a.capex);
}

// Build per-state rollup.
function buildStateRollups() {
  const map = new Map();
  for (const p of state.projects) {
    if (!p.state) continue;
    if (!map.has(p.state)) {
      map.set(p.state, {
        state: p.state,
        companySlugs: new Set(),
        projects: 0,
        announced: 0,
        construction: 0,
        operational: 0,
        withdrawn: 0,
        capex: 0,
        jobs: 0,
        electrical_capacity_sites: 0,
        positive: 0,
        mixed: 0,
        negative: 0,
      });
    }
    const r = map.get(p.state);
    r.companySlugs.add(p.company_slug);
    r.projects++;
    if (p.status in r) r[p.status]++;
    if (!isLiveProject(p)) continue;
    if (p.claimed_investment_usd) r.capex += p.claimed_investment_usd;
    if (p.claimed_jobs) r.jobs += p.claimed_jobs;
    if (p.electrical_capacity_mw != null) r.electrical_capacity_sites += 1;
  }
  for (const resp of state.responses) {
    const proj = state.projects.find((p) => p.id === resp.project_id);
    if (!proj || !proj.state) continue;
    const r = map.get(proj.state);
    if (!r) continue;
    if (resp.stance === "positive") r.positive++;
    else if (resp.stance === "mixed") r.mixed++;
    else if (resp.stance === "negative") r.negative++;
  }
  return [...map.values()]
    .map((r) => ({ ...r, companies: r.companySlugs.size }))
    .sort((a, b) => b.capex - a.capex);
}

function aggTotals(rows) {
  return rows.reduce(
    (t, r) => {
      t.capex += r.capex;
      t.jobs += r.jobs;
      t.electrical_capacity_sites += r.electrical_capacity_sites;
      t.positive += r.positive;
      t.mixed += r.mixed;
      t.negative += r.negative;
      return t;
    },
    { capex: 0, jobs: 0, electrical_capacity_sites: 0, positive: 0, mixed: 0, negative: 0 }
  );
}

// Plain words, not "●12 ●14 ●19": a reader shouldn't need a legend to know
// which dot is which. Zero buckets are dropped; all-zero reads "None".
function stanceWords(pos, mix, neg) {
  const parts = [];
  if (pos) parts.push(`<span class="sw positive">${pos} supportive</span>`);
  if (mix) parts.push(`<span class="sw mixed">${mix} mixed</span>`);
  if (neg) parts.push(`<span class="sw negative">${neg} critical</span>`);
  return parts.length ? parts.join(" · ") : `<span class="muted">None</span>`;
}

function stanceSpan(pos, mix, neg) {
  return `<span class="stance-words">${stanceWords(pos, mix, neg)}</span>`;
}

function fmtJobs(n) {
  return n ? n.toLocaleString() : "—";
}

// Roll the tracked sites up by the pledge cohort their operator belongs to.
//
// Only covers the 13 deeply-tracked companies — the other 268 roster rows have
// no sites here, and inventing a row for them would imply coverage we don't
// have. Companies with no roster match land in a "Did not sign" row, which is
// the comparison the table exists to make.
function buildSignatoryCategoryRollups() {
  const rows = new Map();
  const touch = (key, label) => {
    if (!rows.has(key)) {
      rows.set(key, {
        key,
        label,
        companies: new Set(),
        projects: 0,
        electrical_capacity_sites: 0,
        capex: 0,
        assessed: 0,
        contested: 0,
      });
    }
    return rows.get(key);
  };

  for (const p of (state.projects || []).filter(isLiveProject)) {
    const sig = state.signatoryByCompany && state.signatoryByCompany.get(p.company_slug);
    const key = sig ? sig.category : "none";
    const label = sig
      ? SIGNATORY_CATEGORY_LABELS[sig.category] || sig.category
      : "Did not sign";
    const r = touch(key, label);
    r.companies.add(p.company_slug);
    r.projects += 1;
    if (p.electrical_capacity_mw != null) r.electrical_capacity_sites += 1;
    if (p.claimed_investment_usd) r.capex += p.claimed_investment_usd;
    if (p.ratepayer) {
      r.assessed += 1;
      if (p.ratepayer.status === "contested") r.contested += 1;
    }
  }

  // Signatory categories in vocabulary order, non-signatories last.
  const order = [...SIGNATORY_CATEGORIES, "none"];
  return [...rows.values()].sort(
    (a, b) => order.indexOf(a.key) - order.indexOf(b.key)
  );
}

function renderSignatoryCategoryRollup() {
  const tbody = document.getElementById("agg-signatory-tbody");
  if (!tbody) return;
  const rows = buildSignatoryCategoryRollups();
  setAccCount("agg-signatory-count", rows.length, "category", "categories");

  tbody.replaceChildren(
    ...rows.map((r) => {
      const tr = document.createElement("tr");
      const cells = [
        r.label,
        String(r.companies.size),
        String(r.projects),
        String(r.electrical_capacity_sites),
        r.capex ? formatSummaryUsd(r.capex) : "—",
        String(r.assessed),
        r.contested ? String(r.contested) : "—",
      ];
      cells.forEach((v, i) => {
        const td = document.createElement("td");
        if (i > 0) td.className = "num";
        td.textContent = v;
        tr.append(td);
      });
      return tr;
    })
  );

  const sub = document.getElementById("agg-signatory-sub");
  if (sub) {
    const tracked = new Set((state.projects || []).map((p) => p.company_slug)).size;
    sub.textContent = `The ${tracked} tracked companies only.`;
  }
}

function renderCompanyRollup(preRows) {
  const tbody = document.getElementById("agg-company-tbody");
  const tfoot = document.getElementById("agg-company-tfoot");
  if (!tbody || !tfoot) return;

  const rows = sortAggRows(preRows || buildCompanyRollups(), "company");
  const tot = aggTotals(rows);
  setSubtabCount("agg-company-count", rows.length);

  tbody.innerHTML = rows
    .map(
      (r) => `<tr>
      <td class="name-col">
        <span class="co-dot" style="background:var(--co-${escapeAttr(r.slug)})"></span>
        ${escapeHtml(r.name)}
      </td>
      <td class="num">
        ${r.projects}
        <span class="agg-status-words">${escapeHtml(statusWords(r))}</span>
      </td>
      <td class="num">${String(r.electrical_capacity_sites)}</td>
      <td class="num">${r.capex ? formatSummaryUsd(r.capex) : "—"}</td>
      <td class="num">${fmtJobs(r.jobs)}</td>
      <td class="num">${r.claims}</td>
      <td class="num responses-col">${stanceSpan(r.positive, r.mixed, r.negative)}</td>
    </tr>`
    )
    .join("");

  tfoot.innerHTML = `<tr class="agg-total-row">
    <td class="name-col"><strong>Total</strong></td>
    <td class="num"><strong>${rows.reduce((s, r) => s + r.projects, 0)}</strong></td>
    <td class="num"><strong>${String(tot.electrical_capacity_sites)}</strong></td>
    <td class="num"><strong>${formatSummaryUsd(tot.capex)}</strong></td>
    <td class="num"><strong>${tot.jobs.toLocaleString()}</strong></td>
    <td class="num"><strong>${rows.reduce((s, r) => s + r.claims, 0)}</strong></td>
    <td class="num responses-col">${stanceSpan(tot.positive, tot.mixed, tot.negative)}</td>
  </tr>`;
}

function renderStateRollup(preRows) {
  const tbody = document.getElementById("agg-state-tbody");
  const tfoot = document.getElementById("agg-state-tfoot");
  if (!tbody || !tfoot) return;

  const rows = sortAggRows(preRows || buildStateRollups(), "state");
  const tot = aggTotals(rows);
  setSubtabCount("agg-state-count", rows.length);

  tbody.innerHTML = rows
    .map(
      (r) => `<tr>
      <td class="name-col">${escapeHtml(r.state)}</td>
      <td class="num">${r.companies}</td>
      <td class="num">
        ${r.projects}
        <span class="agg-status-words">${escapeHtml(statusWords(r))}</span>
      </td>
      <td class="num">${String(r.electrical_capacity_sites)}</td>
      <td class="num">${r.capex ? formatSummaryUsd(r.capex) : "—"}</td>
      <td class="num">${fmtJobs(r.jobs)}</td>
      <td class="num responses-col">${stanceSpan(r.positive, r.mixed, r.negative)}</td>
    </tr>`
    )
    .join("");

  tfoot.innerHTML = `<tr class="agg-total-row">
    <td class="name-col"><strong>Total</strong></td>
    <td class="num"><strong>${new Set(state.projects.map((p) => p.company_slug)).size}</strong></td>
    <td class="num"><strong>${rows.reduce((s, r) => s + r.projects, 0)}</strong></td>
    <td class="num"><strong>${String(tot.electrical_capacity_sites)}</strong></td>
    <td class="num"><strong>${formatSummaryUsd(tot.capex)}</strong></td>
    <td class="num"><strong>${tot.jobs.toLocaleString()}</strong></td>
    <td class="num responses-col">${stanceSpan(tot.positive, tot.mixed, tot.negative)}</td>
  </tr>`;
}

// --------------------------------------------------------------------------
// Project detail
// --------------------------------------------------------------------------

function selectProject(id) {
  const p = state.projects.find((x) => x.id === id);
  if (!p) return;
  // The detail panel lives in the Map & list pane; every way in (policy and
  // state-panel links, company CTA, Contested cards) must land there, not on
  // whichever Sites pane the reader used last.
  setActiveSubtab("sites", "map");
  state.selectedProjectId = id;
  // A phone list shows one page; a site picked from the map or a link may be
  // past it. renderProjectList always renders the selected card (#79).
  if (state.explorerLoaded && !document.querySelector(`#project-list [data-project-id="${CSS.escape(id)}"]`)) {
    renderProjectList();
  }
  const co = state.companiesBySlug.get(p.company_slug);

  const detail = document.getElementById("project-detail");
  detail.style.setProperty("--co-color", `var(--co-${p.company_slug})`);
  const operator = document.getElementById("d-company");
  operator.textContent = co ? co.name : p.company_slug;
  operator.disabled = !co;
  operator.onclick = () => {
    activateView("comparison");
    setActiveSubtab("co", "profiles");
    openWhenStillOn("comparison", ensureComparisonData(), () => selectCompany(p.company_slug));
  };
  document.getElementById("d-name").textContent = p.name;
  document.getElementById("d-location").textContent = `${p.city}, ${p.state}`;
  document.getElementById("d-status").textContent =
    STATUS_LABELS[p.status] || p.status;
  document.getElementById("d-year").textContent = p.announced_year;

  setKv("d-investment", formatProjectField(p, "claimed_investment_usd", formatUsd));
  setKv("d-jobs", formatProjectField(p, "claimed_jobs", n => n.toLocaleString()));
  setKv("d-construction-jobs", formatProjectField(p, "construction_jobs", n => n.toLocaleString()));
  setKv("d-operational-jobs", formatProjectField(p, "operational_jobs", n => n.toLocaleString()));
  setKv("d-acreage", formatProjectField(p, "acreage", formatAcreage));
  setKv("d-power", formatProjectField(p, "power_mw", formatPower));
  setKv("d-electrical-capacity", formatProjectField(p, "electrical_capacity_mw", formatPower));
  setKv("d-it-capacity", formatProjectField(p, "it_capacity_mw", formatPower));
  setKv("d-generation-capacity", formatProjectField(p, "generation_capacity_mw", formatPower));
  const legacyCapacity = document.getElementById("d-power");
  const reclassifiedCapacity = p.power_mw == null && PROJECT_CAPACITY_FIELDS.some(([field]) => field !== "power_mw" && p[field] != null);
  legacyCapacity.hidden = reclassifiedCapacity;
  legacyCapacity.previousElementSibling.hidden = reclassifiedCapacity;
  setKv("d-gpus", formatProjectField(p, "gpu_count", formatGpuCount));
  const offtaker = state.companies.find(company => company.name === p.offtaker || company.slug === p.offtaker?.toLowerCase());
  if (offtaker) setKvLink("d-offtaker", recordHref("company", offtaker.slug), offtaker.name);
  else setKv("d-offtaker", p.offtaker || null);
  setKvLink(
    "d-project-page",
    p.project_page_url,
    p.project_page_url ? `${p.name} (official)` : null
  );
  setKvLink("d-source", p.source_url, p.source_title);
  setKv("d-notes", p.notes || null);
  mountFieldEvidence("project-facts", p);

  const claimsCount = renderProjectClaims(p);
  const responsesCount = renderProjectResponses(p);
  updateDetailTabCounts(claimsCount, responsesCount);
  const tl = document.getElementById("d-timeline");
  if (tl) {
    const n = renderTimelineInto(tl, p, null);
    const badge = document.getElementById("dtab-timeline-count");
    if (badge) {
      badge.textContent = String(n);
      badge.hidden = n === 0;
    }
  }
  renderAtAGlance(p);
  resetDetailTabs();

  detail.hidden = false;
  // Focus management: move focus to the close button so screen readers
  // announce the panel.
  document.getElementById("detail-close").focus({ preventScroll: true });

  refreshProjectListSelection();
  writeFiltersToUrl();

  detail.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
}

function refreshProjectListSelection() {
  document
    .querySelectorAll("#project-list .project-card.active")
    .forEach((el) => el.classList.remove("active"));
  if (!state.selectedProjectId) return;
  const el = document.querySelector(
    `#project-list .project-card[data-project-id="${state.selectedProjectId}"]`
  );
  if (el) el.classList.add("active");
}

function setKv(id, value) {
  const el = document.getElementById(id);
  if (value == null || value === "") {
    el.textContent = "Not disclosed";
    el.classList.add("muted-cell");
  } else {
    el.textContent = value;
    el.classList.remove("muted-cell");
  }
}

function setKvLink(id, href, title) {
  const el = document.getElementById(id);
  if (!href) {
    el.textContent = "—";
    el.classList.add("muted-cell");
    return;
  }
  el.classList.remove("muted-cell");
  el.innerHTML = `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
    title || href
  )}</a>`;
}

function formatUsd(v) {
  if (v == null) return null;
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(0)}M`;
  return `$${v.toLocaleString()}`;
}

function formatAcreage(v) {
  if (v == null) return null;
  // Round to whole acres for display; preserve decimals only below 10.
  const rounded = v >= 10 ? Math.round(v) : Math.round(v * 10) / 10;
  return `${rounded.toLocaleString()} acres`;
}

const PROJECT_CAPACITY_FIELDS = Object.freeze([
  ["electrical_capacity_mw", "Electrical"],
  ["it_capacity_mw", "IT"],
  ["generation_capacity_mw", "Generation"],
  ["power_mw", "Capacity (type unverified)"],
]);

function projectCapacitySummary(project) {
  return PROJECT_CAPACITY_FIELDS.filter(([field]) => project[field] != null)
    .map(([field, label]) => `${label}: ${formatProjectField(project, field, formatPower)}`).join(" · ");
}

function formatProjectField(project, field, formatter) {
  const evidence = project.field_evidence?.[field];
  if (project[field] == null) return evidence?.status === "unverified" ? "Not verified" : null;
  const value = evidence?.value_as_stated || formatter(project[field]);
  return value + (evidence?.status === "supported" ? "" : " · Unverified");
}

function formatPower(v) {
  if (v == null) return null;
  // Express ≥1000 MW as GW for legibility (Wonder Valley territory).
  if (v >= 1000) return `${(v / 1000).toFixed(1)} GW`;
  return `${v.toLocaleString()} MW`;
}

function formatGpuCount(v) {
  if (v == null) return null;
  // Round large counts: 450,000 → "450K", 1,200,000 → "1.2M".
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
  return v.toLocaleString();
}

// --------------------------------------------------------------------------
// At-a-glance: per-theme summary on the project Overview tab.
// Curator-written `project.at_a_glance` (theme → string) wins; otherwise
// auto-derive a one-liner from the project's project-tied claims.
// --------------------------------------------------------------------------

function renderAtAGlance(p) {
  const section = document.getElementById("d-at-a-glance");
  const list = document.getElementById("d-at-a-glance-list");
  list.innerHTML = "";

  const summaries = buildAtAGlanceSummaries(p);
  if (summaries.length === 0) {
    section.hidden = true;
    return;
  }
  section.hidden = false;

  for (const { theme, text, isCurated } of summaries) {
    const li = document.createElement("li");
    li.className = "at-a-glance-row";
    li.innerHTML = `
      <span class="at-a-glance-theme" style="--theme-color: var(--theme-${theme});">
        ${escapeHtml(THEME_LABELS[theme] || theme)}
      </span>
      <span class="at-a-glance-text${isCurated ? " curator-override" : ""}">
        ${escapeHtml(text)}
      </span>
    `;
    list.appendChild(li);
  }
}

function buildAtAGlanceSummaries(p) {
  // 1. Group project-tied claims by theme.
  const projectClaims = state.claimsByProject.get(p.id) || [];
  const byTheme = new Map();
  for (const c of projectClaims) {
    if (!byTheme.has(c.theme)) byTheme.set(c.theme, []);
    byTheme.get(c.theme).push(c);
  }

  // 2. For each canonical theme (in canonical order), build a one-liner.
  // Curator override (project.at_a_glance) WINS over auto-derivation.
  const curated = p.at_a_glance || {};
  const out = [];
  for (const theme of THEMES) {
    if (curated[theme]) {
      out.push({ theme, text: curated[theme], isCurated: true });
      continue;
    }
    const claims = byTheme.get(theme);
    if (!claims || claims.length === 0) continue;
    out.push({ theme, text: autoSummarizeClaims(claims), isCurated: false });
  }
  return out;
}

function autoSummarizeClaims(claims) {
  // Prefer the highest-signal metric across the theme's claims.
  const withMetric = claims.filter((c) => c.metric);
  if (withMetric.length > 0) {
    // Show up to 2 metric strings joined by " · ".
    const shown = withMetric.slice(0, 2);
    const top = shown.map((c) => formatMetric(c.metric));
    return top.join(" · ") + (shown.some(c => c.review_note) ? " (source not reverified)" : "");
  }
  // Fall back to a truncated first claim's statement.
  if (claims[0].review_note) return "Source not reverified";
  const stmt = claims[0].statement;
  const max = 90;
  return stmt.length > max ? stmt.slice(0, max).trim() + "…" : stmt;
}

function renderProjectClaims(p) {
  const ol = document.getElementById("d-claims");
  ol.innerHTML = "";

  // Claims tied directly to this project + claims tied at company level.
  const direct = state.claimsByProject.get(p.id) || [];
  const companyLevel = state.claims.filter(
    (c) => c.company_slug === p.company_slug && !claimProjectIds(c).length
  );
  const all = [...direct, ...companyLevel];

  if (all.length === 0) {
    const li = document.createElement("li");
    li.className = "muted";
    li.textContent = "No claims captured for this site or company.";
    ol.appendChild(li);
    return 0;
  }

  for (const c of all) ol.appendChild(renderClaimCard(c));
  return all.length;
}

function renderProjectResponses(p) {
  const ol = document.getElementById("d-responses");
  ol.innerHTML = "";
  const items = state.responsesByProject.get(p.id) || [];
  if (items.length === 0) {
    const li = document.createElement("li");
    li.className = "muted";
    li.textContent = "No community responses captured for this site yet.";
    ol.appendChild(li);
    return 0;
  }
  for (const r of items) ol.appendChild(renderResponseCard(r));
  return items.length;
}

function renderResponseCard(r) {
  const li = document.createElement("li");
  li.className = `response-card ${r.stance}`;
  li.dataset.responseId = r.id;

  const meta = document.createElement("div");
  meta.className = "response-meta";
  meta.innerHTML = `
    <span class="response-stance">${escapeHtml(STANCE_LABELS[r.stance] || r.stance)}</span>
    <span>${escapeHtml(CONSTITUENCY_LABELS[r.constituency] || r.constituency)}</span>
    <span>${escapeHtml(r.date)}</span>
    ${r.single_source ? `<span class="badge-single-source" title="Only one source documents this">single source</span>` : ""}
  `;

  const summary = document.createElement("p");
  summary.className = "response-summary";
  summary.textContent = r.summary;

  const src = document.createElement("p");
  src.className = "response-source";
  const respHref = escapeAttr(r.wayback_url || r.source_url);
  const respLabel = r.wayback_url
    ? `${escapeHtml(r.source_title)} (archived)`
    : escapeHtml(r.source_title);
  src.innerHTML = `Source: <a href="${respHref}" target="_blank" rel="noopener noreferrer">${respLabel}</a>`;

  li.appendChild(meta);
  li.appendChild(summary);
  li.appendChild(src);
  return li;
}

function closeDetail() {
  state.selectedProjectId = null;
  state.pendingProjectId = null;
  document.getElementById("project-detail").hidden = true;
  refreshProjectListSelection();
  writeFiltersToUrl();
}

// --------------------------------------------------------------------------
// International (v6, 2026-10-19) — notes/specs/SPEC_INTERNATIONAL.md
// --------------------------------------------------------------------------
// Registries mirror schema.py (parity-tested in tests/test_international.py).
const COUNTRY_NAMES = {
  US: "United States",
  IE: "Ireland",
  GB: "United Kingdom",
  FR: "France",
  SE: "Sweden",
  FI: "Finland",
  GR: "Greece",
  AU: "Australia",
  SG: "Singapore",
  CA: "Canada",
  CL: "Chile",
  AR: "Argentina",
  JP: "Japan",
  KR: "South Korea",
  IN: "India",
  MX: "Mexico",
  ES: "Spain",
  BE: "Belgium",
  NO: "Norway",
  MY: "Malaysia",
  DK: "Denmark",
  ZA: "South Africa",
  KE: "Kenya",
  BR: "Brazil",
  UY: "Uruguay",
  CN: "China",
  TW: "Taiwan",
  DE: "Germany",
};
const SUPRANATIONAL_NAMES = { EU: "European Union" };
const EU_MEMBERS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
];
const SUBDIVISION_NAMES = {
  "BR-CE": "Ceará",
  "UY-CA": "Canelones",
  "AU-NSW": "New South Wales",
  "AU-VIC": "Victoria",
  "CA-QC": "Québec",
  "CA-AB": "Alberta",
  "GB-ENG": "England",
  "GB-SCT": "Scotland",
  "GB-WLS": "Wales",
  "FR-IDF": "Île-de-France",
  "FR-36": "Indre",
  "FR-68": "Haut-Rhin",
  "FR-26": "Drôme",
  "IE-D": "Dublin",
  "IE-KE": "Kildare",
  "IE-MH": "Meath",
  "GR-I": "Attica",
  "FI-18": "Uusimaa",
  "FI-09": "Kymenlaakso",
  "SE-AB": "Stockholm County",
  "SE-X": "Gävleborg County",
  "SE-M": "Skåne County",
  "SE-BD": "Norrbotten County",
  "CL-RM": "Santiago Metropolitan Region",
  "CL-VS": "Valparaíso",
  "AR-B": "Buenos Aires Province",
  "AR-C": "Ciudad Autónoma de Buenos Aires",
  "AR-Q": "Neuquén",
  "AR-U": "Chubut",
  "JP-13": "Tokyo",
  "JP-27": "Osaka",
  "JP-28": "Hyōgo",
  "JP-01": "Hokkaido",
  "JP-12": "Chiba",
  "JP-11": "Saitama",
  "JP-40": "Fukuoka",
  "JP-09": "Tochigi",
  "KR-11": "Seoul",
  "KR-41": "Gyeonggi",
  "KR-26": "Busan",
  "KR-28": "Incheon",
  "KR-48": "South Gyeongsang",
  "KR-46": "South Jeolla",
  "KR-31": "Ulsan",
  "IN-MH": "Maharashtra",
  "IN-AP": "Andhra Pradesh",
  "IN-TN": "Tamil Nadu",
  "IN-UP": "Uttar Pradesh",
  "IN-GJ": "Gujarat",
  "IN-TG": "Telangana",
  "IN-KA": "Karnataka",
  "SE-D": "Södermanland County",
  "FI-14": "North Ostrobothnia",
  "FI-05": "Kainuu",
  "KR-42": "Gangwon",
  "KR-50": "Sejong",
  "MX-QUE": "Querétaro",
  "ES-AR": "Aragón",
  "ES-CM": "Castilla-La Mancha",
  "BE-WAL": "Wallonia",
  "SE-W": "Dalarna County",
  "FI-12": "Ostrobothnia",
  "KR-49": "Jeju",
};
const CURRENCIES = ["USD", "EUR", "GBP", "SEK", "AUD", "SGD", "CAD", "CLP", "ARS", "JPY", "KRW", "INR", "MXN"];
const LANGUAGE_NAMES = {
  en: "English", fr: "French", sv: "Swedish", fi: "Finnish", el: "Greek", ga: "Irish", es: "Spanish",
  ja: "Japanese", ko: "Korean", hi: "Hindi", nl: "Dutch",
  nb: "Norwegian Bokmål", nn: "Norwegian Nynorsk", ms: "Malay", da: "Danish",
  pt: "Portuguese", zh: "Chinese", de: "German",
};
const TRANSLATION_SOURCE_LABELS = {
  official: "Official English version",
  human: "English translation",
  machine: "Machine translation (AI). The original is authoritative.",
};
const MORATORIUM_FORMALITIES = ["formal", "administrative", "de_facto"];
const MORATORIUM_FORMALITY_LABELS = {
  formal: "Formal pause",
  administrative: "Administrative pause",
  de_facto: "Unofficial pause",
};
// US dollars per unit of each currency: Federal Reserve G.5A, 2025 annual
// averages (released 2026-01-05). Display only: never stored on a record,
// never summed. CLP and ARS are not in G.5A, so they get no approximation.
const FX_USD_PER_UNIT = {
  USD: 1,
  EUR: 1.1306,
  GBP: 1.3192,
  AUD: 0.6450,
  CAD: 1 / 1.3973,
  SGD: 1 / 1.3065,
  SEK: 1 / 9.8060,
  JPY: 1 / 149.5686,
  KRW: 1 / 1421.3963,
  INR: 1 / 87.1468,
  MXN: 1 / 19.2052,
};
const FX_SOURCE_NOTE = "Federal Reserve G.5A, 2025 annual average";

function countryName(code) {
  return COUNTRY_NAMES[code] || SUPRANATIONAL_NAMES[code] || code;
}

// Level of government, one vocabulary across records that name it three ways
// (policy.scope, rate_case.jurisdiction_level, moratorium.jurisdiction_type).
const INTL_LEVEL_LABELS = { national: "National", regional: "State or province", local: "Local", supranational: "EU-wide" };
function intlLevel(r) {
  const v = r.scope || r.jurisdiction_level || r.jurisdiction_type || "";
  if (v === "supranational") return "supranational";
  if (v === "state" || v === "province" || v === "regional") return "regional";
  if (v === "city" || v === "county" || v === "local" || v === "municipal") return "local";
  return v === "national" || v === "federal" ? "national" : "";
}
function intlLevelChip(r) {
  const lv = intlLevel(r);
  return lv ? el("span", `cba-kind intl-level intl-level--${lv}`, INTL_LEVEL_LABELS[lv]) : null;
}

function intlPlace(r) {
  const bits = [r.locality, SUBDIVISION_NAMES[r.subdivision], countryName(r.country)];
  return [...new Set(bits.filter(Boolean))].join(", ");
}

// "€2.1 billion (≈ US$2.4B, Federal Reserve G.5A, 2025 annual average)".
function formatMoney(m) {
  if (!m) return "";
  const rate = FX_USD_PER_UNIT[m.currency];
  if (m.currency === "USD" || !rate) return m.as_stated;
  return `${m.as_stated} (≈ ${formatUsd(m.amount * rate)})`;
}

// A verbatim quote in its original language, then its labelled translation.
function quoteBlock(text, lang, translation) {
  const wrap = el("div", "world-quote");
  const bq = el("blockquote", "claim-quote", text);
  if (lang) bq.setAttribute("lang", lang);
  wrap.append(bq);
  if (translation && translation.text) {
    const tr = el("p", "world-translation");
    tr.append(
      el("span", "world-translation-label", TRANSLATION_SOURCE_LABELS[translation.by] || "Translation"),
      el("span", "world-translation-text", translation.text)
    );
    wrap.append(tr);
  }
  return wrap;
}

function sourceLine(r) {
  const p = el("p", "cba-src");
  const a = el("a", null, `${r.source_title} ↗`);
  a.href = String(r.wayback_url || r.source_url);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  p.append(a);
  if (r.review_note) p.append(el("span", "source-review-note", r.review_note));
  if (r.source_lang && r.source_lang !== "en") {
    p.append(el("span", "muted", ` · in ${LANGUAGE_NAMES[r.source_lang] || r.source_lang}`));
  }
  const wrap = el("div");
  wrap.append(p);
  if (r.field_evidence) wrap.insertAdjacentHTML("beforeend", fieldEvidenceMarkup(r));
  return wrap;
}

let _intlPromise = null;
function loadInternationalData() {
  if (!_intlPromise) {
    _intlPromise = fetchRecordPayload("international")
      .then((d) => {
        state.intl = d;
        return d;
      })
      .catch((err) => {
        _intlPromise = null;
        throw err;
      });
  }
  return _intlPromise;
}

function intlRecordsFor(code) {
  const d = state.intl;
  const inCountry = (r) => r.country === code;
  const eu = EU_MEMBERS.includes(code)
    ? d.policies.filter((p) => p.scope === "supranational" && (!p.applies_to || p.applies_to.includes(code)))
    : [];
  return {
    // Newest first, undated last: the same order as the Rules pane.
    policies: d.policies.filter(inCountry).sort((a, b) => (b.date || "").localeCompare(a.date || "")),
    moratoriums: d.moratoriums.filter(inCountry),
    projects: d.projects.filter(inCountry),
    rateCases: (d.rate_cases || []).filter(inCountry),
    // Company-wide statements for this country (not tied to one site).
    statements: d.claims.filter((c) => inCountry(c) && !claimProjectIds(c).length),
    eu,
  };
}

function countWords(rs) {
  const parts = [];
  if (rs.policies.length) parts.push(`${rs.policies.length} rule${rs.policies.length === 1 ? "" : "s"}`);
  if (rs.moratoriums.length) parts.push(`${rs.moratoriums.length} pause${rs.moratoriums.length === 1 ? "" : "s"}`);
  if (rs.rateCases.length) parts.push(`${rs.rateCases.length} rate case${rs.rateCases.length === 1 ? "" : "s"}`);
  if (rs.projects.length) parts.push(`${rs.projects.length} site${rs.projects.length === 1 ? "" : "s"}`);
  if (rs.statements.length) parts.push(`${rs.statements.length} company statement${rs.statements.length === 1 ? "" : "s"}`);
  if (rs.eu.length) parts.push(`${rs.eu.length} EU rule${rs.eu.length === 1 ? "" : "s"}`);
  return parts.join(" · ") || "No records yet";
}

function foldWorldRecord(item) {
  const header = item.firstElementChild;
  const details = el("details");
  const summary = el("summary", "cba-head");
  summary.append(...header.childNodes);
  header.remove();
  details.append(summary, ...item.childNodes);
  item.append(details);
  return item;
}

function intlPolicyCard(p, hTag = "h3") {
  const li = el("li", "cba-card world-record");
  li.dataset.id = p.id;
  const head = el("header", "cba-head");
  head.append(
    el("span", `badge ${POLICY_STATUS_BADGE_CLASS[p.status] || ""}`, POLICY_STATUS_LABELS[p.status] || p.status),
    el("span", "cba-kind", POLICY_INSTRUMENT_LABELS[p.instrument] || p.instrument),
    ...[intlLevelChip(p)].filter(Boolean),
    el(hTag, "cba-title", p.title),
    el("p", "cba-facts", [intlPlace(p), p.date ? formatAsOf(p.date) : "Date not stated", p.identifier].filter(Boolean).join(" · "))
  );
  li.append(head);
  if (p.value) li.append(el("p", "cba-value", formatMoney(p.value)));
  li.append(el("p", "cba-summary", p.summary));
  const terms = el("ul", "cba-terms");
  p.key_terms.forEach((t, i) => {
    const item = el("li");
    const tr = p.key_terms_translation;
    item.append(quoteBlock(t, p.source_lang, tr ? { text: tr.items[i], by: tr.by } : null));
    terms.append(item);
  });
  li.append(terms);
  if (p.principles && p.principles.length) {
    li.append(el("p", "muted world-principles", `Principles: ${p.principles.map((k) => POLICY_PRINCIPLE_LABELS[k] || k).join(" · ")}`));
  }
  li.append(sourceLine(p));
  return foldWorldRecord(li);
}

function intlPauseCard(m, hTag = "h3") {
  const li = el("li", "cba-card world-record");
  li.dataset.id = m.id;
  const status = m.lifted_date ? `Lifted ${formatAsOf(m.lifted_date)}` : effectiveStatus(m) === "expired" ? `Expired ${formatAsOf(m.ends_on)}` : m.status;
  const head = el("header", "cba-head");
  head.append(
    el("span", `badge badge-moratorium-status-${effectiveStatus(m)}`, status),
    el("span", `cba-kind world-formality world-formality-${m.formality || "formal"}`, MORATORIUM_FORMALITY_LABELS[m.formality || "formal"]),
    ...[intlLevelChip(m)].filter(Boolean),
    el(hTag, "cba-title", `${m.jurisdiction}: data center pause`),
    el("p", "cba-facts", [intlPlace(m), m.enacted_date ? formatAsOf(m.enacted_date) : "Date not stated", m.duration_description].filter(Boolean).join(" · "))
  );
  li.append(head, el("p", "cba-summary", m.summary), sourceLine(m));
  return foldWorldRecord(li);
}

function intlSiteCard(p, hTag = "h3") {
  const d = state.intl;
  const li = el("li", "cba-card world-record");
  li.dataset.id = p.id;
  const co = state.companiesBySlug && state.companiesBySlug.get(p.company_slug);
  const head = el("header", "cba-head");
  head.append(
    el("span", `status-pill status-${p.status}`, STATUS_LABELS[p.status] || p.status),
    el("span", "cba-kind", co ? co.name : p.company_slug),
    el(hTag, "cba-title", p.name),
    el("p", "cba-facts", [intlPlace(p), String(p.announced_year)].join(" · "))
  );
  li.append(head);
  const figs = [
    projectCapacitySummary(p),
    p.import_capacity_mva ? `${p.import_capacity_mva} MVA` : null,
    p.claimed_investment ? formatMoney(p.claimed_investment) : null,
    p.claimed_jobs ? `${p.claimed_jobs.toLocaleString()} jobs claimed` : null,
  ].filter(Boolean);
  if (figs.length) li.append(el("p", "cba-value", figs.join(" · ")));
  if (p.notes) li.append(el("p", "cba-summary", p.notes));
  if (p.updates?.length) {
    const updates = el("ul", "world-site-updates");
    for (const update of p.updates) {
      const item = el("li");
      item.append(el("p", null, `${formatAsOf(update.date)} · ${update.title}`), sourceLine(update));
      updates.append(item);
    }
    li.append(updates);
  }
  for (const c of d.claims.filter((c) => claimProjectIds(c).includes(p.id))) {
    li.append(quoteBlock(c.statement, c.statement_lang, c.statement_translation), sourceLine(c));
  }
  const resps = d.responses.filter((r) => r.project_id === p.id);
  if (resps.length) {
    const ul = el("ul", "world-responses");
    for (const r of resps) {
      const item = el("li", `world-response stance-${r.stance}`);
      item.append(
        el("span", `badge badge-stance-${r.stance}`, r.stance),
        el("span", null, ` ${formatAsOf(r.date)}: ${r.summary} `)
      );
      item.append(sourceLine(r));
      ul.append(item);
    }
    li.append(ul);
  }
  li.append(sourceLine(p));
  return foldWorldRecord(li);
}

function intlStatementCard(c, hTag = "h3") {
  const li = el("li", "cba-card world-record");
  li.dataset.id = c.id;
  const co = state.companiesBySlug && state.companiesBySlug.get(c.company_slug);
  const head = el("header", "cba-head");
  head.append(
    el("span", "cba-kind", THEME_LABELS[c.theme] || c.theme),
    el(hTag, "cba-title", co ? co.name : c.company_slug),
    el("p", "cba-facts", formatAsOf(c.published_at || c.captured_at))
  );
  li.append(head, quoteBlock(c.statement, c.statement_lang || "en", c.statement_translation), sourceLine(c));
  return foldWorldRecord(li);
}

function intlRateCaseCard(rc, hTag = "h3") {
  const li = el("li", "cba-card world-record");
  li.dataset.id = rc.id;
  const head = el("header", "cba-head");
  head.append(
    el("span", "badge " + (RATE_CASE_BADGE_CLASS[rc.status] || ""), RATE_CASE_STATUS_LABELS[rc.status] || rc.status),
    el("span", "cba-kind", RATE_CASE_TYPE_LABELS[rc.case_type] || rc.case_type),
    ...[intlLevelChip(rc)].filter(Boolean),
    el(hTag, "cba-title", rc.title),
    el("p", "cba-facts", [intlPlace(rc), rc.regulator, rc.docket_number, rc.filed_date ? `filed ${formatAsOf(rc.filed_date)}` : null].filter(Boolean).join(" · "))
  );
  li.append(head, el("p", "cba-summary", rc.summary));
  if (rc.next_milestone) li.append(el("p", "rc-next", `Next: ${rc.next_milestone}`));
  li.append(sourceLine(rc));
  return foldWorldRecord(li);
}

function worldInstruments() {
  const d = state.intl;
  return [
    ...d.policies.map((p) => ({ kind: "policy", r: p, date: p.date || "" })),
    ...d.moratoriums.map((m) => ({ kind: "pause", r: m, date: m.enacted_date || m.effective_date || m.lifted_date || "" })),
    ...(d.rate_cases || []).map((rc) => ({ kind: "ratecase", r: rc, date: rc.filed_date || "" })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

function worldStatusOf(x) {
  const s = x.r.status;
  if (x.kind === "pause") return x.r.lifted_date || s === "failed" || effectiveStatus(x.r) === "expired" ? "ended" : s === "enacted" ? "in_effect" : s;
  if (x.kind === "ratecase") return s === "pending" ? "proposed" : s === "approved" ? "in_effect" : "ended";
  return s === "failed" ? "ended" : s;
}

function renderWorldInstruments() {
  const c = document.getElementById("world-country-filter")?.value || "";
  const pr = document.getElementById("world-principle-filter")?.value || "";
  const st = document.getElementById("world-status-filter")?.value || "";
  const all = worldInstruments();
  const rows = all
    .filter((x) => !c || x.r.country === c)
    .filter((x) => !pr || (x.kind === "policy" && (x.r.principles || []).includes(pr)))
    .filter((x) => !st || worldStatusOf(x) === st);
  const ol = document.getElementById("world-instrument-list");
  const card = { policy: intlPolicyCard, pause: intlPauseCard, ratecase: intlRateCaseCard };
  ol.replaceChildren(...rows.map((x) => card[x.kind](x.r)));
  if (!rows.length) ol.replaceChildren(el("li", "muted", "No records match the current filters."));
  const meta = document.getElementById("world-instruments-meta");
  if (meta) meta.textContent = `${rows.length} of ${all.length} records`;
}

function renderWorld() {
  const d = state.intl;
  if (!d) return;
  state.worldReady = true;
  const countries = d.countries.slice().sort((a, b) => countryName(a.code).localeCompare(countryName(b.code)));
  // Tile and sub-tab pill agree: countries only; the EU is a layer on top.
  const nCountries = countries.filter((c) => c.code in COUNTRY_NAMES).length;
  const stats = document.getElementById("world-stats");
  if (stats) {
    // A zero tile would assert a finding ("no pauses abroad") the curation
    // hasn't made; only populated counts get a tile.
    stats.innerHTML = [
      // One tile per subtab, with the subtab's own count, so a figure never
      // disagrees with the pill beside it. Countries only; the EU is a layer
      // on top. Rules include the pauses and rate cases the Rules pane lists.
      [nCountries, "Countries"],
      [worldInstruments().length, "Rules"],
      [d.projects.length, "Sites"],
    ]
      .filter(([v]) => v > 0)
      .map(([v, l]) => `<li class="rp-stat"><span class="rp-stat-value">${escapeHtml(String(v))}</span><span class="rp-stat-label">${escapeHtml(l)}</span></li>`)
      .join("");
  }
  setSubtabCount("world-countries-count", nCountries);
  setSubtabCount("world-instruments-count", worldInstruments().length);
  setSubtabCount("world-sites-count", d.projects.length);

  document.getElementById("world-error").hidden = true;
  const list = document.getElementById("world-country-list");
  const search = document.getElementById("world-search");
  if (!list.childElementCount) {
    for (const country of countries) {
      const link = el("a", "world-card-btn");
      link.href = `#country/${country.code}`;
      link.dataset.country = country.code;
      const total = Object.values(intlRecordsFor(country.code)).reduce((n, rows) => n + rows.length, 0);
      link.append(el("strong", null, countryName(country.code)), el("small", null, `${total} record${total === 1 ? "" : "s"}`));
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault();
        openCountry(country.code, { push: true });
      });
      const item = el("li", "world-card");
      item.append(link);
      list.append(item);
    }
    const filter = () => {
      const query = search.value.trim().toLowerCase();
      let matches = 0;
      for (const item of list.children) {
        const code = item.firstElementChild.dataset.country;
        item.hidden = !(`${countryName(code)} ${code}`).toLowerCase().includes(query);
        if (!item.hidden) matches++;
      }
      document.getElementById("world-search-status").textContent = query ? (matches ? `${matches} found` : "No matches") : "";
    };
    search.addEventListener("input", filter);
    filter();
  }
  const cSel = document.getElementById("world-country-filter");
  if (cSel && !cSel.dataset.populated) {
    for (const c of countries) cSel.append(new Option(countryName(c.code), c.code));
    const pSel = document.getElementById("world-principle-filter");
    const used = new Set(d.policies.flatMap((p) => p.principles || []));
    for (const k of POLICY_PRINCIPLES.filter((k) => used.has(k))) pSel.append(new Option(POLICY_PRINCIPLE_LABELS[k], k));
    for (const id of ["world-country-filter", "world-principle-filter", "world-status-filter"]) {
      document.getElementById(id).addEventListener("change", renderWorldInstruments);
    }
    cSel.dataset.populated = "1";
  }
  if (!state.pendingCountry && !state.openCountry) renderWorldPane(_activeSubtab.world);
  wireBtn("world-country-back", () => {
    // Opened from the list (we pushed an entry): Back returns to it, so the
    // history doesn't gain a duplicate #world. Deep-linked: close in place.
    if (state._countryPushed) history.back();
    else closeCountry({ push: false });
  });
  if (state.pendingCountry) {
    const code = state.pendingCountry;
    state.pendingCountry = null;
    // The reader may have left the tab while the payload loaded.
    if (state.activeView === "world") openCountry(code);
  }
  document.dispatchEvent(new CustomEvent("dcb:world-ready"));
}

function renderWorldPane(key) {
  // Company names and country data settle together before we cache site rows.
  if (!state.worldReady) return;
  if (key === "instruments") renderWorldInstruments();
  if (key === "sites") {
    const list = document.getElementById("world-site-list");
    if (!list.childElementCount) {
      list.replaceChildren(...state.intl.projects.map(p => intlSiteCard(p)));
      if (!list.childElementCount) list.append(el("li", "muted", "No sites recorded yet."));
    }
  }
}

// Frameworks → International, filtered to one principle.
function openWorldPrinciple(key) {
  closeCountry();
  activateView("world");
  setActiveSubtab("world", "instruments");
  // Same promise shape as activateView's world branch, registered after it,
  // so renderWorld has filled the select before we set it.
  Promise.all([loadInternationalData(), ensureCompanyData().catch(() => {})]).then(() => {
    const sel = document.getElementById("world-principle-filter");
    if (sel && [...sel.options].some((o) => o.value === key)) {
      sel.value = key;
      renderWorldInstruments();
    }
  });
}

// The country page: a panel inside #view-world (deep link #country/XX).
function openCountry(code, { push = false, focusId = null, refilter = false } = {}) {
  const d = state.intl;
  if (!d) {
    state.pendingCountry = code;
    state.pendingFocusId = focusId;
    return;
  }
  if (focusId == null && !refilter && state.pendingFocusId) focusId = state.pendingFocusId;
  state.pendingFocusId = null;
  const c = d.countries.find((x) => x.code === code);
  if (!c) return;
  const hash = `#country/${code}` + (focusId ? `/${encodeURIComponent(focusId)}` : "");
  const url = window.location.pathname + hash;
  if (push && !state._routing) history.pushState(null, "", url);
  // While routing, activateView has just rewritten the entry to #world;
  // put the country back (replace, never push).
  else if (window.location.hash !== hash) history.replaceState(null, "", url);
  const rs = intlRecordsFor(code);
  const body = document.getElementById("world-country-body");
  const parts = [el("h3", "acc-title world-country-name", countryName(code)), el("p", "muted", countWords(rs))];
  // Level filter (National / State or province / Local / EU-wide) for the
  // three record kinds that carry a level; only when a country has more than
  // one level, since a lone level filters nothing. A record a link points at
  // always shows, whatever the filter.
  const levelsPresent = [...new Set([...rs.policies, ...rs.moratoriums, ...rs.rateCases, ...rs.eu].map(intlLevel).filter(Boolean))];
  if (state.intlLevelCountry !== code) { state.intlLevel = ""; state.intlLevelCountry = code; }
  if (!levelsPresent.includes(state.intlLevel)) state.intlLevel = "";
  const keep = (r) => !state.intlLevel || intlLevel(r) === state.intlLevel || r.id === focusId;
  if (levelsPresent.length > 1) {
    const bar = el("div", "mor-toggle intl-level-filter");
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Filter records by level of government");
    for (const lv of ["", "national", "regional", "local", "supranational"]) {
      if (lv && !levelsPresent.includes(lv)) continue;
      const on = (state.intlLevel || "") === lv;
      const b = el("button", "mor-toggle-btn" + (on ? " is-active" : ""), lv ? INTL_LEVEL_LABELS[lv] : "All");
      b.type = "button";
      b.setAttribute("aria-pressed", String(on));
      b.addEventListener("click", () => {
        state.intlLevel = lv;
        openCountry(code, { refilter: true });
      });
      bar.append(b);
    }
    parts.push(bar);
  }
  // Every section renders, empty or not: "nothing recorded" is an answer,
  // and a missing heading reads as a coverage gap (spec: honest absence).
  const section = (title, items, render) => {
    parts.push(el("h4", "rp-subhead", title));
    if (!items.length) {
      parts.push(el("p", "muted", "Nothing recorded yet."));
      return;
    }
    const ol = el("ol", "world-records");
    ol.setAttribute("role", "list");
    // Card titles sit under this h4, so they drop to h5 here.
    ol.append(...items.map((r) => render(r, "h5")));
    parts.push(ol);
  };
  section("Rules and programmes", rs.policies.filter(keep), intlPolicyCard);
  section("Pauses", rs.moratoriums.filter(keep), intlPauseCard);
  section("Electricity rate cases", rs.rateCases.filter(keep), intlRateCaseCard);
  section("Sites", rs.projects, intlSiteCard);
  section("Company statements", rs.statements, intlStatementCard);
  if (EU_MEMBERS.includes(code)) section("EU rules that apply here", rs.eu.filter(keep), intlPolicyCard);
  // Background after the records: readers come for the rules and sites.
  if (c.summary || c.context?.length) {
    const ul = el("ul", "world-context");
    for (const f of c.context || []) {
      const li = el("li");
      // The curator's English sentence, then the source's own words (and a
      // labelled translation when they aren't English).
      li.append(el("p", "world-context-statement", f.statement));
      li.append(quoteBlock(f.verbatim, f.source_lang || "en", f.translation), sourceLine(f));
      ul.append(li);
    }
    const background = el("details");
    background.append(el("summary", null, "Background and sources"), el("p", null, c.summary), ul);
    parts.push(background);
  }
  if (c.regulators && c.regulators.length) {
    const p = el("p", "muted world-regulators");
    p.append("Regulators: ");
    c.regulators.forEach((r, i) => {
      const a = el("a", null, r.acronym ? `${r.name} (${r.acronym})` : r.name);
      a.href = String(r.url);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      p.append(a, i < c.regulators.length - 1 ? " · " : "");
    });
    parts.push(p);
  }
  if (c.field_evidence) { const sources = el("div"); sources.innerHTML = fieldEvidenceMarkup(c); parts.push(sources); }
  body.replaceChildren(...parts);
  document.getElementById("world-country").hidden = false;
  document.getElementById("world-panes").hidden = true;
  state.openCountry = code;
  state._countryPushed = push && !state._routing;
  if (refilter) return;
  // A record link lands on the record: open its fold, mark it, move focus.
  const target = focusId && body.querySelector(`[data-id="${CSS.escape(focusId)}"]`);
  if (target) {
    const fold = target.querySelector("details");
    if (fold) fold.open = true;
    target.classList.add("is-target");
    const head = target.querySelector("summary") || target;
    if (!head.hasAttribute("tabindex") && head === target) target.tabIndex = -1;
    head.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
    return;
  }
  document.getElementById("world-country-back")?.focus({ preventScroll: true });
  document.getElementById("world-country").scrollIntoView({ block: "start" });
}

function closeCountry({ push = false, restoreFocus = true } = {}) {
  const panel = document.getElementById("world-country");
  state.pendingCountry = null;
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  document.getElementById("world-panes").hidden = false;
  if (restoreFocus) document.querySelector(`#world-country-list [data-country="${state.openCountry}"]`)?.focus({ preventScroll: true });
  state.openCountry = null;
  if (state.activeView === "world" && !state._routing) {
    const url = window.location.pathname + "#world";
    if (push) history.pushState(null, "", url);
    else history.replaceState(null, "", url);
  }
}


// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

function escapeHtml(s) {
  if (s == null) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(s) {
  return escapeHtml(s);
}

function showToast(message, ms = 2400) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("visible"), ms);
}

// Expose a tiny API for tests / debugging without polluting the global
// namespace at first paint. The Explorer view also exposes window.__dcb.
window.__dcb_ready = new Promise((resolve) => {
  document.addEventListener("dcb:explorer-ready", () => resolve(window.__dcb), {
    once: true,
  });
});

// Surface canonical vocabularies for the parity test that compares to
// schema.py.
window.__DCB_CONST = {
  THEMES,
  THEME_LABELS,
  COMPANY_SLUGS,
  STANCE_LABELS,
  CONSTITUENCY_LABELS,
  STATUS_LABELS,
  DELIVERED_STATUSES,
  DELIVERED_LABELS,
  RATEPAYER_STATUSES,
  RATEPAYER_LABELS,
};

// Resolve a second readiness promise once the Ratepayer view has rendered, so
// e2e tests can await it the same way they await the Explorer.
window.__dcb_ratepayer_ready = new Promise((resolve) => {
  document.addEventListener(
    "dcb:ratepayer-ready",
    () => resolve({ state, ratepayerAssessedProjects, ratepayerSignatories }),
    { once: true }
  );
});

// Explore shares canonical records with the specialist directories. Downloads
// begin only after a search, place selection, comparison or Updates visit.
const civic = { shards: new Map(), pending: null, records: [], failures: [], serial: 0, limit: 40, selected: [], params: new URLSearchParams() };
const CIVIC_FILES = ['companies', 'projects', 'policies', 'moratoriums', 'tariffs', 'rate_cases', 'international', 'elections'];
const CIVIC_LABELS = { project: 'Site', policy: 'Policy', agreement: 'Agreement', moratorium: 'Moratorium', tariff: 'Tariff', rate_case: 'Rate case', company: 'Company', election: 'Election' };
const civicLabel = (value) => String(value || 'Not recorded').replaceAll('_', ' ');
function civicLink(text, href) {
  const a = el('a', '', text); a.href = href; return a;
}
function civicHref(r) {
  return r.kind === 'election' ? `#elections/${r.id}` : recordHref(r.kind === 'agreement' ? 'policy' : r.kind, r.id);
}
function civicNormalize() {
  const records = [];
  function add(kind, items, international = false) {
    for (const raw of items || []) {
      const actualKind = kind === 'policy' && raw.instrument === 'benefit_agreement' ? 'agreement' : kind;
      const country = raw.country || (international ? 'EU' : 'US');
      const region = raw.state_code || raw.state || raw.subdivision || '';
      const source = raw.source_url || raw.dedicated_page_url || raw.result?.evidence?.source_url || '';
      const title = raw.title || raw.name || raw.tariff_name || [raw.jurisdiction, raw.office].filter(Boolean).join(' · ') || raw.jurisdiction;
      const r = { kind: actualKind, id: raw.id || raw.slug, country, region, source, title,
        status: raw.lifted_date ? 'Lifted' : effectiveStatus(raw) === 'expired' ? 'Expired' : raw.status || raw.result?.status || '',
        place: [raw.city || raw.jurisdiction || raw.locality, STATE_NAMES[region] || region, country !== 'US' ? country : ''].filter(Boolean).join(' · '),
        date: raw.effective_date || raw.decided_date || raw.decision_date || raw.enacted_date || raw.date || raw.election_date || '', raw };
      r.key = `${r.kind}:${r.id}`;
      r.search = `${title} ${r.place} ${civicPlaceName(country)} ${STATE_NAMES[region] || ''} ${JSON.stringify(raw)}`.toLocaleLowerCase();
      records.push(r);
    }
  }
  for (const [file, kind] of [['companies','company'],['projects','project'],['policies','policy'],['moratoriums','moratorium'],['tariffs','tariff'],['rate_cases','rate_case']]) add(kind, civic.shards.get(file)?.[file]);
  const abroad = civic.shards.get('international') || {};
  for (const [key, kind] of [['projects','project'],['policies','policy'],['moratoriums','moratorium'],['rate_cases','rate_case']]) add(kind, abroad[key], true);
  const elections = civic.shards.get('elections') || {};
  add('election', [...(elections.races || []), ...(elections.measures || [])]);
  civic.records = records;
}
async function civicLoad() {
  if (!civic.pending) civic.pending = (async () => {
    const missing = CIVIC_FILES.filter(file => !civic.shards.has(file));
    await Promise.all(missing.map(async file => {
      try { civic.shards.set(file, await fetchJson(`data/${file}.json`)); }
      catch (error) { console.warn(`Search: ${file} unavailable`, error); }
    }));
    civic.failures = CIVIC_FILES.filter(file => !civic.shards.has(file));
    civicNormalize();
  })().finally(() => { civic.pending = null; });
  await civic.pending;
}
function civicReadParams() {
  const p = new URLSearchParams(location.search);
  civic.params = new URLSearchParams();
  for (const key of ['find', 'kind', 'place', 'browse']) if (p.has(key)) civic.params.set(key, p.get(key));
  document.getElementById('civic-query').value = p.get('find') || '';
  document.getElementById('civic-kind').value = p.get('kind') || '';
  civic.limit = 40;
}
function civicWriteSearch() {
  const q = civic.params.toString();
  history.replaceState(history.state, '', location.pathname + (q ? `?${q}` : '') + '#overview');
}
function civicPlaceName(code) {
  if (code.includes('/')) { const [region, ...local] = code.split('/'); return `${local.join('/')} · ${civicPlaceName(region)}`; }
  if (code.startsWith('US-')) return STATE_NAMES[code.slice(3)] || code;
  try { return new Intl.DisplayNames(['en'], {type: 'region'}).of(code); } catch { return code; }
}
function civicPlaceRecords(code, r) {
  if (code.includes('/')) { const [region, ...local] = code.split('/'); return civicPlaceRecords(region, r) && [r.raw.city, r.raw.jurisdiction, r.raw.locality].includes(local.join('/')); }
  return code.startsWith('US-') ? r.country === 'US' && r.region === code.slice(3) : r.country === code;
}
function civicPlaceCode(r) {
  if (r.country !== 'US') return r.country;
  if (r.region === 'XX') return '';
  return STATE_NAMES[r.region] ? `US-${r.region}` : 'US';
}
async function civicRenderSearch() {
  const serial = ++civic.serial;
  const active = civic.params.toString() !== '';
  document.getElementById('civic-home-content').hidden = active;
  document.getElementById('civic-search-panel').hidden = !active;
  if (!active) return;
  const status = document.getElementById('civic-search-status');
  status.textContent = 'Loading records…';
  await civicLoad();
  if (serial !== civic.serial || state.activeView !== 'overview') return;
  const query = (civic.params.get('find') || '').trim().toLocaleLowerCase();
  const terms = query.split(/\s+/).filter(Boolean);
  const kind = civic.params.get('kind');
  const place = civic.params.get('place');
  const browsePlaces = civic.params.get('browse') === 'places';
  const matching = civic.records.filter(r => (!kind || r.kind === kind) && (!place || civicPlaceRecords(place, r)) && terms.every(t => r.search.includes(t)));
  const places = [...new Set(civic.records.filter(r => r.kind !== 'company').map(civicPlaceCode))].filter(Boolean).sort((a,b) => civicPlaceName(a).localeCompare(civicPlaceName(b)));
  if (query) {
    for (const r of civic.records) {
      const locality = r.raw.city || (['city', 'county', 'municipal', 'local'].includes(r.raw.jurisdiction_type || r.raw.scope) ? r.raw.jurisdiction : '');
      const region = civicPlaceCode(r);
      if (!region || (r.country === 'US' && region === 'US') || !locality || !locality.toLocaleLowerCase().includes(query)) continue;
      const key = `${region}/${locality}`;
      if (!places.includes(key)) places.push(key);
    }
  }
  document.getElementById('civic-places').replaceChildren(...(!place && (browsePlaces || query) ? places.filter(code => browsePlaces || civicPlaceName(code).toLocaleLowerCase().includes(query)).map(code => {
    const li = el('li'); li.append(civicLink(civicPlaceName(code), `?place=${encodeURIComponent(code)}#overview`)); return li;
  }) : []));
  const heading = document.getElementById('civic-place-heading');
  heading.hidden = !place && !browsePlaces;
  heading.textContent = place ? civicPlaceName(place) : 'Places';
  const scope = document.getElementById('civic-place-scope');
  scope.hidden = !place;
  scope.textContent = 'Recorded here. Jurisdiction and utility coverage vary by record.';
  const shown = browsePlaces && !query && !kind && !place ? [] : matching;
  document.getElementById('civic-results').replaceChildren(...shown.slice(0, civic.limit).map(civicResult));
  status.textContent = `${browsePlaces && !shown.length ? `${places.length} places` : `${matching.length} records`}${civic.failures.length ? ` · Unavailable: ${civic.failures.join(', ')}` : ''}`;
  document.getElementById('civic-retry').hidden = !civic.failures.length;
  document.getElementById('civic-more').hidden = shown.length <= civic.limit;
}
function civicResult(r) {
  const li = el('li', 'civic-result');
  const h = el('h3'); h.append(civicLink(r.title, civicHref(r)));
  li.append(h, el('div', 'civic-result-meta', [CIVIC_LABELS[r.kind], r.place, r.status && civicLabel(r.status)].filter(Boolean).join(' · ')));
  if (r.date) li.append(el('div', 'civic-result-meta', `${r.raw.effective_date ? 'Effective' : r.raw.decided_date || r.raw.decision_date ? 'Decision' : r.raw.enacted_date ? 'Enacted' : r.raw.election_date ? 'Election' : 'Dated'} · ${r.date}`));
  if (r.raw.next_milestone) li.append(el('p', '', r.raw.next_milestone + (r.raw.next_milestone_date ? ` · ${r.raw.next_milestone_date}` : ' · No date announced.')));
  const actions = el('div', 'civic-result-actions');
  if (r.source) actions.append(civicLink('Source', r.source));
  if (['agreement', 'tariff'].includes(r.kind)) {
    const label = el('label'); const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = civic.selected.includes(r.key);
    checkbox.setAttribute('aria-label', `Compare ${r.title}`);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked && (civic.selected.length >= 3 || civic.selected.some(key => !key.startsWith(`${r.kind}:`)))) {
        checkbox.checked = false; document.getElementById('civic-search-status').textContent = 'Choose up to three agreements or up to three tariffs.'; return;
      }
      civic.selected = checkbox.checked ? [...civic.selected, r.key] : civic.selected.filter(key => key !== r.key);
      civicTray();
    });
    label.append(checkbox, document.createTextNode('Compare')); actions.append(label);
  }
  li.append(actions); return li;
}
function civicTray() {
  const tray = document.getElementById('civic-compare-tray'); tray.hidden = !civic.selected.length;
  document.getElementById('civic-compare-count').textContent = `${civic.selected.length} selected`;
  tray.querySelector('a').href = `?records=${encodeURIComponent(civic.selected.join(','))}#benefits/compare`;
}
function civicComparisonUrl() {
  history.replaceState(null, '', `${location.pathname}${civic.selected.length ? `?records=${encodeURIComponent(civic.selected.join(','))}` : ''}#benefits/compare`);
}
async function civicRenderCompare() {
  const serial = ++civic.serial;
  const p = new URLSearchParams(location.search);
  if (p.has('records')) civic.selected = [...new Set(p.get('records').split(','))].filter(key => /^(agreement|tariff):[a-z0-9-]+$/.test(key)).slice(0,3);
  const status = document.getElementById('civic-compare-status'); status.textContent = 'Loading records…';
  await civicLoad();
  if (serial !== civic.serial || !compareActive()) return;
  const firstKind = civic.selected[0]?.split(':')[0];
  civic.selected = civic.selected.filter(key => key.startsWith(`${firstKind}:`));
  const records = civic.selected.map(key => civic.records.find(r => r.key === key)).filter(Boolean);
  const kind = firstKind || document.getElementById('civic-compare-kind').value;
  document.getElementById('civic-compare-kind').value = kind;
  document.getElementById('civic-choose').href = `?kind=${kind}#overview`;
  status.textContent = records.length ? `${records.length} selected${records.length !== civic.selected.length ? ' · Some records unavailable.' : ''}` : 'Choose two or three agreements or tariffs.';
  if (civic.failures.length) status.textContent += ` · Unavailable: ${civic.failures.join(', ')}. Reload to retry.`;
  const fields = kind === 'tariff' ? ['Status', 'Jurisdiction', 'Threshold'] : ['Status', 'Jurisdiction', 'Terms'];
  // A shared field order makes missing terms visible, without scoring them.
  if (kind === 'tariff') {
    fields.splice(3, fields.length, ...new Set(records.flatMap(r => Object.keys(r.raw.parameters || {}))));
  }
  document.getElementById('civic-compare-grid').replaceChildren(...records.map(r => {
    const card = el('article', 'civic-compare-card'); const h = el('h3'); h.append(civicLink(r.title, civicHref(r))); card.append(h);
    const dl = el('dl');
    for (const field of fields) {
      dl.append(el('dt', '', TARIFF_PARAMETER_LABELS[field] || civicLabel(field)));
      const dd = el('dd');
      if (field === 'Status') dd.textContent = civicLabel(r.status);
      else if (field === 'Jurisdiction') dd.textContent = r.place || 'Not recorded';
      else if (field === 'Threshold') dd.textContent = r.raw.min_load_mw != null ? `${r.raw.min_load_mw} MW` : 'Not recorded';
      else if (field === 'Terms') {
        const terms = r.raw.key_terms || [];
        if (terms.length) { const ul = el('ul'); terms.forEach(term => ul.append(el('li', '', term))); dd.append(ul); } else dd.textContent = 'Not recorded';
      } else {
        const term = r.raw.parameters?.[field];
        dd.textContent = term ? [civicLabel(term.status), term.detail || term.verbatim].filter(Boolean).join(' · ') : 'Not recorded';
        if (term?.source_url) dd.append(document.createTextNode(' '), civicLink('Source', term.source_url));
      }
      dl.append(dd);
    }
    card.append(dl); if (r.source) card.append(civicLink('Source', r.source));
    const remove = el('button', 'btn-link', 'Remove'); remove.type = 'button'; remove.setAttribute('aria-label', `Remove ${r.title}`);
    remove.addEventListener('click', () => { civic.selected = civic.selected.filter(key => key !== r.key); civicComparisonUrl(); civicRenderCompare(); }); card.append(remove); return card;
  }));
  civicComparisonUrl(); civicTray();
}
async function civicRenderUpdates() {
  const serial = ++civic.serial;
  const status = document.getElementById('civic-updates-status'); status.textContent = 'Loading updates…';
  const results = await Promise.allSettled([fetchJson('data/changes.json'), fetchJson('data/actions.json')]);
  if (serial !== civic.serial || state.activeView !== 'updates') return;
  const changes = results[0].status === 'fulfilled' ? results[0].value : null;
  const actions = results[1].status === 'fulfilled' ? results[1].value.actions || [] : [];
  const mode = document.getElementById('civic-update-kind').value;
  const entries = [...(mode !== 'action' ? (changes?.changes || []).map(c => ({...c, recordChange: true})) : []), ...(mode !== 'record' ? actions : [])].sort((a,b) => b.date.localeCompare(a.date));
  document.getElementById('civic-updates').replaceChildren(...entries.slice(0, civic.updateLimit || 40).map(item => {
    const li = el('li', 'civic-result');
    li.append(el('div', 'civic-result-meta', `${item.recordChange ? 'Tracker updated' : item.date_kind === 'observed' ? 'First observed' : 'Event date'} · ${item.date}`));
    const h = el('h3');
    if (item.href) h.append(civicLink(item.title, item.href));
    else { const button = el('button', 'btn-link', item.title); button.type = 'button'; button.addEventListener('click', () => openHomeTarget(item.target)); h.append(button); }
    li.append(h);
    if (item.fields) li.append(el('p', '', item.action === 'added' ? 'Added.' : item.action === 'removed' ? 'Removed.' : `Changed: ${item.fields.map(civicLabel).join(', ')}`));
    if (item.source_url) li.append(civicLink('Source', item.source_url));
    return li;
  }));
  document.getElementById('civic-updates-more').hidden = entries.length <= (civic.updateLimit || 40);
  status.textContent = `${entries.length} updates${changes ? ` · Record history since ${changes.since}.` : ' · Record history unavailable. Reload to retry.'}${results[1].status === 'rejected' ? ' Dated actions unavailable.' : ''}`;
}
function wireCivic() {
  let timer;
  document.getElementById('civic-search').addEventListener('submit', event => { event.preventDefault(); clearTimeout(timer); search(); });
  function search() {
    if (state.activeView !== 'overview') return;
    const value = document.getElementById('civic-query').value.trim();
    if (value) civic.params.set('find', value); else civic.params.delete('find');
    civic.limit = 40; civicWriteSearch(); civicRenderSearch();
  }
  document.getElementById('civic-query').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 180); });
  document.getElementById('civic-kind').addEventListener('change', event => { if (event.target.value) civic.params.set('kind', event.target.value); else civic.params.delete('kind'); civic.limit = 40; civicWriteSearch(); civicRenderSearch(); });
  document.getElementById('civic-reset').addEventListener('click', () => { civic.params = new URLSearchParams(); document.getElementById('civic-query').value = ''; document.getElementById('civic-kind').value = ''; civicWriteSearch(); civicRenderSearch(); });
  document.getElementById('civic-more').addEventListener('click', () => { civic.limit += 40; civicRenderSearch(); });
  document.getElementById('civic-retry').addEventListener('click', civicRenderSearch);
  document.getElementById('civic-compare-kind').addEventListener('change', event => { civic.selected = []; civicComparisonUrl(); civicRenderCompare(); });
  const clear = () => { civic.selected = []; civicTray(); if (compareActive()) { civicComparisonUrl(); civicRenderCompare(); } else civicRenderSearch(); };
  document.getElementById('civic-compare-clear').addEventListener('click', clear);
  document.getElementById('civic-tray-clear').addEventListener('click', clear);
  document.getElementById('civic-update-kind').addEventListener('change', () => { civic.updateLimit = 40; civicRenderUpdates(); });
  document.getElementById('civic-updates-more').addEventListener('click', () => { civic.updateLimit = (civic.updateLimit || 40) + 40; civicRenderUpdates(); });
  // Same-document links use the existing router, including query-only changes.
  document.addEventListener('click', event => {
    const a = event.target.closest?.('a');
    if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    if (!a.closest('.directory-menu, .civic-presets, #civic-search-panel, #civic-compare-tray, #subpane-ben-compare, #ben-plans, #view-updates, .home-feed')) return;
    event.preventDefault(); a.closest('details.directory-menu')?.removeAttribute('open'); history.pushState(null, '', url); routeFromLocation(); window.scrollTo(0, 0);
  });
}
