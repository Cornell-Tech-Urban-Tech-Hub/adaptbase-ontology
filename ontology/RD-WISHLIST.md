# Ontology R&D wishlist

Ideas for improving and expanding the ontology that are **not yet decided or scheduled**.
Each one is something to read, compare against, borrow from, or try. Anthony Townsend
collected the first eight; they were logged here on 2026-11-30.

How this file relates to the other lists:

- **This file** holds ideas that still need research. Nothing here is a commitment.
- **`README.md` § Future ontology improvements** holds changes we already intend to make.
  When an idea here turns into a concrete change, move it there.
- **`ontology/decisions-log.md`** records the decision once one is taken.
- In adaptbase-core, `_planning/to-do/ONTOLOGY-RD-WISHLIST.md` points here and lists what
  each idea would mean for the pipeline, the graph and the sites.

Each entry says what the thing is, why it might matter, what we already know, a first
step, and what stands in the way (usually a license). "Checked" lines say what was
actually read on the date given, so nobody mistakes a summary for a review.

## At a glance

| # | Idea | Kind | License as far as we know | First step |
|---|---|---|---|---|
| 1 | Climate Bonds Resilience Taxonomy | Outside taxonomy | Restrictive (found personal-use only on 2026-10-06) | Re-read the terms; use privately as a completeness check |
| 2 | Climate Resilience Game Changers | Outside list, possible lens | US federal publication | Match its 28 items to our solution concepts |
| 3 | Probable Futures' ontology | A fork of ours | Theirs; built on our CC BY 4.0 release | Review their 7 added types and 30 added relationships |
| 4 | Transition Element Framework | Outside framework | Non-commercial (CC BY-NC) | Decide the parked Adaptation Element crosswalk first |
| 5 | Tokyo resilience bond | Modeling test case | Public facts | Draw it as a sample graph in v1.11 |
| 6 | Climate Risk Commons | Outside data and specs | Data CC BY-NC 4.0, software AGPL-3.0 | Compare its hazard variables with our hazard list |
| 7 | University of Miami Resilience Finance Lab knowledge graph | Peer knowledge graph | Not stated; not yet launched | Re-check at launch; read their repository's categories now |
| 8 | Formal ontology toolchain (open-ontologies, Protégé) | Tooling | MIT (open-ontologies) | Open our OWL export in both and record what breaks |
| 9 | HAPIE tool: what a plan's actions delivered and whether they worked | Outside framework, modeling proposals | Not stated in the report or the tool | Choices on the sample-graph page (drawn 2026-12-12) |

Three themes run through the list. **Finance** (1, 5, 7): how resilience money is
classified, certified and traced to what it paid for. **Outside frameworks as crosswalks
or lenses** (1, 2, 4): other people's lists of what counts as a resilience measure.
**Hazard and risk data** (3, 6): tying our hazards to measured climate variables. Item 8
is the tooling that would make the crosswalks and the forks manageable.

---

## 1. Climate Bonds Resilience Taxonomy

<https://www.climatebonds.net/expertise/resilience-finance>

**What it is.** The Climate Bonds Initiative is the body that certifies green bonds. Its
Resilience Taxonomy (CBRT) is a list of investments that count as building climate
resilience, with screening criteria for each (tests an investment must pass). It is the
rulebook behind "certified resilience bonds" such as Tokyo's (item 5). An interim
version came out in September 2024; the methodology document was updated in May 2026.
The list itself is published as an Excel file ("CBRT v1").

**How it is built.** Seven themes (Resilient Agrifood Systems, Cities & Settlements,
Health Systems, Industry & Commerce, Infrastructure, Natural Systems, Social Systems),
each divided into sectors, subsectors and investments. Every investment is tied to the
specific climate hazards it addresses. Each is also classed as *adapted* (it makes
itself resilient) or *enabling* (it makes something else resilient), and as a whole
*activity* or a *measure* inside one, which decides how much of the cost counts.

**Why it matters to us.** It is the closest thing to a market standard for what a
resilience investment is. A crosswalk from our solution concepts to it would let a
reader ask "which of this city's actions could a resilience bond pay for?"

**What we already know.**
- The review of 2026-10-06 found its license allows personal use only. Decision taken
  then: **no CBRT content enters this repo**, the crosswalk was dropped, and
  adaptbase-core may read it privately to find missing concepts
  (`ontology/review/FABLE-ONTOLOGY-REVIEW-2026-10-06.md`).
- `Action.resilience_contribution` (`adapted` / `enabling`, Decision 49) covers the
  same split but was taken from the EU Taxonomy, so it carries no restriction.

**Open questions.**
- Is the license still personal-use only after the May 2026 update? If so, is it worth
  asking Climate Bonds for permission to publish a crosswalk by id?
- Their split has four cells (adapted or enabling, activity or measure). Ours has two
  values. Do we need the activity / measure half, which decides eligible cost?
- Should a certified bond be able to say which standard certified it? (See item 5.)

**First step.** Re-read the terms of use. Then run the private completeness check the
October decision already allows: every CBRT investment should have one of our solution
concepts or a plain reason why not, the same test we apply with the Weitz taxonomy.

*Checked 2026-11-30:* the landing page and the methodology PDF (37 pages). The terms of
use page was not re-read; the license line above is the October finding.

---

## 2. Climate Resilience Game Changers Assessment

<https://bidenwhitehouse.archives.gov/wp-content/uploads/2024/07/Climate-Resilience-Game-Changers-Assessment.pdf>

**What it is.** A 31-page White House assessment from July 2024, written by an
interagency working group (17 departments and agencies, co-chaired by the Climate
Policy Office, the Office of Science and Technology Policy and the Council on
Environmental Quality). It names 28 "game changers": solutions that could change how
well the United States copes with climate impacts if they were widely used.

**Its definition.** A game changer is a practice, method, technology, or institutional,
financial or governance structure that (1) was identified, prototyped, developed or
much improved in the last ten years, (2) is not yet widely adopted, and (3) would
substantially advance national resilience goals if it were. Each is labeled as one or
more of three kinds: management practices and methodologies; technologies;
institutional, financial and governance structures.

**The 28, by group** (read from the PDF's text; check the grouping against Figure 1
before relying on it):

- *Cross-cutting:* Cross-Sectoral Integration; Innovation Pipelines; Actionable Climate
  Data and Information; Next-Generation Sensors, Analytics, and Forecasting; Elevation
  of Indigenous Knowledge; Hazard-Resistant Materials; Climate-Informed Designs;
  De-Risking Mechanisms; Standardized Metrics and Measurement Tools. The figure sorts
  these under four bands: Nature-Based Solutions, Information and Tools,
  Infrastructure, Financing.
- *Industry and Commerce:* Climate-Informed Scenario Modeling and Supplier Tracking.
- *Buildings:* Low-Cost Retrofits; Modern Building Codes and Standards.
- *Transportation:* Grid-Integrated Charging; Cool Pavements, Bus Shelters, and Transit
  Systems.
- *Energy:* Smart Grids and Virtual Power Plants; Community-Integrated Microgrids;
  Mobile and Long-Duration Energy Storage; Reconductoring.
- *Agricultural Production:* Precision and Regenerative Agriculture; Advanced
  Agricultural Biotechnologies.
- *Natural Systems:* Detection and Control of Harmful Invasive Species; Ecosystem
  Management Technologies.
- *Water:* Smart Water Infrastructure; Enhanced Aquifer Recharge; Advanced Desalination
  and Water Recycling.
- *Health:* Early-Warning Systems for Vector-Borne Diseases; Resilience Hubs;
  Climate-Integrated Health Records.

It also applies seven principles from the National Climate Resilience Framework as a
lens: proactive, whole-system, equitable and just, people-centered, collaborative and
inclusive, durable, multi-benefit.

**Two ways to use it.**
- *In the ontology:* a crosswalk from the 28 to our solution concepts, so a Solution
  can be marked as a game changer. The definition also suggests a property we may lack:
  how new and how widely adopted a solution is.
- *In the report generator (adaptbase-core):* a lens for a city report. "Which of the
  28 does this city's plan use, which not, and what did it choose instead?" That is an
  assessment a reader can understand without knowing our vocabulary.

**Open questions.** Several items are very broad ("Innovation Pipelines") and will not
map to one concept. The list is US-centered and from 2024; is it still a fair yardstick
for a city elsewhere? Is the lens a fixed list, or the three-part definition applied to
our own data (new, rarely adopted, high effect)?

**First step.** Match the 28 to solution concepts by hand, then count how many Actions
in the graph use each. If most have a handful of Actions or none, the lens will read as
a list of absences and is a weaker report section than it sounds.

*Checked 2026-11-30:* the PDF, pages 1–9 in full and the section headings after that.

---

## 3. Probable Futures' ontology

<https://claude.ai/artifact/DVWE8hLwm95wBtsNucLYWU> (their design page; shared with us)

**What it is.** Probable Futures is building a knowledge-graph library about adaptation
aimed at businesses. Their design proposal, "Adaptation Ontology" v2 (16 November
2026), **adopts our ontology v1.7 as its base** and adds to it. It is the first outside
fork we know of.

**What they added.**
- *7 entity types* to our 23: Climate indicator, Threshold, Impact, Event, Standard,
  Value, Opportunity.
- *30 relationships* to our 75, among them PROTECTS, BUILT_TO, TRANSFERS, CAUSES,
  CASCADES_TO and APPLIES_TO. Three are computed by code, not read from text:
  Threshold DEFINED_ON Climate indicator, Climate indicator MEASURES Hazard, Impact
  THREATENS Value.
- *Vocabulary terms:* 4 hazards (and a roll-up of every hazard to one of their own 19;
  26 of ours have no equivalent of theirs), 41 urban systems, mostly for businesses
  (building services, production assets, farming), 6 population groups, 6 stakeholder
  types (insurer, lender, regulator among them), 30 climate indicators, 13 values.
- *Changes to ours:* money keeps its stated currency with no conversion (they cite our
  own deferred fix, review item C-7); Solution keeps their fields for scale, approach,
  regret level, cost band and asset lifetime; a few more values for evidence level,
  outcome type and barrier type; one of our types is dropped (the page summary names
  it "Method"; confirm which).

**Why it matters to us.** What a careful outside reader had to add is a list of what
they found missing. Several additions match things we have already deferred: their
Event is our `HazardEvent` (review P-2); their currency rule is C-7; their Standard is
what the Tokyo bond needs (item 5) and what building codes need; their Climate
indicator and Threshold are the measured side of a Hazard, which adaptbase-core's
Probable Futures hazard data plan keeps in a separate table.

**Open questions.**
- For each addition: adopt it upstream, leave it as their extension, or decline it?
- They pinned v1.7 and we are at v1.11. How do forks stay compatible? An extension
  mechanism (a base ontology plus named profiles) would be the durable answer; item 8
  has the tooling.
- Their business-facing urban systems: are those UrbanSystem terms, or a sign that
  "urban" is too narrow a name for that type?

**First step.** Go through the 7 types and 30 relationships one by one with a verdict
for each, and send them the v1.8 to v1.11 changes they have not seen.

*Checked 2026-11-30:* a summary of the page only (it is shared from another
organization, so the full text was not read). Read the page itself before the review.

---

## 4. Transition Element Framework

<https://www.transitionelements.org/4-whitepapers/whitepaper-standardising-climate-mitigation/>

**What it is.** ClimateView's framework for **mitigation** (cutting emissions), built
with Swedish agencies and several cities and regions. It turns each mitigation option
in the IPCC reports into a "Transition Element": a small data model with one *activity
shift* at its core (for example, trips moving from car to bicycle) and a chain of
logic around it. There are more than 100 elements, arranged by sector (transport,
industry, agriculture, energy, other) in a "periodic table", and each is written as a
machine-readable YAML file.

**Its chain of logic.** Interventions (direct, indirect, enabling) change attributes of
a place (cycle parking, traffic safety), which change behavior, which produces the
activity shift, which produces outcomes: carbon cut, plus co-benefits.

**The adaptation version.** ClimateView and Mott MacDonald published an **Adaptation
Element Framework** (<https://adaptationelements.org/>, version 5, October 2026): 39
"resilience shifts", each a move from a less resilient state to a more resilient one
with one indicator, on a grid of 8 hazards by 5 shift types.

**What we already know** (this is the earlier conversation):
- We compared the Adaptation Element Framework with our ontology on 2026-11-14. It is
  a list of target states, not a graph schema: no plans, actions, places, actors,
  money or evidence. It sits between ResilienceGoal and Solution, a layer we lack.
- A draft crosswalk of all 271 solution concepts to its 39 elements is in
  adaptbase-core at `pipeline_reports/aef_crosswalk/20261116/` (core pull request
  #681). 180 concepts deliver an element; 16 groups of its examples have no concept of
  ours. One model reader, a second reading of 76 calls, no review by a person.
- Anthony chose to keep the crosswalk in core until the framework is adopted as a
  vocabulary here.

**What "integrate" could mean.**
- Adopt the resilience shifts as a vocabulary, giving us the missing layer between
  goals and solutions, and their shift indicators ("share of X meeting a standard") as
  ready-made Indicator definitions.
- Borrow the chain of logic as a check on ours: intervention, attribute, behavior,
  shift, outcome against our Action, Solution, Mechanism, Outcome.
- Link adaptation Actions to mitigation Transition Elements, as a sourced way to state
  an Action's mitigation co-benefit.

**What stands in the way.** The license. The white paper is CC BY-NC-ND 4.0 and the
mitigation data repository CC BY-NC-SA 4.0 (non-commercial). The adaptation site
stated no author and no license when we read it. Our ontology is CC BY 4.0, so their
content cannot be copied in without their agreement.

**First step.** Decide the parked question: adopt the adaptation elements as a
vocabulary or not. The follow-ups are already listed in the crosswalk folder's README
(second reading of the other 171 concepts; the 16 gaps as concept candidates; a
re-check when version 6 or a license appears).

*Checked 2026-11-30:* the white paper page and PDF (64 pages, skimmed for the model
and the license). The adaptation facts are from the 2026-11-14 reading.

---

## 5. Tokyo resilience bond: can we model it?

**The case** (from Anthony's note, citing the Climate Bonds Initiative; not checked
against a primary source). The Tokyo Metropolitan Government is issuing a €400 million
(about US$449 million) five-year resilience bond, its second certified under the
Climate Bonds Resilience Taxonomy. Its first, in 2025, was €300 million and seven times
oversubscribed. The new bond pays for parts of the Tokyo Resilience Project, including
sewer upgrades and flood-proofing at water reclamation centers and pumping stations.

**A first answer from the v1.11 schema.** Most of it fits:

| Fact | Where it goes today |
|---|---|
| The bond | a `FinancialInstrument` node (`issuance_year`, `maturity_year`, `loan_term_years`) |
| Issued by Tokyo | `FinancialInstrument ISSUED_BY Stakeholder` |
| Money drawn for a project | a `FundingAllocation` (`amount`, `currency`) that `USES_INSTRUMENT` the bond and `FUNDS` a `CapitalProject` or `Action` |
| Sewer upgrades, flood-proofing | `CapitalProject` / `Action` nodes, specified by a `Plan` (the Tokyo Resilience Project) |
| What they protect against | the Actions' `ADDRESSES Hazard` edges |

**What does not fit.**
1. **Currency.** `FinancialInstrument.principal_amount_usd` is dollars only; this bond
   is in euros. Already on the deferred list (review C-7: `_usd` fields become amount
   plus currency). This case is a reason to do it.
2. **Certification.** Nothing says "certified under standard X". We have no Standard
   type and no certification property. Probable Futures added a Standard type (item 3).
3. **Kind of bond.** `instrument_type` has `green_bond` but no resilience bond, and no
   separate field for a label (green, resilience, sustainability) as distinct from the
   legal form (general obligation, revenue).
4. **Proceeds stated by category, not project.** If the bond framework gives only
   "X for sewers, Y for flood-proofing", there is no project for a `FundingAllocation`
   to fund. `FundingTotal` holds a purpose-level amount, but it has no
   `USES_INSTRUMENT` edge to the bond.
5. **A series.** Nothing links the 2025 bond to the 2026 one.
6. **Market facts.** "Seven times oversubscribed" has no home. Probably out of scope;
   worth saying so on purpose.

**Why it matters.** Certified resilience bonds are a growing way to pay for adaptation,
and each comes with a published framework that names what the money is for: a rare
source that ties money to measures. If we can model one, we can model the class.

**First step.** Draw the Tokyo bond as a sample graph three ways (no change; currency
fix only; currency plus a Standard type and a bond label) from the bond's own framework
document and Tokyo's investor pages, and see which questions each version can answer.

---

## 6. Climate Risk Commons

<https://climateriskcommons.org/> (<https://riskthinking.org/> redirects to it)

**What it is.** An open standard and toolkit for measuring *physical climate risk*: how
much damage flood, heat, wildfire or drought could do to a given asset. It is run by
the RiskThinking Foundation, a non-profit; the company RiskThinking.AI contributed the
standard and sells the commercial data. It is not a knowledge graph or an ontology.

**What it holds.**
- *CRC Open*, a global hazard dataset: 63 variables under one high-emissions scenario
  (SSP5-8.5), covering extreme heat, heavy rain, drought and wildfire weather.
- A Python toolkit (`crc-sdk`) and a JavaScript package that also read public sources
  (ERA5, CMIP6, JRC flood maps, NOAA sea level, storm tracks and others).
- Three written specifications, one for each part of risk: hazard datasets, exposure
  (how an asset is evaluated), and vulnerability ("impact contracts": functions that
  turn a hazard level into damage).

**License.** Software: AGPL-3.0-or-later. CRC Open data: CC BY-NC 4.0, so
non-commercial only. Commercial use goes through RiskThinking.AI.

**Ingest, align or integrate?**
- *Ingest* its hazard data as city-level facts: possible, but it overlaps the Probable
  Futures data adaptbase-core already plans to load, and that data is CC BY. The
  non-commercial term would need its own row in core's source license table and a
  decision on public display.
- *Align* is the cheaper win: a crosswalk from its 63 variables to our hazard list
  (C40/Arup), so an AdaptBase hazard can point at the standard variable that measures
  it. Probable Futures did the same with their indicators (item 3).
- *Integrate* the idea, not the data: its hazard, exposure, vulnerability split is the
  same triangle as our Hazard, ExposureUnit and Vulnerability types. Its "impact
  contract" is a precise form of something we hold only as text: how much damage a
  hazard does to a kind of asset.

**First step.** Read the three specifications and list the 63 variables beside
`vocabularies/hazards.json` and the Probable Futures maps. Then decide whether it adds
anything the two sources we already have do not.

*Checked 2026-11-30:* the home page, the docs page and the launch post. The three
specifications (on GitHub) were not read.

---

## 7. University of Miami Resilience Finance Lab knowledge graph

<https://resilience.miami.edu/initiatives/rfl/knowledge-graph/index.html>

**What it is.** The Resilience Finance Lab (Climate Resilience Institute, University of
Miami) describes a "Knowledge Explorer": a map of which financial instruments were
used, which interventions they paid for, what benefits were claimed and which hazards
were addressed, every link traced to a documented source. On 2026-11-30 it is marked
**"Coming soon"**, with a screenshot only. No schema, size or license is published.

**What is live.** Their Resilience Finance Repository
(<https://resilience-finance-repository.github.io/>), a catalog of documents on
resilience finance with themes, types and geographies (757 records on 2026-10-20).
adaptbase-core already plans to hold it as an outside collection
(`_planning/to-do/EXTERNAL-COLLECTIONS-HOLDING-PLAN.md`, Source 1), and the New York
City budget document behind ontology issue #30 came from it.

**Why it matters to us.** Their four categories are a chain we already model:
instrument (`FinancialInstrument`, `FundingAllocation`), intervention (`Action`,
`Solution`), benefit (`Outcome`), hazard (`Hazard`). They are the nearest peer project
on the finance side, so their choices are worth comparing with ours.

**What to look for when it launches.**
- Their list of instrument kinds, against our `instrument_class` and `instrument_type`.
- Their benefit categories, against `Outcome.outcome_type`.
- Whether a "claimed" benefit is kept apart from a measured one, as `Outcome.basis`
  does since v1.11.
- How they handle pooled money that names no project (our `FundingTotal`, v1.6).
- Their license, and whether the graph can be downloaded.

**First step.** Re-check the page at launch. Until then, read the theme and
resource-type values out of the repository's catalog file, which core already knows
how to fetch, and compare them with our finance vocabularies.

---

## 8. Formal ontology migration and toolchain

<https://github.com/fabio-rovai/open-ontologies> · Protégé (<https://protege.stanford.edu/>)

**Where we are.** The source has been JSON-LD since v1.0. CI generates OWL, Turtle and
SKOS files from it (`exports/`), and `scripts/check_ontology.py` checks every pull
request. `CLAUDE.md` lists "OWL/Protégé formalization" as future work. Of the JSON-LD
plan (`ONTOLOGY-JSONLD-CONVERSION.md`), the editor rebuild and the documentation phase
are not done. Terms for the reader: *OWL* is the standard language for formal
ontologies; a *reasoner* is a program that finds contradictions in one; *SHACL* is a
standard way to write rules that data must pass.

**The two tools.**
- **Protégé** is the long-standing free desktop editor for OWL ontologies, from
  Stanford. It should open `exports/ontology.owl` as it is.
- **open-ontologies** is a newer engine, written in Rust and shipped as one program and
  as an MCP server (so a Claude session can call it). It reasons over OWL and RDFS,
  validates with SHACL, checks crosswalks between ontologies and writes them in SSSOM
  (a standard format for mappings), and plans a change with a report of everything it
  would affect, then applies it or rolls it back. MIT license, about 3,200 GitHub
  stars, no tagged releases. Its README does not mention JSON-LD or SKOS, so it would
  work from our Turtle export, not our source.

**What a formal toolchain could buy.**
- **One rule file for us and for the database.** adaptbase-core checks every promoted
  edge against a table seeded from this repo by a generator script. SHACL rules
  generated from the same source could serve both sides.
- **Contradiction checks** on every release, beyond what `check_ontology.py` does.
- **One standard format for every crosswalk**: C40, the City Resilience Framework, the
  CDP hazards, the Adaptation Elements (item 4), the Game Changers (item 2), Probable
  Futures' hazards (item 3). Today each is its own table or Markdown file.
- **A release report**: what a version bump changes and which live data it touches.
  Core's upgrade runbook does this by hand.
- **Fork compatibility**: a way to tell whether Probable Futures' extension still
  agrees with a newer base (item 3).

**Risks.** Two of our features do not map cleanly onto OWL: one relationship name
allowed between several pairs of types, and properties on relationships (handled with
RDF-star in the export). Both are discussed in the JSON-LD plan, sections 3b and 3c.
And there must stay one source of truth; a second hand-edited file in Protégé would be
a step backward.

**First step.** An afternoon's trial: open the OWL export in Protégé, run
open-ontologies' validation and reasoning on the Turtle export, and write down what
loads, what breaks and what each tool tells us that our own check does not.

*Checked 2026-11-30:* the open-ontologies README (its last quarter by summary only).
Protégé was not tried.

---

## 9. HAPIE: tracking what a plan's actions delivered and whether they worked

<https://preparecenter.org/resource/evaluating-the-implementation-and-effectiveness-of-heat-action-plans/>

**What it is.** A 2026 study for the Red Cross Red Crescent Global Disaster Preparedness
Center (Sobhaninia, Meerow, Keith and others; DOI 10.2458/10150.675350). It read 34 city
heat action plans, scored 12 of them against 56 yes-or-no plan quality criteria,
interviewed officials in those 12 places, and built the Heat Action Plan Implementation
and Effectiveness (HAPIE) Tool: a spreadsheet with one row per plan action.

**How the tool is built.** Each action is filed under one of nine strategy domains (Urban
Greening, Urban Design, Land Use, Waste Heat, Energy, Emergency Preparedness, Public
Health, Personal Exposure, Governance) and one of 45 subdomains. Each row then holds
three things:

- an *implementation measure*: a count that confirms the action was carried out (trees
  planted, cooling centers open during a heat event). The tool suggests 147;
- an *effectiveness measure*: a result with a stated *comparison basis*, meaning what the
  figure is compared to (shaded sites against unshaded ones at the same hour; the same
  area before and after). The tool suggests 104;
- the *responsible agency*.

The report's test of a plan: it is well structured when every action links to at least
one implementation measure and one effectiveness measure with a comparison basis. Its
rule for evidence: no count, however large, shows an action worked without a comparison.

**Why it matters to us.** Our status fields say what stage an action is at. They do not
say how much was delivered or whether anything changed. The study found that cities
mostly track the first of these and almost never the second, so a tracker that keeps
the two apart shows the gap the study describes.

**What we already know.**
- The ontology already holds most of a row: who implements (`IMPLEMENTED_BY`), the
  timeline (`start_year`, `end_year`), the money (`FUNDS`), priority (`is_priority`), and
  whether a result happened (`Outcome.basis`, `Indicator.value_basis`).
- An Indicator can only hang off an Outcome (`MEASURED_BY`), and is defined as a measure
  of effect. A delivery count has no home except `scale_quantity` on the Action to
  Solution link, which cannot say planned or delivered, or as of when.
- `Indicator.baseline` is free text. Nothing says what a figure is compared to.
- `Indicator.measured_value` holds one figure, so a yearly series does not fit.
- The effectiveness measures in the tool are the researchers' suggestions, built from
  what each plan implied. They are not things any city reported.
- Core holds 170 documents from the Heat Plan Database and 76 heat action plan nodes;
  17 of those plans have extracted actions (574 actions, 36 with a status), counted on
  2026-12-08.

**The plan test, run by hand on two plans (2026-12-08).** Both plans were read in full,
every action. Miami-Dade's was read from the text core holds; three pages of Tucson's
were read from the PDF, because core's stored text lacks them.

| | Miami-Dade Extreme Heat Action Plan | Tucson Heat Action Roadmap |
|---|---|---|
| Actions | 19 | 62 |
| Measures the plan states | 22, listed under its three goals | none |
| Implementation measures | 19 | 0 |
| Effectiveness measures | 3 | 0 |
| Effectiveness measures with a baseline | 1 (tree canopy: 20% in 2021, a 30% goal) | 0 |
| Actions that carry a measure of their own | 0 | 0 |
| Named lead | no; each action lists partner agencies | yes, for each of its ten strategies |
| Reporting and update schedule | an update "in 3 years or around the end of 2025"; no reporting schedule | quarterly reports; an update every two to three years |
| The study's implementation and monitoring score | 36% | 82% |

What the test showed:

- **The study's score is not an answer key for the plan test.** The two plans come out
  in the opposite order. The score appears to reward a plan for saying how it will be
  monitored (leads, timeframes, reporting, updates): Tucson says all of that and states
  no measure; Miami-Dade gives timelines and an update date, names no lead or reporting,
  and states 22. The 11 criteria, listed
  below, bear that out: stating measures can count toward one of them at most. A tracker
  needs both readings, and neither checks the other.
- **Measures sit on goals or on the plan, not on actions.** Miami-Dade lists its
  metrics under each goal. Matching them to actions is the reader's judgment: on one
  reading 12 of the 19 actions have a clear implementation measure, 4 a loose one and 3
  none, and the six actions of one goal have no effectiveness measure at all. Tucson
  promises to "develop metrics and indicators" and names three examples with no figures.
- **Two of the three effectiveness measures name no comparison.** They say only
  "reduction in" and "change in".
- **The plan's own action numbers are lost.** The graph holds 30 Action nodes for
  Miami-Dade's 19 actions and 61 for Tucson's 62, so "the share of actions with a
  status" has the wrong denominator.
- **None of Miami-Dade's 22 metrics is in the graph as an Indicator.**

**The 11 implementation and monitoring criteria (read 2026-12-22).** Each is yes or no.
The study's scores fit whole counts: 36% is 4 of 11, 82% is 9 of 11. It does not publish
which ones each plan met in anything we read. "In the plan" below is our own reading.

| Criterion, in our words | Miami-Dade | Tucson | Where the ontology holds it |
|---|---|---|---|
| Actions tied to goals or issues | yes | yes | `ADDRESSES`, `SETS`, `PURSUES` |
| Mostly binding wording ("shall") | not judged | not judged | nowhere |
| Some actions ranked above others | none found | not judged | `is_priority` |
| A timetable for each action | yes, all 19 | yes | `start_year`, `end_year` |
| Who is responsible for actions | partner agencies only | yes | `IMPLEMENTED_BY`, `PARTICIPATES_IN` |
| Funding sources | for some actions | yes, by type | `FUNDS` |
| Heat-specific funding | not judged | not judged | derived from `FUNDS` |
| A process for evaluating the plan | measures, no process | yes | `monitoring_approach` |
| Regular progress reports required | no | yes, quarterly | `monitoring_approach` |
| Who monitors the plan | no | an implementation team | `monitoring_approach` |
| A method or date for updates | yes, about 2025 | yes, every 2 to 3 years | `review_cycle_years`, in part |

What the criteria add:

- **No new property is needed for a second reading.** All but the wording criterion have
  a home already, though three share one free-text field. The gap is filling them: of the
  534 plans in core with extracted actions, 31 have a `monitoring_approach` and 19 a
  `review_cycle_years`.
- **Extraction missed what the plan prints under every action.** Miami-Dade gives a
  "Timeline" and "Partner agencies" line for all 19 actions. In core, 3 of its 30 Action
  nodes have a year, none taken from those lines as far as the values show, and 5 have a
  linked implementer or partner. Across core, 1,047 of 9,960 plan actions have a start
  or end year and 2,543 an implementer or partner; how many of the rest state one in
  their document has not been measured.
- **A relative timeline has no clean home.** "0-3 years" is a range counted from
  adoption, and `start_year` and `end_year` are calendar years. Converting it is a
  reading, not a fact the plan states.

**Proposed changes (none decided).** The test changed item 2 and added items 7 and 8.
1. `Indicator.indicator_kind`: `implementation` or `effectiveness`, the report's two words.
2. Two more pairs for `MEASURED_BY`. Plan to Indicator, with the goal's own label on the
   edge, for a measure the plan lists under a goal or for the whole plan; this is where
   every measure in the two plans read would go. Action to Indicator, only when the
   document itself ties the measure to that action. Either way a delivery count no
   longer needs an invented Outcome.
3. `Indicator.comparison_basis`: `none`, `before_after`, `reference_area_or_group`,
   `modeled`, with a free-text description.
4. `Indicator.value_observations`: dated readings in the same shape as
   `status_observations` (Decision 40).
5. `Indicator.reporting_frequency`, from King County's check-in form, which pairs each
   action with a responsible party, a data source and a reporting frequency.
   `data_source` exists already.
6. A vocabulary crosswalk from our solution concepts to the nine domains and 45
   subdomains, in place of a new type.
7. A Plan property for where the plan's measures sit: `per_action`, `per_goal`,
   `deferred` (the plan says it will develop them) or `none`. Miami-Dade is `per_goal`,
   Tucson `deferred`. The study names the deferred kind as one of three common plan
   structures.
8. A property on Action for the plan's own number or code ("Action 7", "CH-1.9"), as
   CapitalProject has `project_id`. With it a tracker can count against the plan's own
   list.

**Open questions.**
- Who tracks an action is not always who implements it. The study coded the two apart
  (357 passages on who implements, 19 on who monitors). Is that a `role` on
  `IMPLEMENTED_BY` or its own edge?
- Vienna's agencies rate each measure green, yellow or red, once for implementation and
  once for effectiveness. Is a city's own rating a kind of status observation or a new
  property? One city is too few to decide on.
- A plan's reporting schedule ("quarterly", "an update every two to three years") does
  not fit `review_cycle_years`, which is one whole number. Does Plan need its own
  `reporting_frequency`, or does `monitoring_approach` as free text do?
- The indicator library is heat only. The same row works for any plan, but a library
  for flood or coastal actions would have to come from somewhere else.
- Neither the report nor the tool states reuse terms. Until the authors answer, the
  library's indicator text stays out of this repo.

**Rules to keep whatever is decided.**
- A suggested indicator is never written to the graph as something a city tracks. Only
  an indicator the city's own document states becomes an Indicator node.
- A measure is recorded at the level the plan states it. A goal's measure is not
  attached to that goal's actions by a reader's or a model's guess.

**Sample graphs (2026-12-12).** Items 1 to 3, 7 and 8 are drawn on Miami-Dade's 22
metrics as four choices, "no change" first, on a private review page:
<https://claude.ai/artifact/FeH8KpvDzCyPKnMvkVoSSs> (source
`_planning/doing/PLAN-MEASURES-OPTIONS.html` in adaptbase-core). The recommendation:
one release with the Plan to Indicator pair (goal wording in `local_label`),
`indicator_kind` and `comparison_basis`, and the plan's own action number on Action;
item 7 handled with no change, by filling `monitoring_approach` and
`review_cycle_years` and reading placement off the new links. Item 2's Action to
Indicator pair waits until a plan we hold needs it. The drawing also found that 4 of
the 30 Action nodes on the Miami-Dade plan were read from two other documents. Checked
on 2026-12-15: both passages describe this plan, so its links to the four are right and
the nodes restate actions it already has. Each is also credited to the plan that only
describes it.

**Next step.** Anthony's choices on that page. Separately, and with no ontology change:
find out why the "Timeline" and "Partner agencies" lines did not reach the Action nodes.

*Checked 2026-12-08:* the full report (90 pages; the methods, results on monitoring,
chapter 4 and the recommendations read closely, the four pilot write-ups and the
interview appendix skimmed), the tool spreadsheet (all nine sheets), the summary post
at heatshed.substack.com, and both test plans in full. The 56 criteria were read
on 2026-12-22 in Table A1 of the supplement to the method's paper (Meerow, Keith, Roy and
Trego 2024, DOI 10.1088/1748-9326/ad5d05); the study cites a later guide (Roy et al.
2025, repository.arizona.edu/handle/10150/677075), which refused the request, so its
wording may differ. Also not read: the four completed pilot tools
(hdl.handle.net/10150/675350).

---

## Adding an idea

Append a numbered section with: the link; what it is, in two or three sentences; why it
might matter; what we already know or decided; open questions; a first step; and what
was actually read, with the date. Add a row to the table at the top. If the idea would
change the pipeline, the graph or the sites, add a line to the pointer file in
adaptbase-core as well.
