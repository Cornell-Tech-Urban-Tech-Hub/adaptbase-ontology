# Ontology Design Decisions Log

**Project:** AdaptBase ontology  
**Version:** 1.11.1  
**Last Updated:** 2026-11-30

---

## Decision 66 (proposed, not taken) — a money number is written in its own currency (2026-12-06, v1.12)

**Status: a draft for Anthony to decide. Nothing in adaptbase-core changes until this is merged and the pin moves.**

Six properties name US dollars in their id: `Action.cost_usd`, `CapitalProject.total_capex_usd` and `annual_opex_usd`, `Outcome.monetized_value_usd`, `FinancialInstrument.principal_amount_usd` and `annual_debt_service_usd`. A cost stated in rand, euros or Canadian dollars has no correct place in them, and Decision 58 says a figure is never converted. `FundingAllocation`, `FundingTotal` and `FundingStream` do not have the problem: each holds a number and an ISO 4217 currency beside it.

What adaptbase-core's graph held on 2026-12-06:

- 248 of 15,336 Actions carry `cost_usd`; 35 CapitalProjects `total_capex_usd` and 2 `annual_opex_usd`; 52 Outcomes `monetized_value_usd`; 3 FinancialInstruments `principal_amount_usd`; none `annual_debt_service_usd`.
- Of the Actions with a cost, 81 are in the United States, 78 in Canada and 2 in Australia; the rest have no place link. So about 80 Canadian and Australian dollar figures are stored as US dollars (Windsor, Ontario's "$8M", 64 actions of Whitby).
- The quoted passage behind 242 of the 248 shows a bare "$"; one says US dollars; five show no sign. No cost in a currency without a dollar sign was recorded at all: the extractor leaves those out.
- The City Readiness Scorecard's direct read found Cape Town's "R3.6 M for fire break maintenance", a second model confirmed it, and it could not be staged.

The options, no change first:

- **A. No change.** Costs stay US dollars only. Costs in other currencies stay out of the graph, and the Canadian and Australian rows are either left mislabeled or deleted.
- **B. Keep the names, add a currency beside each** (`cost_usd` + `cost_currency`). No rename and no data move, but a property named `_usd` would hold rand.
- **C. A number without the suffix, plus a currency (this draft).** `cost_usd` → `cost` + `cost_currency`, and the same for the other five. It is the shape `FundingStream.max_award` / `max_award_currency` already has. It needs a data move in adaptbase-core.
- **D. No cost property on Action or CapitalProject; a cost is a FundingAllocation or FundingTotal.** One model for all money, but one more node and edge for every cost, and Decision 59's rule that no sum mixes allocations and totals would have to cover costs too.

This draft takes C, for all six properties, so that no property id names a currency:

1. Each number is written in full base currency units, in the currency its source uses, never converted (Decisions 43 and 58 already say this for `amount`).
2. Each gets a `<name>_currency` property holding the ISO 4217 code, set whenever the number is set.
3. A bare "$" is the dollar of the document's own country: CAD in a Canadian plan, AUD in an Australian one. (`FundingAllocation.currency` does not say this today; aligning its note is left for a follow-on.)

No type, relationship or vocabulary is added or removed. Built by `scripts/migrations/v1_12_from_v1_11_1.py`.

What adaptbase-core would owe if this is taken (none of it is done): move the pin; register the six old keys as `deprecated` with `moved_to`; one data move for about 340 rows that renames the key and sets the currency from the document's country, leaving the currency empty where the country cannot be told; add the new pairs to `money_checks.MONEY_PROPERTIES`; point the scorecard's cost rule and read at `cost`. It should not land while an extraction round is running: a round finishes under one version.

Not in this draft: converting currencies at read time (already listed under the finance follow-ons), and `Plan.total_budget_mentioned`, which stays free text.

## Decision 65 — a concept's definition is the Solution's description (2026-11-30, v1.11.1)

Decision 35 made `Solution.description` the class definition and said chunk extraction does not write it. adaptbase-core's extractor was shown the property anyway, filled it with a phrase from the passage, and promotion kept the first phrase on each shared node. On 2026-11-30 only 17 of the 193 descriptions on the 271 concept nodes were fair general definitions: "Urban forest and tree canopy" described a pocket forest, and "Sea wall" and "Bioswale" carried the same list of stormwater measures. adaptbase-core now copies each concept's `definition` from this list onto its node (`sync_concept_descriptions.py`, run `d1206df3`) and no longer shows the property to the extractor.

So the `definition` in `solution-concepts.json` is public text: it is what a reader sees on a solution's page. Two consequences:

1. Definitions are written in American English, the language of the consuming store's pages. 27 definitions change spelling only (programs, harbor, centers, organizations, neighborhood, defense, prioritize, analyze, and the like). Concept names and ids keep their spelling here; renaming them is a separate change.
2. A definition says what the solution is, in general. Three that did not are reworded:
   - `hazard_mapping` read as a scope note ("other than flood and heat"); it now says what is mapped and that flood and heat mapping are separate concepts.
   - `disaster_preparedness_planning` ("Institutional preparation for hazard events") was too thin to tell a reader what it is.
   - `water_treatment_upgrade` said "treatment works" without saying which; it now names drinking water and wastewater treatment plants.

No type, property, edge or concept is added or removed.

## Decision 64 — did it happen: `Outcome.basis` (2026-11-24, v1.11)

Decision 63 said whose figure an Indicator holds and how it was arrived at. The same gap sat one level up. The type was defined as "a measured or observed result", but extraction also files what a plan promises under it, and nothing on the node told the two apart. adaptbase-core's second pass (`_planning/audits/OUTCOME-LOCALITY-AUDIT-20261124.md`, "Second pass") read every Outcome against its passage. Of the 1,661 in the graph on 2026-11-24, about 500 are something that happened, about 800 are what a plan says will happen, and about 330 are a general claim about a kind of solution. Public pages called all of them "outcomes recorded". Anthony chose among six options drawn on the same six real nodes (the no-change option first) on 2026-11-24: option B, with a plan's desired outcome as its own value.

1. **`Outcome.basis`**, bound to the new `enums.outcome_basis`. Required: set on every Outcome.
   - `measured`: it happened in the document's own place, and the source observed or counted it after the fact.
   - `estimated`: it happened or exists there, and its size is an estimate or a model result.
   - `projected`: what the document expects an action or a solution to achieve in its own place. Nothing has been observed yet.
   - `general`: what a kind of solution does, in no particular place.
   - `target`: a plan's own desired outcome, stated as an aim rather than as the expected result of one action ("Desired outcome: increased safety in communities", a row of a results framework).
2. **The first three values are `Indicator.value_basis`'s words with the same meanings**, so one filter (`measured`, `estimated`) reads results at both levels. An Outcome with an Indicator that carries a `measured_value` takes that Indicator's `value_basis`.
3. **`general` never sits on an Outcome an Action `RESULTS_IN`.** An Action is one place's activity; what a kind of solution does anywhere belongs to the Solution that `PRODUCES` it.
4. **The definition is widened to what the type holds**: a result that was measured or estimated, one the document expects, a plan's own desired outcome, or what a kind of solution does in general. `basis` says which.
5. **A modeled benefit of a measure not yet built is `projected`**, and so is the result of a future scenario, whatever word the source uses. `estimated` is for something that has already happened or exists. adaptbase-core tested the extractor on 203 passages whose Outcomes the audit had settled, and read 60 of the Outcomes it produced by hand, labels hidden: on the line that matters (a result, or not a result) the extractor was wrong on 12, and 10 of those were one mistake, a scenario figure called `estimated` because the passage said "an estimated $776 million in avoided property damage". The audit's own judge made the same mistake. The sentence is now in the Outcome hint, in the Indicator hint and in the `estimated` description of both `enums.outcome_basis` and `enums.value_basis`.

Considered and not done. *Reusing `evidence_level` with an added `expected`*: it grades how rigorous a measurement is, has no place for "estimated", and Decision 63 turned the same reuse down for figures. *Putting the label on `RESULTS_IN` and `PRODUCES`*: 957 of the 1,661 Outcomes have no producing edge to carry it, and it would undo Decision 50, which moved Outcome properties off those edges. *Turning a plan's desired outcomes into `SETS` edges to the 22 City Resilience Framework goals*: the goals are too broad to hold a plan's specific aim, and the target figure would leave `Indicator.target`. *Holding the type to "only what happened"*: it would remove about 600 expected benefits that the landing page, the report builder and the nature-based solutions page use. *Folding `target` into `projected`*: Anthony chose a separate value so that targets set can be counted against results met.

The known costs. `general` answers a second question (whose, not whether) in the same field; it is there because the graph's structure cannot carry it: a place's own results also hang off shared Solution nodes, and general claims also hang off nothing. Extraction has to tell "will" from "has" on every Outcome, and hints alone do not hold: with `basis` optional the extractor left it empty on 69 of 390 Outcomes (6 of 365 once it is required and asked for again), and the sentence of point 5 moved the scenario mistake only from 35 to 27 on the ten passages where it was found. So adaptbase-core holds an Outcome at its review step when `basis` is missing, is `general` under an Action, or disagrees with its Indicator, and reads every Outcome marked `measured` or `estimated` once against its passage (on the 43 such Outcomes of one run, read by hand: it held 24 of the 25 that were not results and none of the 18 that were). A rule that stays imperfect: an Outcome with a measured figure takes `measured` even when the Outcome is a plan's desired outcome and the figure shows no improvement (a results-framework row in a progress report). Whether an Outcome that nothing produces belongs in the graph at all is not decided here.

In adaptbase-core the live Outcomes get `basis` in one reversible run once v1.11 is pinned (`packages/importers/scripts/apply_outcome_locality.py`), most of them from the audit's verdicts on file and the rest from their Indicator's `value_basis` or a read.

23 types, 79 relationships, 55 predicate ids (unchanged). Built by `scripts/migrations/v1_11_from_v1_10.py`.

## Decision 63 — whose figure, and how it was arrived at: `Indicator.value_basis` (2026-11-24, v1.10)

adaptbase-core's landing page showed four outcome examples as results in the city whose document they came from, and none was (London's review citing Medellín's 2°C cooling; Minneapolis quoting 8,000 heat deaths in the United States). The cause is here: `Indicator.measured_value` was a free string with the hint "look for quantified metrics with numbers", and nothing recorded whose figure it was or how it was arrived at. adaptbase-core then read every `Outcome -MEASURED_BY-> Indicator` pair that carried a figure against its passage (383 pairs, `_planning/audits/OUTCOME-LOCALITY-AUDIT-20261124.md`): 172 were a result in the document's own place. The rest were another place's result cited as an example (21), a national or global figure (10), a projection or a value from earlier studies (70), damage from a hazard (59), or a status figure, a mismatch or a target (51). Anthony approved the fix on 2026-11-24.

1. **`Indicator.measured_value` is a figure for the document's own place.** Observed, estimated or projected there. A figure from another city, a national or global figure, or a value quoted from studies is not recorded in it.
2. **`Indicator.value_basis`**, bound to the new `enums.value_basis`: `measured` (observed or counted after the fact), `estimated` (an estimate or model result for something that happened or exists), `projected` (what a measure is expected to achieve, or a scenario). Set whenever `measured_value` is set. A reader that wants "what was measured" filters on it; a place's own projection stays in the graph and says what it is.
3. **What is not an Outcome**, added to the Outcome and Indicator hints. Damage, deaths, losses or risk from a hazard are not the result of anything done. A result another city achieved, cited as an example, is not this document's Outcome. What a kind of solution does in general is an Outcome a Solution `PRODUCES`, never one an Action `RESULTS_IN`.

Considered and not done: a place property on the Indicator. Once figures from elsewhere are not recorded, every figure is the document place's own, and a property for "this is someone else's figure" would give other cities' results a permanent home under the wrong city. A fourth basis value for figures quoted from studies: those belong to a kind of solution, not to a place, and where a general figure for a Solution should live is left for a later release. Using `Outcome.evidence_level`: it grades how rigorous a measurement is (anecdotal, measured, rigorously evaluated) and is empty on most Outcomes; whether a figure is a measurement at all is a different question.

The known costs. A real result in another city (Medellín's corridors did cool the city) is no longer recorded from a document that only cites it; it enters the graph when Medellín's own documents are read. The rule depends on the extractor telling a case study from the document's own place, which a passage does not always make plain. And Outcomes with no figure carry the same problem in their names; this release does not reach them.

In adaptbase-core the 383 pairs were sorted by a model judge with a hand-read sample. 96 pairs were removed on 2026-11-24 under a reversible run (165 nodes); the Indicators of the other 287 pairs get `value_basis` in a second run once v1.10 is pinned (`packages/importers/scripts/apply_outcome_locality.py`).

23 types, 79 relationships, 55 predicate ids (unchanged). Built by `scripts/migrations/v1_10_from_v1_9.py`.

## Decision 62 — the company directory: Supplier profile, OFFERS, funding rounds (2026-11-16, v1.9)

adaptbase-core is starting an ongoing research effort on the companies that sell adaptation solutions and the investors behind them (`_planning/to-do/SOLUTION-SUPPLIER-EXPANSION-PLAN.md`). The ontology could not hold it: a Supplier had a name and a four-value role, its only link was `SUPPLIES` to an Action, and money could only `FUND` an Action or a CapitalProject. On 2026-11-16 the graph held 79 Suppliers, 27 of them with no link at all. Anthony chose among options drawn on real nodes (four choices, the no-change option first in each).

1. **`OFFERS` (Supplier → Solution)**, with `product_names`: the kinds of solution a company sells. v0.8 took `SUPPLIES` off Solution (Decision 33) because the extracted facts were one city's procurement, pinned to a node every city shares. `OFFERS` is a different fact: it is about the company and true wherever it sells, so it may sit on the shared node. Two rules keep it that way. It is written only from a source about the company itself (its own site, an investor's description, a market list), never inferred from one deployment. And readers treat `Solution ← OFFERS ← Supplier` as "who sells this kind of thing", never as "who supplied this city"; that question is `SUPPLIES` on the Action.
2. **A funding round is a `FundingAllocation`.** `FUNDS` gains FundingAllocation → Supplier; the round is `PROVIDED_BY` each investor (an investment firm is a Stakeholder, its named fund a FundingStream). Anthony chose this over a direct investor-to-company link so that a round holds its amount once however many investors joined, and so rounds can be counted by year and kind ("the extra work is worthwhile for us to understand investment trends").
3. **What the round model needs**, added with it and not on the options page:
   - `FundingAllocation.round_type`, bound to the new `enums.round_type`: `pre_seed`, `seed`, `series_a`, `series_b`, `series_c_or_later`, `growth`, `grant`, `accelerator_cohort`, `debt`, `other`, `not_stated`. `instrument_class` still says what form the money takes.
   - `is_lead` on the three FundingAllocation `PROVIDED_BY` pairs: which investor led is a fact about one investor in one round.
   - `PROVIDED_BY` gains FundingAllocation → Supplier, for an investing company that is itself held as a Supplier.
   - The FundingAllocation definition names a company as something an allocation can fund.
4. **Three rules that come with the round model.**
   - *A bare portfolio listing is still a node.* "One of our portfolio companies" is one allocation for that investor and that company, `round_type: not_stated`, no amount. A stated round found later for the same pair may be the same round; a reviewer decides, and the consuming store matches rounds of one company by kind and year.
   - *No sum mixes company rounds with project money.* An allocation that FUNDS a Supplier is money invested in a company; one that FUNDS an Action or CapitalProject is money spent on adaptation work. Every reader that adds up amounts filters on the `FUNDS` target. This is Decision 59's rule for FundingTotal, applied again.
   - *Amounts follow Decision 58*: full base units, never converted; the round's year is `period_start_year` = `period_end_year`.
5. **Supplier profile**: `website`, `description` (one or two sentences written by the maintainers, never copied marketing text, no named people), `founded_year`, `operating_status` (`active` | `acquired` | `closed`). In adaptbase-core the website's registrable domain becomes a verified identifier for a Supplier, next to a Wikidata QID; a Supplier still never merges on its name.
6. **`LOCATED_IN` gains Supplier → Jurisdiction**: the headquarters, city when known, otherwise country. `LOCATED_IN` now has two pairs, so the ExposureUnit pair's `@id` becomes `ab:exposureUnitLocatedInJurisdiction` under `ab:locatedIn`, as for every predicate with several pairs.
7. **`SUPPLIES.product_names`**: a product's name is text on the link. There is no product node.

Considered and not done: a direct `BACKS` link from investor to company (the option recommended to Anthony; he chose the round node); an Investor type (an investor is the Stakeholder or FundingStream a round is `PROVIDED_BY`); a Product type; any type for a named person; folding Supplier into Stakeholder (review 2026-10-06, item 10), which this decision closes by building on Supplier.

Held for a later release: a parent-company link between Suppliers for acquisitions, and more `Supplier.role` values (software and data, financial services).

The known costs. A round node exists for every investor-and-company pair even when the source says only "portfolio company", so most rounds will carry no kind and no amount at first. The same round reported by two sources is two nodes until they are matched. And FundingAllocation now covers two kinds of money that must never be added together; the guard is the rule in point 4 and a check in adaptbase-core, not the schema.

23 types, 79 relationships, 55 predicate ids. Built by `scripts/migrations/v1_9_from_v1_8.py`.

## Decision 61 — "Storm (type not stated)" (2026-11-11, v1.8)

adaptbase-core staging review, Miami-area plans: the hazard list splits storms into Cyclone (Hurricane/Typhoon), Tropical storm, Storm surge, Rain storm, Electrical storm, Severe wind, Tornado, Heavy snow and Ice, hail, freezing rain, with no umbrella. A plan that says only "storms" had nothing to attach to: about 75 staged links from the ten Miami-area plans were waiting on it. Anthony decided on 2026-11-11 to add the parent term, following Decision 60's "Flood (type not stated)".

1. **`storm_type_not_stated`, "Storm (type not stated)"**: the parent of the storm types. Used only when the passage names no type of storm. A passage that indicates a type still takes that type, decided from the words of the passage and never from where the city is.

Considered and not done: a general wildfire term. Forest fire and Land fire cover the few staged mentions, and a second umbrella for seven links was not worth a term.

The known cost: a search for hurricane actions does not find what is filed under the general term, and an umbrella invites use where a type could have been read. The rule above and the reviewer's per-mention read are the guard.

## Decision 60 — six vocabulary terms real plans needed (2026-11-09, v1.7)

adaptbase-core staging review: terms plans use and the closed lists did not have. Anthony decided these on 2026-10-13 (flood, populations) and 2026-10-15 (soil erosion).

1. **`flood_type_not_stated`, "Flood (type not stated)"**: the parent of River, Flash/surface, Coastal and Groundwater flood. Used only when the passage names no flood type. The vocabulary split flooding into four types with no umbrella, so a plan that said only "flooding" had nothing to attach to: 763 staged links across 116 documents were waiting on it when this shipped. A passage that indicates a type still takes that type.
2. **`soil_erosion`** (UNDRR-ISC HIPs 2025, GH0403), in Geohazards: inland loss of soil by water or wind. Coastal erosion stays its own term. Keeps the hazard list attached to the UNDRR profiles.
3. **Four vulnerable-population groups**: Pregnant and Postpartum People, Informal Workers, Households without Cooling, Transit-Dependent People.

4. **FOR_PURPOSE no longer reaches Plan or ResilienceGoal.** Those two edges were added to v1.6 after adaptbase-core pinned it. On 2026-10-30 Anthony decided to delete them rather than widen the ontology, and core removed them from its database. `FundingTotal.total_stage`, added in the same later commit, stays.

## Decision 59 — a stated total of money for a purpose is a FundingTotal (2026-10-29, v1.6)

adaptbase-core #545: New York City's FY2026 Climate Budgeting report states most of its adaptation money as totals tied to a purpose ("nearly $12 billion in capital projects that address flood risk", "$2 billion for heat", "$46.5 billion in contributing elements"), not as project lines. `FundingAllocation` must FUND an Action or CapitalProject, so the extractor had nowhere to put a total, and 25 of the trial's 62 amounts were dropped at staging as edge-less.

Anthony chose (ontology#30, 2026-10-29) a new type rather than loosening FundingAllocation, so that no sum of allocations can mix in a total and count the same money twice:

1. **`FundingTotal`**: a stated total a source attributes to a purpose. Properties `label`, `amount` (full base units, Decision 58), `currency`, `amount_qualifier`, `period_start_year`, `period_end_year`, `scope_basis` (`purpose` | `contributing_elements` | `other`), `total_stage` (`estimated_need` | `budgeted` | `committed` | `spent`: whether the money is a cost estimate or still to be found, in an adopted budget, bound, or paid out; a corpus sample mixed all four, Greater Manchester's £23.4m spent beside its £40m still required), `attribution_method` (the source's own tagging method, e.g. Climate Budgeting) and `alternative_names`. The name claims neither that the money is reserved ("earmarked") nor that it is held in one pot ("pooled").
2. **Edges.** `FOR_PURPOSE` → Hazard | Solution | UrbanSystem | Vulnerability | Plan | ResilienceGoal (a plan's costed total, or one axis or priority of it, is a total for that plan or goal: Cartagena's COP 147,125 million for Plan 4C and per-axis totals, Ibadan's cost of Priorities 1–3; without these targets such totals would have no edge and be dropped at staging); `BUDGETED_BY` → Jurisdiction (many-to-one); `INCLUDES` → FundingAllocation | FundingTotal, only where the text states the containment; `PROVIDED_BY` gains FundingTotal → Stakeholder | FundingStream.
3. **No overlap edge.** A total points at its set of purposes (NYC's "both" total points at Flooding and Extreme heat). The definition says totals are never added to each other or to the allocations they include.
4. **The untraced remainder** (total minus included allocations) is computed when read, never stored.
5. **Identity: instance type.** Totals never merge across documents; next year's report gives a new node.
6. **`FundingAllocation` is narrowed** to lines that name the Action or CapitalProject they fund.

Known limit, accepted: documents rarely say which projects sit inside which total, so `INCLUDES` will be sparse and most totals will have no traced share at first. The Plan and ResilienceGoal targets and `total_stage` were added the same day, before the version was merged or applied anywhere, after a sample of about 15 cities' documents (adaptbase-core #545). 23 types, 77 relationships, 54 predicate ids.

## Decision 58 — money is written in full base units (2026-10-29, v1.5.1)

adaptbase-core #546: extracting New York City's FY2026 Climate Budgeting report, the property pass wrote a table row "$1,508.8" under "Funding (in Millions)" as `amount: 1508.8` with no currency, a million times too small; 36 of the trial's 67 amounts lost their scale. The note on `FundingAllocation.amount` read "As stated, never converted at extraction." Decision 43 meant no *currency* conversion (its own example writes $2.1M as 2100000), but the model read the note literally and copied the printed figure.

The notes on `FundingAllocation.amount` and `FundingStream.max_award` now say what was meant: the full number in base currency units, with the scale the source states on the figure or in its table header applied ("$2.1M" → 2100000; "$1,508.8" under "Funding (in Millions)" → 1508800000), and never converted between currencies. Wording only: no type, relationship or vocabulary change. A scale field was considered and declined (Anthony, 2026-10-29): it would move the multiplication to every reader. adaptbase-core adds a prompt rule and a deterministic check that sends an amount which lost its scale or currency to human review (core PR #552).

## Decision 57 — 131 solution concepts from the revision pass (2026-10-20, v1.5)

After adaptbase-core's #424 revision pass, 403 live Solutions carried a reviewed "no concept yet" marker: real measures from plans that none of the 140 concepts covered. Their proposed names were clustered (274 groups) and placed in the solution-categories hierarchy beside their nearest existing concepts; the placement recommended proposing 131, folding 80 into existing concepts and removing 37. Anthony took the recommendations as they stood (2026-10-20: "go with the recommendations, fix later"), so unlike Decision 56 this release keeps candidates backed by a single graph node (74 of the 131). Prune in a later pass as the corpus grows. Umbrella terms, mitigation and general policy stay out.

Added: heat_responsive_urban_design, emergency_management_information_system, neighbourhood_mutual_aid_network, stormwater_fee_and_credit_scheme, decentralised_wastewater_treatment, household_water_storage, urban_waterway_pollution_control, adaptation_decision_support_tool, adaptation_monitoring_and_evaluation, adaptation_pathways_planning, climate_resilient_livestock_breeding, closed_containment_aquaculture, cool_wall, disaster_case_management, downspout_disconnection, grid_automation, port_facility_hardening, public_hazard_information_channel, public_sanitation_facility, sewer_rehabilitation, stormwater_treatment_facility, urban_water_feature_for_cooling, vegetated_pollution_buffer, veterinary_service, water_control_structure_upgrade, agroforestry, aquatic_vegetation_restoration, blue_roof, building_safety_inspection, channel_dredging, clean_air_shelter, community_health_worker_programme, debris_flow_barrier, deep_pile_foundation, electricity_demand_response, emergency_household_sanitation, emergency_water_distribution, floating_building, grassland_restoration, ground_source_cooling, hazardous_materials_management_regulation, heritage_building_adaptation, livelihood_diversification, mobile_health_service, multi_utility_tunnel, mutual_aid_agreement, open_data_portal, post_event_learning_review, public_safety_power_shutoff, strategic_foresight_planning, structural_building_retrofit, sustainable_fisheries_management, telecare_service, underground_utility_mapping, volunteer_coordination_platform, warming_centre, water_retentive_pavement, adaptable_building_design, adaptation_cost_benefit_analysis, adjustable_in_channel_weir, alternative_building_material, atmospheric_water_capture, building_massing_step_back, building_retrofit_technical_assistance, climate_information_service, climate_adapted_plant_selection, cold_weather_emergency_response_programme, community_asset_mapping, community_volunteer_programme, condensate_recovery, continuous_pressurised_water_supply, crowdsourced_disaster_response, disaster_animal_sheltering, emergency_assembly_point, emergency_firefighting_water_supply, emergency_fuel_supply, emergency_helpline, emergency_preparedness_kit, environmental_flow_management, equity_screening_tool, faecal_sludge_management_service, farmer_training_and_extension, floating_debris_barrier, flood_diversion_channel, flood_aware_navigation_application, flood_responsive_traffic_management, food_supply_diversification, green_area_ratio_requirement, gross_pollutant_trap, groundwater_monitoring, groundwater_remediation, harmful_algal_bloom_control, hazard_remediation_workforce_training, hazard_risk_disclosure, hazard_resistant_construction_material, hazard_resistant_roofing, heat_mitigating_parking_lot_design, household_savings_scheme, it_continuity_and_data_redundancy, indoor_moisture_and_mould_control, mobile_wastewater_treatment_unit, native_vegetation_restoration, on_site_stormwater_retention_requirement, passive_irrigation, personal_emergency_plan, plan_integration_scorecard, pollinator_habitat, proactive_rental_housing_inspection, property_resilience_audit, public_handwashing_station, rapid_post_disaster_damage_assessment, reservoir_capacity_expansion, resilience_observatory, resilient_infrastructure_design_standard, sediment_control, seismic_monitoring_network, snow_and_ice_management, social_cohesion_programme, social_media_emergency_monitoring, stormwater_tree_trench, street_watering, telemedicine, temporary_medical_facility, temporary_post_disaster_housing, transport_network_redundancy, underground_flood_storage_facility, urban_development_monitoring, urban_microclimate_modelling, vulnerable_population_registry, water_audit, water_trading.

## Decision 56 — 39 solution concepts from the live graph (2026-10-19, v1.4)

adaptbase-core #424 mapped the 6,165 live Solution nodes onto this list: 2,281 matched an existing concept (by name, alias, CDP label, plural fold, or a claude-fable-5-1 judge pass). Among the rest, the judge named reusable adaptation interventions the list lacked; the candidates were folded, placed in the solution-categories hierarchy beside their nearest existing concepts, and kept when 4 or more graph nodes back them (Anthony, 2026-10-19). The 39 added here are those. Umbrella terms (green infrastructure, nature-based solutions) stay off the list by the 2026-10-06 rule; mitigation measures and general policy are out of scope.

Added: urban_green_space, drought_tolerant_landscaping, seismic_retrofit, depaving, public_drinking_water_point, green_wall, stormwater_infiltration_system, district_cooling, critical_facility_hardening, business_continuity_planning, vacant_lot_greening, professional_resilience_training, deployable_flood_barrier, climate_risk_and_vulnerability_assessment, climate_resilient_public_space, green_street, resilient_construction_workforce_training, real_time_stormwater_control, occupational_heat_protection_standard, heat_adaptive_scheduling, participatory_monitoring, cool_route, drainage_maintenance, climate_risk_screening, climate_risk_modelling, sewerage_network_expansion, cooling_device_distribution, green_schoolyard, climate_informed_asset_management, institutional_capacity_building, source_water_protection, water_pipeline_renewal, soil_amendment, mental_health_support_service, urban_ventilation_corridor, controlled_environment_agriculture, land_raising, groundwater_level_control, post_disaster_psychosocial_support.

## Purpose

This log documents key design decisions in the ontology development process, including rationale, alternatives considered, and implications for future work.

---

## Decision 55 (v1.3): a public body says which government it belongs to

**Date:** 2026-10-10 · **Status:** accepted by Anthony 2026-10-10; released as v1.3 (`scripts/migrations/v1_3_from_v1_2.py`)
**Context:** Reviewing the staging backlog in adaptbase-core, Anthony met "Ministry of Housing", "Department of Public Works", "City Council" and "Mayor's Office" across 200+ governments. Of 6,317 live Stakeholders, about 400 carry a generic "Ministry of X / Department of Y" name and 144 names are shared by more than one node ("city council" 20, "mayor's office" 7). Stakeholders never merge by name (registry identity, Decision 51), so each node's meaning lives only in the plan it came from: nothing in the graph says *whose* ministry it is, a reviewer cannot tell two of them apart, and a query cannot join them. `MEMBER_OF` is membership of a body, not belonging to a government; `GOVERNS → Jurisdiction` is governing authority, which a housing ministry does not hold over its country.

**Decision:** add one edge, `Stakeholder BELONGS_TO Jurisdiction`: the stakeholder is a body of this jurisdiction's government — a city department, a regional authority, a national ministry or agency. Public bodies only; NGOs, companies, universities, community groups and international organisations take no `BELONGS_TO`. `stakeholder_type` carries the level (`municipal_government`, `regional_government`, `national_government`) and the edge points at the matching Jurisdiction: the city for a municipal body, the country for a national one.

**Identity:** two Stakeholders with the same normalised name (or `alternative_names` entry) and the same `BELONGS_TO` target are the same body. This is the first name-based identity rule for a registry type, and it is safe only because the jurisdiction disambiguates it ("Ministry of Health" of Ghana ≠ of Colombia).

**Alternatives considered:** (1) no change, qualify the name ("Ministry of Health (Ghana)") — free, but lives in a string no query can follow; (3) a hierarchy edge, `Stakeholder PART_OF Stakeholder` (division → department → government) — more faithful, but needs "Government of X" parent nodes that mostly do not exist and plans rarely state the chart. Anthony chose (2) alone on 2026-10-10.

**Population:** inferred, not extracted: the plan a Stakeholder was extracted from gives its city; a level label from the name and sentence gives city vs country. adaptbase-core runs the inference into a reviewable report before anything is written.

---

## Decisions 45–53 (v1.2): the bump of 2026-10-08

**Date:** 2026-10-08
**Context:** The input was the top-to-bottom review `review/FABLE-ONTOLOGY-REVIEW-2026-10-06.md` (PR #23): its top-10 change list (§4) and the addendum of decisions from adaptbase-core (§5, including §5.6 after Fengze's review). Anthony settled the remaining choices on 2026-10-08 from side-by-side diagrams drawn on the live graph, each with the no-change option first. The adoption plan is adaptbase-core `_planning/to-do/ONTOLOGY-V1.2-ADOPTION-PLAN.md`. The migration is `scripts/migrations/v1_2_from_v1_1.py`, with the definitions seeded from `scripts/migrations/v1_2_definitions.json`; every rule cites the decision below.

Not in v1.2, on purpose: retiring Mechanism (review item 4: kept as it is, 807 nodes and 871 edges); the Solution-categories tier review and folding Supplier into Stakeholder (item 10: with the concept re-review); FEMA CRS / benefit-cost crosswalk labels (agreed, deferred); a Climate Bonds crosswalk (personal-use licence); the Weitz taxonomy as anything more than a completeness checklist.

### Decision 45: a plan's characterisation of a hazard lives on its ADDRESSES edge

`Hazard.frequency`, `severity`, `trend`, `return_period`, `climate_scenario`, `climate_scenario_other_description` and `projection_year` move to `ADDRESSES`, `Plan → Hazard` pair only. There is one Hazard node per hazard type, shared by every city and plan, so the node kept the first plan's statement and lost every other: coastal flood's `frequency` was "typically occur" (Berkeley's plan), while San Francisco's "approximately twice per year" and NYC's "1% annual chance" were lost. Live: 388 statements from 85 plans on 36 of the 50 nodes. The rule against this was decided on 2026-07-13 and Decisions 35/37 applied it to Solution, UrbanSystem, Barrier and Vulnerability; Hazard was the one catalog node left (review L-4).

**Alternative rejected:** `AFFECTED_BY` (Jurisdiction → Hazard) as a second destination, which the review first proposed. It is one edge per jurisdiction and hazard, shared by every plan for that city and by every reference dataset, so two plans' values would collide there: the same problem one level down. Not on `Action → Hazard` or `ResilienceGoal → Hazard` either.

### Decision 46: a plan's own hazard figures also go on ADDRESSES

`ADDRESSES` (Plan → Hazard) gains `indicators`: quantified figures the plan states (`{"flooded_area_square_miles": 440}`), as stated. 91 plan-extracted `AFFECTED_BY` edges carry such figures today; they are the plan's statement, so they follow Decision 45, and the `AFFECTED_BY` plan_documents entry (Decision 47) carries none.

### Decision 47: AFFECTED_BY holds one entry per source; reference data stays outside the graph

`AFFECTED_BY` gets a required `sources` object keyed by source id, each entry `kind: dataset | plan_document`. A dataset entry records the dataset version, the materiality rule (id, version) under which the hazard counts as material, the maps or indicators that passed and a score; the plan_documents entry records the datasets the plan cites. Entries are never merged or averaged, and each has its own evidence, so one source can be withdrawn without touching the others. The top-level `source_dataset` and `indicators` are removed.

Why: the 4,615 edges imported from WRI wrote `source`, not the required `source_dataset`; 23 plan-extracted edges used `source_dataset` to mean the dataset the plan cites; 113 edges are supported by WRI and a plan at once; and Probable Futures (CC BY 4.0) is being added beside WRI. One scalar cannot hold three sources.

With it, a design note: large quantitative reference data (climate projections, indicators at scale) lives in tables outside the graph, and the graph carries edges derived from it by a stated, versioned rule with per-source provenance. This is why Probable Futures adds no node type.

### Decision 48: Jurisdiction has one coordinate field

`geometry` (GeoJSON; a Wikidata P625 Point by default) is the only coordinate representation. Consumers wrote coordinates twice (a `geometry` Point on 143 jurisdictions, undeclared `latitude` / `longitude` on 1,061), and 67 of the 130 with both disagree, mostly because a same-named city's point was attached to the wrong node. The fix in a consumer is a reported backfill from the verified QID plus a misattribution worklist, never a copy. The polygon note changes from "deliberately excluded to avoid ODbL contamination" to "only from sources whose licence allows redistribution; never from OSM", so licensed boundaries can be used for area-weighted sampling. `climate_zone` names its source (Probable Futures' climate-zones map at 1.0 °C, by Köppen letter). `jurisdiction_kind` stays required and may be filled from Wikidata P31.

### Decision 49: Action.resilience_contribution

An optional enum: `adapted` (the action makes the acting party's own assets or activities resilient) or `enabling` (it builds the resilience of others). The split is the EU Taxonomy's (Regulation (EU) 2020/852, Art. 11 and 16), not the Climate Bonds Resilience Taxonomy's, so it carries no licence restriction. New block `enums.resilience_contribution`.

### Decision 50: a fact the ontology asked for twice is kept once

- `outcome_type` and `evidence_level` leave `PRODUCES` (Solution → Outcome) and `RESULTS_IN`; they live on the Outcome. Live: 12,390 edge values, 34 disagreeing with the node, 401 present only on the edge (a consumer copies those to the node before removing the edge key).
- `ISSUES.adoption_status` is removed: the dated `Plan.plan_status_observations` (Decision 40) is the home (review L-10).
- The five `IMPLEMENTED_IN` deployment properties are removed (review A-4; README item); a deployment's site is `Action DEPLOYED_IN Place`.
- `REDUCES.mechanism_of_reduction` loses `reduces_exposure` (that is `REDUCES_EXPOSURE`, at deployment grain since v0.8); `multi_pathway` becomes `both` (review L-13).
- **Kept:** `PRESCRIBES.implementation_stage`. The review (L-11) proposed dropping it, but Decision 40 has just given it dated observations; reversing that one version later is churn.
- Cardinalities corrected to match their own notes: `IMPLEMENTS`, `ISSUES`, `SUPERSEDES`, `IMPLEMENTED_BY` → many-to-many (review C-4; 55 Outcomes already have more than one producer under `PRODUCES` / `RESULTS_IN`, which stay one-to-many by definition).

### Decision 51: one "other names" field on every named type; identity hygiene

- `alternative_names` on every type whose nodes are named and matched by name: Stakeholder, FundingStream, Supplier, Mechanism, Barrier, EnablingCondition, Vulnerability, CapitalProject, Place and FinancialInstrument join Solution, Plan and Action; `Jurisdiction.aliases` is renamed to match. The fixed lists (Hazard, UrbanSystem, ResilienceGoal) keep their synonyms in their vocabulary files. Not added to Outcome, Indicator, ExposureUnit, PlanningData or FundingAllocation, which are described, not named.
- Anthony's reason, over the recommendation to wait: every merge absorbs a name, and keeping those names is knowledge that stops the next mention becoming a duplicate. Two conditions come with it: every name a merge adds is backed by its own evidence row, so undoing a bad merge removes its names (a wrong name otherwise repeats the wrong match on every later mention); and for registry types a name match proposes a candidate, never a merge, since identity stays on verified ids.
- `Place.place_type` gains `waterbody`, `street`, `facility`, `neighbourhood_area`, and `WITHIN` gains a `Place → Place` pair (review L-8).
- `ExposureUnit` and `Vulnerability` gain `name` (required) and `description`; `Stakeholder.name` becomes required (review L-7, C-5).

### Decision 54: Mechanism gets the other-description it was already told to use

`mechanism_type`'s note has said since v0.4 "use other + mechanism_type_other_description for outliers", but the property was never declared, so a consumer that polices keys against the ontology could not store the description. Found live on 2026-10-08, when the extractor started choosing from the list: 16 of 49 mechanisms chose `other` (composting, waste-to-biofuel, sedimentation, filtration, evaporation, disassembly) and none could say what. `mechanism_type_other_description` (string, optional) is declared like `vuln_type_other_description`. The clustering of those outliers around waste and water treatment is noted for the v1.3 vocabulary pass, not acted on here.

### Decision 52: provenance is the evidence store

`claim_ids` stays optional on every edge, and no `Claim` type is declared (review item 9 as amended by Fengze). In the consuming store, provenance is one evidence row per value: source chunk or URL, excerpt, method and `as_of`. Live, 0 of 80,493 edges carry `claim_ids` and importers reject the key; declaring it required would describe a field that is never filled. A design note records the rule.

### Decision 53: vocabularies — hazard definitions and one split; Solution-shaped urban systems retired

**Hazards.** Every hazard has a one-line definition that states its boundary with its nearest neighbour (heat_wave is a discrete multi-day event; extreme_hot_weather is a hotter season or climate). Live, a search for heat waves found 17 of the 53 plans that address heat, because the other 36 were filed under extreme hot weather. Shared `undrr_terms` are de-duplicated (no term belongs to two hazards). `water_stress` is added beside `drought` (a chronic gap between demand and supply, as against a temporary precipitation shortfall; Probable Futures' water-balance map links to it). `rcc.sea_level_rise`, "Sea Level Rise / Coastal Erosion", named two hazards; it keeps its id and now means sea level rise, and `coastal_erosion` is new. Of its 615 live links, 268 mention only sea level, 45 only erosion, 26 both and 276 neither in their stored excerpt; a consumer re-files them. **Ids are not renamed** (review C-9): `vector-borne_disease` and the other hyphenated or dotted ids are keys in consumers' crosswalks, importers and staged data, and nobody reading the graph sees them.

**Urban systems.** Every system has a definition, and one rule: an urban system is something a city has whether or not it adapts; a thing that is itself an intervention is a Solution. Ten terms are retired with `status: deprecated`, `deprecated_in` and `replaced_by` (the systems to use instead): green roofs and walls, permeable surfaces, constructed wetlands and bioswales, early warning, evacuation and sheltering, resilience hubs, hard engineering, disease monitoring, insurance markets, and vulnerable populations (a population group). Live, "Permeable pavements OPERATES_ON Permeable Surfaces" was a solution operating on itself; the ten carry 453 links. `cultural_heritage_sites`, `solid_waste_management` and `public_health_services` are added. **Not** the review's L-3: the two sectors with no subsectors (agriculture and food systems; emergency and disaster management) are in use as sector-level nodes (468 and 224 links) and stay.

**Bindings.** Four type-level bindings named enum blocks that do not exist (`ipcc_action_types`, `actor_type`, `condition_type`, `barrier_type`); they now name `ipcc_action_type`, `implementing_actor_type` and `enabling_condition_type` (Barrier and EnablingCondition share the six domains). Seven inline enums are bound to the block that already held their values; the inline values are kept and `scripts/check_ontology.py` fails if the two copies differ (review C-1, C-2).

**Checker.** `scripts/check_ontology.py` replaces the v0.3 LLM experiment as the repo's validator and runs on every PR (review P-10).

---

## Decision 44 (v1.1): site-level anchoring, and one path for a capital project's outcomes

- **`DEPLOYED_IN` may target `Place`** (ontology#13), from Action and from CapitalProject, beside the existing Jurisdiction target. Until now `Place` had one edge (`WITHIN` Jurisdiction), so a named site ("wetland restoration in the Carruthers Creek watershed", "flood-proofing Morningside Park") could not be tied to the action that happens there; 6–9% of CDP 2023 action rows name such a site. Fengze's option B (extend `DEPLOYED_IN`) over option A (a new `LOCATED_AT`): it is the same relation at a finer grain, and the existing multi-target pattern carries it. The Place keeps `WITHIN` its Jurisdiction for the city rollup.
- **`CapitalProject —PRODUCES→ Outcome` removed** (ontology#4). A capital project's outcomes go `CapitalProject —REALIZES→ Action —RESULTS_IN→ Outcome`, one path instead of two parallel ones. `PRODUCES` is again only the class-level `Solution → Outcome` edge; it keeps the IRI it shipped with (`ab:solutionProducesOutcome`), per Decision 34's rule that shipped IRIs are never renamed. In core, live `CapitalProject PRODUCES` edges are re-pointed through the realized Action where one exists; otherwise they stay as evidence until an Action is recorded.
- Net v1.1: 64 relationships, 50 predicate ids.

---

## Decisions 35–43 (v1.1): the single bump of 2026-10-06

**Date:** 2026-10-06
**Context:** adaptbase-core's October worklist item 4 asked for "one ontology bump" carrying every change the September–October research briefs had surfaced: Solution-as-catalog (core#321, ontology#20), plan goals on edges, status definitions and dated observations (ontology#18), the hazard vocabulary (ontology#19), and the financing model (core#298, #342). Fengze's change list (`review/V1.1-CHANGE-LIST.md`, PR #21) put eleven open decisions in one table. Anthony closed them on 2026-10-06 after consulting Fengze; the finance part was rebuilt rather than patched (`review/FINANCE-MODEL-PROPOSAL.md`). The migration is `scripts/migrations/v1_1_from_v1_0.py`; every rule in it cites the decision below that it implements.

Two rules sit behind all nine decisions: a catalog node never holds a value that depends on one place or one plan (that context lives on the Action or on the asserting edge), and a fact enters the graph at the precision its source states.

### Decision 35: Solution keeps only class-level properties; a governed concept list

A Solution property must be true of every deployment of the class. "Green roofs are structural/physical" passes; "green roofs were deployed in 2019" and "green roofs target low-income residents" fail. On 2026-10-01, 232 Solutions carried `year_of_deployment`, 45 `maturity_level`, 30 `equity_focus`, 46 `target_populations`, and 85–87% of those values sat on nodes nobody implements, most of them named single-place programmes typed as Solutions because the v1.0 hint invited "programs, or projects".

- Removed `year_of_deployment` (the fact is `Action.start_year`), `maturity_level` (class maturity is a query over Actions; a researched value may return later with criteria), `equity_focus` and `target_populations` (to Action, Decision 36).
- `description` is the class definition; chunk extraction stops writing it.
- Definition and `extract_hint` rewritten: a named programme, project, ordinance or pilot is an Action that IMPLEMENTS the class.
- New `vocabularies/solution-concepts.json`, bound to `Solution.concept_id`: the tier below the 12 categories and 101 subcategories, seeded (v0, 112 concepts) from the 115 CDP 2023 controlled action labels (every label is a concept or an alias of one), the names reused by two or more plans in the graph, and the subcategories that name a concrete intervention. Closed to the extractor (an unlisted class is emitted `proposed: true`), open through a maintainer-reviewed proposal queue; new entries arrive as a PR to this file. `tech_enabled` is not on the concept or the node (core#321 D7).
- `category_id`, `subcategory_id` and `ipcc_action_types` are **derived**: copied from the concept by the seeder when `concept_id` is set, never written by extraction, present exactly when the concept is. `category_id` was "required" at 1.7% fill; the required flag is dropped and the question goes away. Two writers (an extractor's category and a judge's concept on one node) were the risk; one writer removes it. The copy is stored, not resolved at read time, so category queries stay cheap; re-seeding is a step of every version adoption.
- `solution-categories.json` gains a `governance_and_policy` category (zoning, codes, mandates, retreat, governance bodies) and non-tech subcategories (resilience hubs, heat action planning, informal-settlement upgrading, water demand management). Vendor-grain subcategory names are kept for id stability in core's `vocabulary_terms`.

**Review of the concept list (2026-10-06).** Anthony reviewed the seeded list with a triage page (21 judgment calls, 37 boundary checks, 54 routine rows) and settled it on one rule: *if we can't classify it more narrowly, we shouldn't record it*. 112 → 101 concepts:

- Dropped as umbrellas: *Green infrastructure*, *Urban greening*, *Ecosystem-based adaptation*, *Critical infrastructure hardening*, *Economic and livelihood diversification*. A plan that names nothing narrower gets no Solution; its Action stays.
- Dropped as out of scope (mitigation or housing policy): *Solar photovoltaics*, *Renewable energy*, *Energy efficiency*, *Fleet electrification*, *Transit-oriented development*, *Affordable and climate-safe housing*. Battery storage and microgrids (backup power) stay.
- Dropped as another type: *Adaptation and resilience planning* (a Plan), *Climate risk and vulnerability assessment* (PlanningData), *Climate mainstreaming*; and *Fisheries management* (rural-sector rules).
- Ecosystem-based adaptation split, per Anthony's note: land use gets its own concept (*Adaptive land-use planning and management*, beside *Hazard-based zoning*), because land use is among a city government's strongest powers; forest management joins tree canopy (*Urban forest and tree canopy*); *Community-based natural resource management*, *Payments for ecosystem services* and *Species and genetic conservation* stand alone; soil conservation joins *Slope and erosion control*.
- Narrowed: *Air quality monitoring and management*, *Climate-sensitive disease surveillance and prevention*, *Food access and redistribution* (diet and procurement policy labels removed).
- 22 of the 115 CDP labels now map to no concept, each listed with its reason in the file's `unmapped_cdp_labels`; a CDP action carrying only those gets no `IMPLEMENTS`.
- **The list is provisional.** It will be reviewed again once every plan in the corpus has been extracted, against what plans actually prescribe: concepts proposed through the queue, Solutions left without a `concept_id`, the dropped umbrellas and the unmapped CDP labels. That revision is one versioned pass with its own decisions-log entry (README › Future ontology improvements; the file's `_revision_plan`).

**Alternatives rejected:** keeping `category_id` required and letting the migration fill it (core#321 §3.1: two writers); making it merely optional (ontology#20: leaves the derivation undeclared); resolving the three fields from the concept at read time (never stale, but every consumer breaks and every category query joins).

### Decision 36: equity intent lives on Action, as two properties

Where `equity_focus` and `target_populations` go once they leave Solution. Anthony's D3 position was the exposure triplet (`Action —REDUCES_EXPOSURE→ ExposureUnit —EXPERIENCES→ Vulnerability`, with `equity_focus` derived); Fengze's was two vocabulary-bound properties on Action. Chosen: the properties. "The cooling-centre programme is aimed at low-income seniors" is design intent, which plans state constantly; "the programme cut the number of seniors exposed to heat" is effect, which `REDUCES_EXPOSURE` asserts and plans rarely state. Routing intent through the triplet would mint an ExposureUnit per action and assert a reduction the text never made. Both homes use the `vulnerable-populations` vocabulary (`ExposureUnit.affected_group` already does), so they can be queried together, and a vocabulary-bound property can be lifted to edges later without loss. ExposureUnit and Vulnerability are untouched; their chain (`Hazard —EXPOSES→ ExposureUnit`, `SHIFTS_RISK_TO`, `Solution —REDUCES→ Vulnerability`) records risk assessment, not design intent. Cost: "who benefits?" reads two places. A population-group concept node stays a v1.2 candidate.

### Decision 37: deployment detail on edges, not on catalog nodes (core#321 D4, D5)

- `IMPLEMENTS` (Action → Solution) gains `scale_quantity`, `scale_unit`, `is_primary`. Not cost, status, year, equity or local wording: the Action already holds those (no duplicate data).
- `UrbanSystem.condition / capacity / service_coverage` → the `TARGETS` edge (all three source grains); `Barrier.severity_score / affected_stakeholder` → `FACES`; `Vulnerability.exposure_score / sensitivity_score / adaptive_capacity_score` → `EXPERIENCES`. Each described one city's instance of a shared node.
- `condition` becomes `enums.system_condition`.

### Decision 38: the plan's own name survives on PRESCRIBES; cited cases are Actions

- `PRESCRIBES` (Plan → Solution) gains `local_label` only: the plan's short name for the prescribed thing ("Cool Roofs for Communities"), kept when the mention folds onto a shared Solution. `local_text` was not added: the verbatim quote already lives in the evidence row behind `claim_ids`, and a second free-text slot on an edge drifts into a per-plan description. The same rule applies to the goal edges in Decision 41.
- A deployment that a plan cites in another city ("Rotterdam did this in 2015") is an Action in that city (`IMPLEMENTS` + `DEPLOYED_IN`), which Decision 39 makes possible. `IMPLEMENTED_IN` gains no `deployment_year`: there is one edge per (Solution, Jurisdiction), a city deploys a class many times, and a second cited year would be a conflict. (Its existing `deployment_context`, `zone_type`, `area_km2`, `population_density`, `land_use_type` have the same one-edge problem and are flagged for the same treatment in a later version.)

### Decision 39: Action without a parent Plan; status values defined; `is_pilot`; `alternative_names`

- Definition widened (core#231): "a specific activity that an actor has proposed, committed to or carried out in a particular place and timeframe"; a Plan is usual, not required. 2,567 of 12,663 Actions (20%) had no `SPECIFIES` on 2026-10-05.
- `Action.status` and `PRESCRIBES.implementation_stage` share `enums.action_status`, which carries a definition per value (the bare id list made the extractor return nothing for "no action to date"; adaptbase-core's `VALUE_GLOSSES` copy is deleted once these reach its prompts). Added `not_started` (declared, nothing done; `committed` now means adopted and resourced) and `on_hold` (began, paused). Both were being folded into `committed`, which under dated observations (Decision 40) hides exactly the stalled-action signal a progress report gives. `cancelled` added to `implementation_stage` for parity.
- `Action.is_pilot` (boolean, written only when true) instead of a `pilot` status value: pilot-ness is orthogonal to status. 219 Actions had "pilot" in the name.
- `alternative_names` on Action and Plan; the legacy key `aliases` written by core's promotion function is renamed to it (a forward migration of that function precedes the rename run: 35 Plans and 123 Solutions carried `aliases` on 2026-10-05).
- `action_kind` (ontology#18 §3) is withdrawn: the five kinds work inside the researcher, are not aligned with the IPCC action types already bound on Solution, and have no measured agreement.

### Decision 40: progress-type properties are dated observations

A status is true as of a date. v1.0 kept one undated scalar, promotion kept the first value, and a newer value was filed as a conflict; the CDP status refresh and the Houston status brief were about to produce second observations at scale. Every progress-type property now has a sibling `<property>_observations: array<object{value, as_of, as_of_basis, source_type, claim_ids}>`, and the scalar is derived (latest `as_of`; on a tie, the existing value). `as_of` is the date the status describes, not the document date; `as_of_basis` (stated | document_date | reporting_cycle) says how the date is known, so two observations are compared on their bases, not only their dates. Covered: `Action.status`, `Action.financing_status`, `CapitalProject.construction_phase`, `CapitalProject.financing_status`, `Plan.plan_status`, `PRESCRIBES.implementation_stage`, `FundingAllocation.funding_status`. `Plan.plan_status` becomes an enum (`draft | adopted | under_review | superseded | expired`) so a series of it can be compared. Shape chosen: on the node (the `array<object>` precedent is `WORKS_BY.technical_components`; the source of a status is often not a graph entity, e.g. a committee agenda pack). Rejected: a `Plan —REPORTS_ON→ Action {status, as_of}` edge, which needs progress reports to be Plans. Properties that already pair a value with a year (`Jurisdiction.population` + `population_year`, `Indicator.measured_value` + `recorded_year`) are dated snapshots and stay as they are.

### Decision 41: plan goal wording on the instance-grain goal edges only

`SETS` (Plan → ResilienceGoal), `PURSUES` (Action → ResilienceGoal) and `DEMONSTRATES_PROGRESS_ON` (Outcome → ResilienceGoal) gain `local_label`: the plan's own goal wording ("Goal WR1: Live with water") kept when it is mapped to one of the 22 CRF goals. 66 / 179 / 24 edges had been rejected for carrying it. `CONTRIBUTES_TO` (Solution → ResilienceGoal) gets **nothing**: both ends are shared nodes, so one label slot would carry Houston's wording for every city's green roofs. Its existing free-text `contribution_description` is restricted to class-level text ("green roofs absorb rainfall, reducing runoff"), the same treatment Decision 35 gives `Solution.description`; and its definition's reference to a non-existent `TARGETS_GOAL` edge is corrected to `PURSUES`. Where a rejected `CONTRIBUTES_TO` started from a "Solution" that is really a named programme, the Decision 35 retype turns it into `PURSUES` and the wording lands there.

### Decision 42: no flood parent, and the urban heat island is not a hazard; the ResilienceGoal hint

ontology#19 asked for three things. Anthony took one and declined two (2026-10-06).

- **Taken:** the `ResilienceGoal` `extract_hint` now excludes a plan's own goal numbers, headings and pillars (78% of ResilienceGoal rejects were these; their wording now has a home in Decision 41).
- **Declined: a parent `Flood` term** above the four flood leaves. A generic "flooding" is not folded into a flood type, and the vocabulary gets no parent to hold it. The 190 generic flood units (1,523 staged edges in 88 plans) stay unpromoted; they can be re-judged against the leaves or re-extracted later, but not promoted to a parent that does not exist. The Hazard hint now says so.
- **Declined: "urban heat island" as a synonym of *Extreme hot weather*.** The urban heat island is not a hazard: it is an urban condition that amplifies heat. The v1.0 hints used it as a hazard example (`Hazard`, `MITIGATES`, `PRODUCES`, `ADDRESSES`); v1.1 removes those examples and the Hazard hint says not to emit it as a Hazard. The hazard is the heat the text describes. Measures that cool the city stay Solutions (cool roofs, urban forest and tree canopy, cool pavement), and heat island mapping stays a Solution concept (*Urban heat mapping*).
- No parent for "storms" or "extreme weather" either.

### Decision 43: the finance model rebuilt around FundingAllocation (replaces core#298 O1–O5 and #342 §12)

The extraction exists so that patterns can be read across cities: what share each city funds federally, who borrows and who pays as they go, which programmes fund the most adaptation, where the gap is. Three v1.0 faults blocked that: `financing_model` mixed *who pays* and *in what form* on one axis; every mention of a kind ("grant", "PPP") became its own `FinancialInstrument` node (75 nodes named "grant"); and `amount_usd` sat on funders and instruments that other cities share. A fourth: the funding fact was an edge keyed (action, FUNDED_BY, funder), so two awards in two years held one amount, and one award paying for three actions was copied and summed three times. Full rationale and worked examples: `review/FINANCE-MODEL-PROPOSAL.md`.

- **Nodes.** Organisations that give money are `Stakeholder` (core#298 §4.1; governments pay as Stakeholders, never as Jurisdictions, #342 §13 2a). `FinancingSource` is renamed **`FundingStream`** and narrowed to a named pot of money with an owner (HMGP, Green Climate Fund, Oakland General Fund, Measure FF); `source_type` becomes `stream_type`, `amount_usd` becomes `max_award` + currency. New **`FundingAllocation`**: one flow of money as a source states it, carrying `amount`, `currency`, `amount_qualifier`, period, `funding_status` (a dated series), and the two comparison axes. `FinancialInstrument` is narrowed to one specific issued instrument (a bond issue, a loan, a lease); `amount_usd` and free-text `issuer` removed.
- **Generic kinds are never nodes.** "Grants", "a loan", "ground lease", "PPP" are enum values on the allocation. This reverses the 2026-10-05 choice in #342 §12.1 (one shared `FinancialInstrument` node per kind): core#298 already makes a generic *funder* a property, and one rule means every "share of actions using bonds" is one `GROUP BY` instead of a union of enum values with nodes-of-kind.
- **Two closed axes replace `financing_model`** (deprecated, each value mapped in `enums.json`): `source_tier` (local_government | regional_or_state | national | international_multilateral | private | philanthropic | utility_ratepayer | mixed) and `instrument_class` (grant | debt | own_revenue | fee_or_levy | tax_based | private_investment | public_private_partnership | risk_transfer | land_or_in_kind | blended | other), with the 22 `instrument_type` values nested under the classes (`loan`, `tax_abatement`, `insurance`, `ground_lease` added; community land trust, developer agreement and investment fund deliberately not).
- **Edges.** `FundingAllocation —FUNDS→ Action | CapitalProject {share_percent}`; `—PROVIDED_BY→ Stakeholder | FundingStream`; `—USES_INSTRUMENT→ FinancialInstrument` (retargeted from Action / CapitalProject); `FundingStream —ADMINISTERED_BY→ Stakeholder | Jurisdiction`; `FinancialInstrument —ISSUED_BY→ Stakeholder`. Retired: `FUNDED_BY` (both grains), `USES_INSTRUMENT` from Action and CapitalProject, `CHANNELS_THROUGH` (0 live edges). `CONTINGENT_ON` unchanged. Net: 60 → 63 relationships, 48 → 50 predicate ids.
- **Why a node and not edge properties (core#298 §4.4):** one award to several actions is the common case (Anthony, 2026-10-06), and a bare "funded through grants" then also has one home (an allocation with no `PROVIDED_BY`) instead of a separate `Action.funding_types[]` property, so every funding query reads one node type. Cost: one more hop for "who funds this action", flattened by a `v_action_funding` view in core; 930 staged `FUNDED_BY` / `CHANNELS_THROUGH` edges rewritten in a tracked run (no re-extraction; the evidence rows hold every value).
- **Not in v1.1:** a `FundingAward` registry with external ids (USAspending, SAM); currency conversion (read-time, with a dated rate); repayment flows beyond the existing debt-service properties; delivery arrangements (developer agreements, land trusts) as finance.

---

## Decision 34 (v1.0): Migrate ontology source to JSON-LD

**Date:** 2026-08-18
**Context:** The ontology was a proprietary JSON structure readable only by this repo's own viewer/editor. Making the source format JSON-LD lets it stand as a real linked-data artifact — no sync layer, no dual-source maintenance — with OWL/Turtle/SKOS exports generated in CI from the same source rather than hand-maintained separately. Planned in `ONTOLOGY-JSONLD-CONVERSION.md` (2026-05-07); that doc sat untouched through five schema versions (v0.4-v0.7) before this migration executed against it, so several of its factual claims (duplicate-predicate-id count, `claim_ids` coverage, the illustrative `@context`) were stale by the time the work started — corrections are inline in that doc, dated 2026-08-18.

### Decision

New source files: `ontology/context.jsonld` (shared context, `ab:`/`abv:` namespaces), `ontology/ontology-v1.0.jsonld` (replaces `ontology-v0.8.json` as the live source; v0.8.json and all prior versions stay as immutable archive snapshots, browsable via the version dropdown), `ontology/vocabularies/*.jsonld` (8 files, `.jsonld` extension chosen over keeping `.json`). Every type gets `@id`/`@type: owl:Class`; every relationship gets `@id`/`@type: owl:ObjectProperty` per the naming rule below; every vocabulary file gets `skos:ConceptScheme`/`skos:Concept` typing. Existing field names and their literal values are unchanged throughout — `id`, `label`, `source`, `target`, etc. still hold exactly what the viewer already reads; JSON-LD keys are additive.

**Relationship `@id` naming rule**, applied to all 48 predicate ids (not only the 10 that need it today): every predicate gets an umbrella IRI, `ab:` + camelCase(predicate id) — e.g. `ab:deployedIn` — as the declared `owl:ObjectProperty`. The 10 predicates with more than one `(source, target)` row (`ADDRESSES`×3, `DEPLOYED_IN`, `FUNDED_BY`, `GOVERNS`, `IMPLEMENTED_BY`, `PRODUCES`, `SPECIFIES`, `TARGETS`×3, `USES_INSTRUMENT`, `WITHIN` — 10 groups, unchanged by the v0.8 re-anchor, up from 5 when the conversion doc was written and 7 after v0.5.0) each additionally get a specific IRI, `ab:{source}{Predicate}{Target}` — e.g. `ab:actionDeployedInJurisdiction` — declared `rdfs:subPropertyOf` the umbrella. Minting the umbrella for all 48 up front (not only the 10 duplicated today) means a currently-unique predicate that later gains a second row never needs its shipped IRI renamed.

**Two bugs found and fixed in the source data as part of building the context**, not merely JSON-LD modeling concerns:
- Properties bound to a controlled vocabulary used three inconsistent shapes: 21 as bare `"vocabulary": "<id>"`, 10 as `"vocabulary_binding": {"vocab", "field"}`, and one — `USES_INSTRUMENT(CapitalProject).financing_model` — as a malformed `"vocab": "<id>"`. The viewer's `inspector.js` only reads `vocabulary_binding`, falling back to `vocabulary`; it never reads `vocab`, so that one property's enum options were silently not rendering. Normalized: the 6 bare `"vocabulary": "enums"` uses (relying on an unwritten property-id-matches-block-name convention) and the 1 `"vocab"` typo were converted to explicit `vocabulary_binding`. The 15 uses that name a real standalone vocab file are unchanged.
- `Outcome.beneficiary_program` carried a `"vocabulary": "enums"` pointer to a block that doesn't exist in `enums.json` (its values are inline) — the same stale-pointer bug already fixed once for `UrbanSystem` in v0.4.1. Fixed the same way: dropped the pointer, kept the inline values.

**`vocabularies[]` manifest expanded from 7 to 27 rows.** It previously had exactly one row for all of `enums.json` (`bound_to: ["various"]`), leaving its 20 individually-meaningful blocks (`financing_model`, `instrument_type`, …) undiscoverable at the metadata layer, and no row at all for `jurisdiction-kind.json`. Rather than split `enums.json` into 20 files — its blocks are flat 3-18-value picklists with no independent versioning story, unlike the six standalone taxonomies (109-739 lines each, hierarchical, crosswalked against external standards) — the manifest now lists each block individually (`abv:enums-<block>`, `skos:ConceptScheme`) while the file stays physically one. `enums.json`'s 20 blocks are dynamically-named top-level keys rather than an array under one field name like every other vocab file, so its `.jsonld` conversion layers a file-local `@vocab` fallback on top of the shared context instead of trying to enumerate 20 block names as static context terms.

**`source`/`target`/`vocabulary` needed explicit resolved keys, not `@context`-driven `@type: "@id"` coercion.** Their literal values (`"Solution"`, `"hazards"`, …) have to stay exactly as the viewer already reads them, but under `@type: "@id"` those bare strings resolve *relative to the document's base URI*, not through the `ab:`/`abv:` prefixes — producing garbage IRIs. Fixed by having the migration script emit already-resolved `rdfs:domain`, `rdfs:range`, and `ab:boundToVocabulary` keys directly alongside the untouched literal fields.

### Verification

All three exports (`ontology.ttl`, `ontology.owl`, `vocabularies.ttl`, 3,042 + 3,323 triples) round-trip parse clean with rdflib. Viewer smoke-tested against `ontology-v1.0.jsonld`: same 21 nodes / 60 edges as v0.8, vocab tag resolution unaffected (loader still reads the original `.json` vocab files, untouched), zero console errors, zero `ontology-adapter.js` code changes needed — it reads plain fields (`type.id`, `rel.source`, etc.) and was already ignoring `@`-prefixed keys.

### Scope not covered by this decision

Editor rebuild (`editor-app.js`/`editor-server.py` preserving `@`-keys on save) and documentation/content-negotiation/download-button polish are deferred to a later pass — independent of the core migration, don't block it. `scripts/export/generate_exports.py` runs in CI (`.github/workflows/pages.yml`, added as a step before the existing Pages artifact upload) on every push to `main`; `exports/` is gitignored, never committed.

---

## Decision 33 (v0.8): Catalog-node edge re-anchoring — deployment facts move to Action grain

**Date:** 2026-08-13
**Context:** In the AdaptBase knowledge graph, catalog-type entities (Solution, Hazard, UrbanSystem, …) merge by normalized name: one "Green infrastructure" node is deliberately shared by every city that mentions the concept (48 cities on that node alone; 115 CDP-seeded category Solutions carry 94.1% of all 2,255 `IMPLEMENTS` edges). The graph's identity guardrails already forbid context-dependent *properties* on shared nodes, but nothing forbade context-dependent *edges* — and a two-hop traversal through a shared node silently transfers one city's facts to every other city touching the same concept ("What finances coastal-flood adaptation in Legazpi City?" → "Miami Forever Bond", via `Action ─IMPLEMENTS→ Solution ─USES_INSTRUMENT→ FinancialInstrument`). Reported as adaptbase-core issue #170 / audit memo `SUPERNODE-EDGE-LEAKAGE-20260810`; every catalog-touching edge family was then enumerated against both the live graph and the pending-extraction staging tables and judged one by one against real evidence spans (adaptbase-core `_planning/to-do/CATALOG-EDGE-REANCHOR-PLAN.md`).

### Decision

Bump to **v0.8** (minor — schema change). Seven edge rows whose extracted facts are always one deployment's context move off the shared Solution node to the instance-grain `Action`; the deliberately class-level channels stay, guarded by precedence rules. **60 edges → 60 edges; 48 predicate ids unchanged.**

**Re-anchored (source Solution → Action):** `USES_INSTRUMENT → FinancialInstrument` (financing is always one deployment's fact; the new row drops `share_percent` — an Action has no project-total — and gains `financing_model`, completing the action-grain financing triangle with the v0.6 `Action FUNDED_BY FinancingSource`), `IMPLEMENTED_BY → Stakeholder` (the name-merged node destroys the boundary between co-implementers of one deployment and unrelated cities' implementers; `is_lead` semantics survive the move; CapitalProject variant unchanged), `GENERATES → PlanningData` (every extracted object is a city-specific dataset; the class-level reading is tautological), `REDUCES_EXPOSURE → ExposureUnit` (the AR6 triad's only instance-target edge; `MITIGATES`/`REDUCES` keep the class layer intact), `SHIFTS_RISK_TO → ExposureUnit` (REDUCES_EXPOSURE's maladaptation mirror — same signature, same argument: who a deployment displaces risk onto is that deployment's fact, and its own extract-hint example is a deployment claim. Absent from the nine audited families only because the enumeration was volume-driven and this edge has zero live and zero staged rows — verified by direct query — so re-anchoring now is the cheapest possible moment: no backfill, no quarantine. Left uncut, it would be the one remaining instance-target signature on Solution, free to fill unnoticed the day extraction first emits it).

**Re-targeted (target Solution → Action):** `Stakeholder PARTICIPATES_IN` (designed partner of IMPLEMENTED_BY — lead and non-lead involvement must sit at the same grain; the largest pending extraction family), `Supplier SUPPLIES` (extracted facts are one city's procurement relations; vendor-to-class views remain derivable via `SUPPLIES` + `IMPLEMENTS` aggregation).

### Kept, with rules

- **`PRODUCES` (Solution → Outcome)** — deliberately class-level by design, paired with `RESULTS_IN` at instance grain; "cool roofs reduce AC load by as much as 55%" is legitimate shared knowledge. A blanket re-anchor would destroy the class-knowledge channel. New extract-hint precedence rule (both directions): measured single-deployment results go to `RESULTS_IN` from the implementing Action. Note the discriminator is claim aboutness (typicality/tense), **not** the presence of a number — class knowledge carries numbers too.
- **`IMPLEMENTED_IN` (Solution → Jurisdiction)** — *not* a leak: the context IS the object ("affordable housing implemented in NYC" is self-contextualizing), and it is the designed replication-tracking channel. New precedence rule: prefer `Action DEPLOYED_IN` when a concrete action exists; consumers union both paths.
- **`EXPOSES` (Hazard → ExposureUnit)** — the assertion is not an action's fact and EXPOSES is the UNDRR risk-pathway core, but ExposureUnit is instance-typed and place-bound while Hazard has the graph's largest fan-in. Fixed by closing a triangle the ontology already designed: `ExposureUnit ─LOCATED_IN→ Jurisdiction` becomes the anchor for city-scoped exposure queries (pipelines auto-emit it when the source document carries a `wikidata_qid`), so queries need not traverse the shared Hazard node.
- **`FUNDED_BY` (both variants) and the financing triangle** — retained as-is. Evidence spans are dominated by source-only facts ("municipal funds", "internal staff time") where an instrument path has no first hop, and path inference through a pooled instrument gives only pool-level attribution. Extractors record only the triangle sides the text asserts; consumers aggregate amounts through a single lens to avoid double-counting.

Catalog↔catalog laterals (`WORKS_BY`, `OPERATES_ON`, `REQUIRES`, `MITIGATES`, `REDUCES`, `CONTRIBUTES_TO`, `DEPENDS_ON`, `BLOCKS`, `SHAPES`, `ResilienceGoal ADDRESSES`) transfer no named instance and are untouched. The other five catalog types (UrbanSystem, ResilienceGoal, Mechanism, EnablingCondition, Vulnerability) audited clean.

### Why re-anchor rather than annotate

The alternative — keeping the edges and recording jurisdiction context in edge properties — fails structurally: the leak is topological, so every consumer (recursive CTEs, `find_path`, LLM traversal) would need its own filtering rule, and any one that forgets serves wrong answers. Moving the edge to the instance grain makes the wrong query inexpressible.

### Implications

- **Typing pressure is structural.** After the cuts, a named city program mistyped as Solution has no legal edge for its deployment facts — extraction either retypes it as Action (making every deployment edge legal) or cannot emit the fact. The schema teaches this zero-shot; no typing hints were added (2026-08-11 call: rules only, no instance examples in hints).
- Downstream (adaptbase-core): `predicate_edges` seed migration (additions via generator, removals handwritten, forward-only); staged Solution-source edges in the cut families will fail promotion validation and quarantine (~1,500 pending — expected, not a regression); live legacy edges (~190) stay in place with full `evidence` provenance until a separate reversible backfill re-points them via the implementing Action.
- The viewer keys edges by id+source+target, so the six moved rows render as new signatures under existing predicate ids; no viewer changes needed.

---

## Decision 32 (v0.7): Merge GovernanceStructure into Stakeholder

**Date:** 2026-07-07
**Context:** Gold-annotation review of AI-classified extractions (Greater Christchurch Resilience Strategy corpus) surfaced a systematic classification fork. For a named public agency like the NZ Earthquake Commission, both type definitions claim the entity — `Stakeholder` explicitly includes "government agencies" and `GovernanceStructure` explicitly includes "public agencies" (`structure_type: public_agency`). Classifiers resolve the tie pragmatically: `Stakeholder` participates in 8 relationship signatures (`IMPLEMENTED_BY` ×2, `PARTICIPATES_IN`, `ISSUES`, `ENGAGES`, `COORDINATES_WITH`, `COMMISSIONED_BY`, `GOVERNS → Jurisdiction`, `MEMBER_OF`), while `GovernanceStructure` participates in only 2 (`GOVERNS → Plan`, target of `MEMBER_OF`). Typing an agency as GovernanceStructure strands it from `IMPLEMENTED_BY` and every other actor edge; annotation data even showed schema-violating `IMPLEMENTED_BY → GovernanceStructure` triplets as models tried to have it both ways.

### Decision

Bump to **v0.7** (minor — schema change). Remove the `GovernanceStructure` type and fold it into `Stakeholder`, reversing Decision 22's call ("GovernanceStructure as a separate type", v0.3). This applies the ontology's own core principle — classify by identity, express function through relationships — to actors: a governance body's identity is *organization* (Stakeholder); its governance mandate is a *function*, now carried by edges and optional properties.

- **Stakeholder gains optional properties:** `org_form` (enum: `interagency_body`, `public_agency`, `advisory_committee`, `task_force`, `public_private_partnership`, `other` — the former `structure_type`), `org_form_other_description`, `authority_level` (`advisory`/`regulatory`/`operational`/`other`), `authority_level_other_description`, `mandate_description`.
- **`GOVERNS` (GovernanceStructure → Plan) retargeted to Stakeholder → Plan**, coexisting with `GOVERNS` (Stakeholder → Jurisdiction) under the established duplicate-id convention (Decision 30).
- **`MEMBER_OF` (Stakeholder → GovernanceStructure) retargeted to Stakeholder → Stakeholder** — standard org-to-org membership; composition queries over task forces and committees work unchanged.

### Why merge rather than narrow

The alternative — keeping GovernanceStructure but restricting it to multi-party arrangements (dropping `public_agency` from its enum) — preserves the v0.3 peer-review intent but keeps the annotation fork alive: plans routinely treat task forces as actors ("the Task Force will oversee…"), so even narrowly-scoped GovernanceStructure nodes want Stakeholder's edges. Two types with overlapping extents produce systematic inter-annotator disagreement that poisons gold data. The governance semantics the v0.3 review asked for (formal mandate, authority level, plan oversight) survive intact as properties plus the `GOVERNS → Plan` edge.

### Implications

- Downstream extractors/annotation tooling should map existing `GovernanceStructure` instances to `Stakeholder` with `org_form` set from `structure_type` and `authority_level`/`mandate_description` carried over.
- The viewer's cluster mapping retains the `GovernanceStructure → Context` entry so pre-v0.7 ontology versions still render.
- Type count drops from 22 to 21; relationship count stays 60 (two edges retargeted, none added or removed).

---

## Decision 31 (v0.6.1): CDP hazard value crosswalk

**Date:** 2026-07-01
**Context:** Decision 30 (v0.6) added the `Action ADDRESSES Hazard` and `ResilienceGoal ADDRESSES Hazard` edges so CDP's action/goal-grain hazard tags could be represented structurally. That decision covered the edge *shape* but not whether the raw CDP hazard strings actually resolve to `hazard_id` values. Checking against the 2024 fact table (`research/resources/CDP_cities_adaptation_fact_table/`, 5,552 actions) showed `action_hazards_en` and `goal_hazards` share a closed enum of 23 controlled values (plus a sentinel and a long tail of free-text write-ins) that had never been crosswalked to `hazards.json`.

### Decision

Bump to **v0.6.1** (patch — vocabulary/metadata addition, no schema change). Add `ontology/vocabularies/cdp-hazard-crosswalk.json`, mapping each of the 23 controlled CDP hazard values to one or more `hazard_id`s, tagged with a `match_type`: `exact` (17), `broader` (4, one CDP value spans a whole `c40_arup_category` cluster), `ambiguous` (2, unresolvable without the paired action text), `partial` (1), or `gap` (1, no hazard-side analog). The sentinel `Action does not address hazard` is documented under `excluded_values`, not mapped. See `framework-crosswalk.md` section 3 ("CDP hazard value crosswalk") for the summary table.

### Why a separate crosswalk file rather than editing `hazards.json`

`hazards.json`'s existing `c40_arup_category` and `undrr_terms` fields already serve as crosswalks to other frameworks (C40/Arup, UNDRR HIPs source-text matching); overloading them with CDP's specific disclosure strings would conflate three different external vocabularies inside one hazard vocabulary file. A dedicated crosswalk file keeps `hazards.json` framework-agnostic and makes the CDP-specific mapping independently versionable.

### Known gap surfaced, not fixed here

CDP treats `Drought` and `Water stress` as distinct disclosure values, but hazards.json's single `drought` hazard_id already carries `water stress` / `water shortage` as `undrr_terms`, so both collapse onto the same `hazard_id`. Splitting them into distinct hazards would be a `hazards.json` schema change (minor version bump), not a crosswalk fix — left as a future item rather than done opportunistically here.

### Implications / not done

- No changes to `types`, `relationships`, or `hazards.json` — this is additive vocabulary/metadata work only.
- The ~440 free-text `Other: ...` write-in values (many non-English) are explicitly out of scope; they'd need individual triage if ever ingested, not a table entry each.

---

## Decision 30 (v0.6): Action-, goal-, and project-level edges for CDP / 2024 fact-table data; land the FUNDED_BY relationship

**Date:** 2026-06-30
**Context:** CDP city-action records and the 2024 resilience "fact table" tag hazards, sectors, and funders at the **action** and **resilience-goal** grain. The ontology could previously express these only at the **plan** grain (`Plan ADDRESSES Hazard`, `Plan TARGETS UrbanSystem`) or via the solution path (`Solution OPERATES_ON UrbanSystem`, `Solution MITIGATES Hazard`). So an action that addresses a hazard, a goal that targets a hazard, an action that names a funder, or a capital project whose system domain is known were all either downgraded to a plan-level statement, mis-attributed, or buried in a property. Most CDP actions are free-text operational actions that cannot be resolved to a canonical `Solution`, so an `Action → Solution → …` path is not a viable carrier for these fields.

### Decision

Bump to **v0.6** (minor — schema change). Add six relationship rows, **reusing existing relationship ids** across new `(source, target)` pairs. The viewer and graph model key edges by `id + source + target` (see `viewer/scripts/ontology-adapter.js`), and v0.2 already established this duplicate-id pattern (`DEPLOYED_IN`, `SPECIFIES`, `USES_INSTRUMENT`, `PRODUCES`, `IMPLEMENTED_BY`), so the grains coexist cleanly.

| CDP / 2024 fact-table field | New edge | Grain |
|---|---|---|
| `climate_hazard_s_that_action` | `ADDRESSES` (Action → Hazard) | action |
| `goal_hazards` | `ADDRESSES` (ResilienceGoal → Hazard) | resilience goal |
| `sectors_adaptation_action` | `TARGETS` (Action → UrbanSystem) | action |
| `project_area` | `TARGETS` (CapitalProject → UrbanSystem) | capital project |
| `funding_source_s` | `FUNDED_BY` (Action → FinancingSource) | action |
| — (latent bug fix) | `FUNDED_BY` (CapitalProject → FinancingSource) | capital project |

### Why reuse `ADDRESSES` / `TARGETS` rather than mint new ids

`ADDRESSES` already means "this thing identifies/targets this hazard" and `TARGETS` already means "this thing focuses on this urban system." The action/goal/project versions are the same semantics at a finer grain; distinguishing them by `source` (not by a new id like `ACTION_ADDRESSES`) keeps the relationship vocabulary small and matches the established duplicate-id convention. The `Action`/`ResilienceGoal` `ADDRESSES Hazard` rows deliberately omit `assessment_scope`/`assessment_year` — those are plan-assessment concepts that don't apply at the action/goal grain.

### Why `CapitalProject TARGETS UrbanSystem` reverses part of Decision 28

The v0.2 "CapitalProject Edge Economy" decision deliberately omitted a direct `CapitalProject → UrbanSystem` edge and collapsed system domain into the `asset_class` property, reasoning it was reachable via `REALIZES Action → IMPLEMENTS Solution → OPERATES_ON UrbanSystem`. In practice that path rarely resolves (most CIP/CDP project rows never reach a canonical Solution), and `asset_class` is a coarse local annotation, not a queryable graph edge. CDP `project_area` gives the system domain directly. v0.6 therefore adds the direct edge using `TARGETS` (program-grain "focuses on this system"), **not** `OPERATES_ON` (Solution-grain "deployed within/modifies"). `asset_class` is retained alongside the edge as the budget-document's own annotation.

### Why land `FUNDED_BY` now

`FUNDED_BY` was referenced in v0.2's `change_history`, the "Resilience Finance — Five-Axis Split" design note, and the `CapitalProject USES_INSTRUMENT` notes — all stating `CapitalProject FUNDED_BY FinancingSource` — but **no `FUNDED_BY` relationship object was ever added to the relationships array** (Decision 28 claimed it; it was never implemented). Adding the requested `Action FUNDED_BY FinancingSource` is the moment to also land the long-referenced `CapitalProject FUNDED_BY FinancingSource` row, completing the documented financing chain `FinancingSource ←FUNDED_BY← CapitalProject →USES_INSTRUMENT→ FinancialInstrument ←CHANNELS_THROUGH← FinancingSource`. `FUNDED_BY` names *who provides the money*; `USES_INSTRUMENT` names *the structural form of the capital* — they are complementary, not redundant.

### Also corrected

Stale metadata counts: `relationships_count` 51 → 60 (the v0.5.1 array already held 54 rows but declared 51; +6 new v0.6 rows) and `types_count` 21 → 22 (`Place`, added in v0.5.0, was never counted).

### Implications / not done

- No new entity types, vocabularies, or enum values; no viewer code changes (rendering is generic and all six entities already have cluster assignments).
- Provenance: every new row carries `claim_ids` (optional), consistent with the action/plan-grain convention.

---

## Decision 29 (v0.5.0): Location → Jurisdiction rename + Place entity + Wikidata QID as canonical PK

**Date:** 2026-05-15  
**Context:** Replacing the legacy `loc_id` / `cities.csv` lookup system with a proper geographic entity model. The WRI 980-city dataset used arbitrary integers (`loc_id`) as join keys — non-standard, not resolvable externally, limiting. Climate adaptation literature overwhelmingly references jurisdictions (cities, districts, regions), with non-jurisdictional geographic features (watersheds, corridors) as a minority case.

### Decision

Bump to **v0.5.0** (minor — schema change). Four coordinated changes:

**A. Rename `Location` → `Jurisdiction`** — reflects that the vast majority of geographic entities in adaptation planning are governed territories. Updated definition, extract_hint, and all inbound relationships (IMPLEMENTED_IN, COVERS, DEPLOYED_IN, LOCATED_IN, WITHIN).

**B. Rework Jurisdiction properties:**
- **Added:** `wikidata_qid` (canonical PK, required), `jurisdiction_kind` (vocabulary-bound, required), `admin_level` (OSM-style integer hint), `name_local`, `iso_3166_2`, `country_iso` (replaces `country`), `codes` (object: osm_relation_id, geonames_id, gadm_gid, oecd_fua_code), `aliases`, `population_year`
- **Kept:** `name`, `population`, `climate_zone`, `coastal_status`, `income_classification`, `geometry` (redefined as centroid Point only from Wikidata P625)
- **Dropped:** `loc_id` (replaced by wikidata_qid), `deployment_context` (vague, unused), `region` (redundant with admin hierarchy via WITHIN), `location_type` (replaced by jurisdiction_kind vocabulary)

**C. New entity: `Place`** — lightweight type for non-jurisdictional geographic features (watershed, corridor, coastline, site, park, infrastructure_zone). Properties: name (required), place_type (enum, required), geometry, description, wikidata_qid (optional). Linked to containing Jurisdiction via WITHIN.

**D. New relationship: `GOVERNS` (Stakeholder → Jurisdiction)** — models the city-as-institution (Stakeholder, e.g. "City of Miami") governing the city-as-place (Jurisdiction, e.g. "Miami, FL"). This dual modeling is intentional: spatial properties and institutional properties do not belong on the same node.

### Why Wikidata QID as canonical PK

1. **Globally unique** — no collisions, no local integer sequences
2. **CC0 licensed** — zero risk of license contamination
3. **Built-in crosswalks** — ISO 3166, GeoNames, OSM, GADM via Wikidata properties
4. **Resolvable** — any QID can be dereferenced to structured data via SPARQL
5. **Community maintained** — far more durable than any single research dataset

### Why one Jurisdiction type with vocabulary, not class hierarchy

A class hierarchy (City extends Jurisdiction, County extends Jurisdiction, etc.) would:
- Bloat the type list with 15+ near-identical entity structures
- Require promotion/demotion when classifications are debated
- Force extraction models to commit to a class at entity-creation time

Instead: a single `Jurisdiction` type with `jurisdiction_kind` (vocabulary-bound) that can be updated without schema changes, and `admin_level` as a loose ordering hint.

### Why admin_level is a loose hint, not strict hierarchy

OSM admin_levels vary by country (admin_level=6 is a county in the US, a municipality in Germany). We store it as a numeric hint for display/sorting but do NOT enforce hierarchy from it — the WITHIN relationship carries the actual topology.

### ODbL avoidance

OSM relation IDs are stored as passive pointers (`codes.osm_relation_id`) — no geometry, tag data, or derived attributes imported. This keeps all AdaptBase data unencumbered by ODbL share-alike requirements.

### Alternatives considered

- **Option A: Keep Location, add Jurisdiction as separate type** — rejected; would require disambiguating which type to use for cities, creating confusion.
- **Option B: Split into Place + Government** — rejected; overly abstract for the domain. Most geographic entities in adaptation literature ARE jurisdictions.
- **Option C (chosen): Rename Location → Jurisdiction, add Place for non-jurisdictional** — cleanest separation, zero rewiring cost (no Location data exists in DB yet).

---

## Decision 28 (v0.2): Resilience finance extension — CapitalProject entity, debt-service properties, multi-source funding stack via USES_INSTRUMENT/CHANNELS_THROUGH, monetized co-benefits

**Date:** 2026-05-05
**Context:** Meeting with Andy Salkin (Resilient Cities Catalyst), NYC, 5 May 2026. Salkin's brief: help cities prioritize resilience spending in their Capital Improvement Plans (CIPs), and surface evidence to justify more debt-financed adaptation work. Analytical core: *plan↔budget alignment* — comparing what a climate plan says with what the capital budget actually commits.

The v0.1.1 ontology had the financing primitives (`FinancingSource`, `FinancialInstrument`, `CHANNELS_THROUGH`, `USES_INSTRUMENT`) and modeled climate-plan commitments well via `Plan` and `Action`, but three concrete gaps prevented Salkin's use cases:

1. No way to ingest a non-climate capital budget. `Action` is defined as a commitment within a climate plan; Salkin needs to ingest the full CIP from sources like OpenGov and *then* test which line items are climate-relevant.
2. No structured multi-source funding stack. A typical CIP line is funded by, e.g., 40% federal grant + 30% revenue bond + 30% municipal appropriation. The chain `Solution USES_INSTRUMENT FinancialInstrument ← CHANNELS_THROUGH FinancingSource` was incomplete (Solution↔Source not directly connected), carried no debt-service detail, and wasn't grained at the project level.
3. Co-benefits were categorical, not monetized. `Outcome.co_benefit_type` captured kind but not value — Salkin's framing ("show how investments connect to other capital programs — transit, parks, public safety, pensions") needed both monetary value and a beneficiary-program tag.

### Decision

Bump to **v0.2** (minor — schema change). Six coordinated additions:

**A. New entity: `CapitalProject`** — a budget-document line item with project_id, asset_class, total_capex_usd, annual_opex_usd, asset_life_years, construction_phase, funding_year_breakdown, financing_status, is_climate_relevant flag. Distinct from `Action` (climate-plan commitment): a `CapitalProject` is sourced from a CIP / capital budget and may or may not be climate-relevant.

**B. `FinancialInstrument` debt-service properties** — principal_amount_usd, interest_rate, loan_term_years, annual_debt_service_usd, issuance_year, maturity_year, issuer, credit_rating. All optional (extraction tolerant). Enables answering "what is the total annual debt service burden from adaptation projects?"

**C. `FinancialInstrument.instrument_type` extended** with US municipal CIP language: `general_obligation_bond`, `revenue_bond`, `tax_increment_financing`, `special_assessment`, `federal_cost_share`, `state_cost_share`, `municipal_capital_appropriation`, `ratepayer_funded`, `other`. All previous values retained.

**D. New relationships:**
- `REALIZES` (CapitalProject → Action) — bridges climate-plan language and budget-document execution. The plan↔budget alignment edge.
- `COMMISSIONED_BY` (CapitalProject → Stakeholder) — sponsoring agency, distinct from `IMPLEMENTED_BY` (executing party).

**E. Existing relationships extended (duplicate-id rows for CapitalProject as source/target):** `DEPLOYED_IN`, `USES_INSTRUMENT`, `IMPLEMENTED_BY`, `PRODUCES`, and `SPECIFIES` (Plan → CapitalProject). The viewer's edge keying (`id:source:target` per inspector.js:237) tolerates duplicate ids — this preserves semantic identity (the relationship means the same thing whether the source is Action or CapitalProject) without cluttering the schema with parallel names.

`USES_INSTRUMENT` (CapitalProject → FinancialInstrument) carries the full funding-stack per instrument: `amount_usd` (draw amount), `share_percent` (fraction of total project cost), `financing_model` (bound to `enums.json#financing_model`). A multi-source stack is modeled as multiple `USES_INSTRUMENT` edges — one per instrument — each pointing to a `FinancialInstrument` that is itself capitalized by one or more `FinancingSource` nodes via `CHANNELS_THROUGH`.

`CHANNELS_THROUGH` (FinancingSource → FinancialInstrument) extended with `amount_usd` to capture how much a source contributes to an instrument pool (revolving fund tranche, grant award, bond capitalization). For single-source instruments this is the total award; for pooled vehicles (revolving funds, blended finance) it differentiates each contributor's share.

`FACES` is **not** extended to CapitalProject. Capital projects in a CIP have cleared political, financial, and technical vetting to win a budget allocation — modeling them as still facing barriers represents the wrong state.

**F. `Outcome` monetary valuation** — new properties: `monetized_value_usd`, `value_recurrence` (one_time/annual/lifetime), `valuation_method` (free-text), `beneficiary_program` (array, new `municipal_program` enum: transportation, parks_recreation, public_safety, public_health, housing, schools, water_utilities, energy_utilities, pensions, general_revenue, other). `co_benefit_type` extended with five finance-relevant categories: `asset_protection`, `revenue_stability`, `operational_cost_reduction`, `tax_base_protection`, `service_continuity`.

**G. Plan and Action extensions:**
- `Plan.plan_type` extended with `capital_improvement_plan` and `capital_budget`.
- `Action.financing_status` property added, bound to `enums.json#financing_status` (previously orphaned).

**H. New authoritative enum blocks in `enums.json`:** `instrument_type` (formalized), `asset_class`, `construction_phase`, `municipal_program`, `value_recurrence`. The previously-defined-but-unbound `financing_status` and `financing_model` enums now have explicit `_usage` annotations citing their bindings.

### Edge Economy — what was deliberately NOT added

CapitalProject omits direct edges that are reachable via multi-hop paths:
- `IMPLEMENTS Solution` — reach via `REALIZES Action` + `Action IMPLEMENTS Solution`.
- `MITIGATES Hazard` / `REDUCES_EXPOSURE ExposureUnit` / `REDUCES Vulnerability` — reach via Solution.
- `PURSUES ResilienceGoal` — reach via Action.
- `OPERATES_ON UrbanSystem` — collapsed into the `asset_class` property (the local annotation from the budget document).
- `PROTECTS ExposureUnit` — reach via Solution → REDUCES_EXPOSURE.

`BUNDLES_WITH` (CapitalProject ↔ CapitalProject) for cross-program co-financing is deferred until first CIP ingestion shows whether bundles are extractable. `INTERSECTS_RISK_SHED` (CapitalProject → Hazard) is similarly deferred — currently derivable via shared Location/ExposureUnit.

### Five-axis split (extension of Decision 27)

Decision 27 (v0.1.1) established a four-axis split: who funds (`FinancingSource`) → how accredited (`accreditation_modality`) → what instrument carries the capital (`FinancialInstrument`) → what the solution physically does (`Mechanism`).

v0.2 adds a fifth axis at the project grain: **what budget line item receives it** (`CapitalProject`), with debt-service detail surfaced on `FinancialInstrument` (principal, term, rate, annual debt service). The full project-level financing chain:

```
FinancingSource →CHANNELS_THROUGH(amount)→ FinancialInstrument ←USES_INSTRUMENT(amount, share, model)← CapitalProject
```

Sources mix in the instrument (a revolving fund pools multiple source contributions; a bond is backed by one). The instrument then delivers capital to the project. For typical CIP cases (one source, one instrument) the chain degenerates gracefully to a single path; for pooled vehicles, multiple `CHANNELS_THROUGH` edges distinguish each contributor's tranche.

### Worked example — multi-source funding stack

```
CapitalProject {
  project_id: "23-WTR-015",
  project_name: "Watershed Drainage Improvements",
  asset_class: "stormwater",
  total_capex_usd: 50000000,
  asset_life_years: 50
}
  └─ USES_INSTRUMENT(amount: 30M, share: 60%, financing_model: "grants")
       → FinancialInstrument(instrument_type: "federal_cost_share")
            └─ CHANNELS_THROUGH(amount: 30M) ← FinancingSource(name="FEMA BRIC")
  └─ USES_INSTRUMENT(amount: 10M, share: 20%, financing_model: "revolving_loan")
       → FinancialInstrument(instrument_type: "revolving_fund")
            └─ CHANNELS_THROUGH(amount: 60M) ← FinancingSource(name="State SRF")   ← full fund capitalization
  └─ USES_INSTRUMENT(amount: 10M, share: 20%, financing_model: "debt")
       → FinancialInstrument(instrument_type: "revenue_bond", principal: 10M, term: 30, rate: 0.045, annual_debt_service: 615000)
            └─ CHANNELS_THROUGH ← FinancingSource(name="City Water Dept — ratepayer revenue")
  └─ COMMISSIONED_BY → Stakeholder(name="Department of Environmental Protection")
  └─ DEPLOYED_IN → Location(name="South Watershed District")
  └─ REALIZES → Action(action_name="Reduce stormwater flooding in vulnerable neighborhoods")
  └─ PRODUCES → Outcome(outcome_type: "co_benefit", co_benefit_type: "asset_protection", monetized_value_usd: 80000000, value_recurrence: "lifetime", valuation_method: "FEMA BCA", beneficiary_program: ["water_utilities", "transportation"])
```

### Plan↔Budget alignment query (the Salkin use case)

```
MATCH (p1:Plan {plan_type: "climate_action_plan"})-[:SPECIFIES]->(a:Action)-[:PURSUES]->(g:ResilienceGoal),
      (p2:Plan {plan_type: "capital_improvement_plan"})-[:SPECIFIES]->(cp:CapitalProject)-[:REALIZES]->(a)
RETURN g, a, cp, p2
```

→ Returns climate-plan goals whose actions ARE realized by funded capital projects (the aligned ones). Inverse query — actions with no `REALIZES` inbound — surfaces unfunded climate commitments. This is the analytical core of NYC OMB-style climate budgeting.

### Counts

- v0.1.1: 20 types, 44 relationship rows (the v0.1.1 metadata listed 45; it was off by one), 6 vocabularies
- v0.2: 21 types (+CapitalProject), 51 relationship rows (+7: REALIZES, COMMISSIONED_BY new ids; DEPLOYED_IN, USES_INSTRUMENT, IMPLEMENTED_BY, PRODUCES, SPECIFIES duplicate-id rows), 6 vocabularies (enums.json gained 5 authoritative blocks: instrument_type, asset_class, construction_phase, municipal_program, value_recurrence)

---

## Decision 22 (v0.1.1): Restructure hazards.json to UNDRR HIPs 2025 primary

**Date:** 2026-05-04
**Context:** Peer review (Cornell Tech Urban Tech Hub, May 2026) identified that the C40/Arup-primary hazard taxonomy missed two HIPs 2025 clusters — Technological and Societal — buried instead under an `rcc_non_climate` bucket. With no published extractions to invalidate, the better long-term call is to align primary structure with the most current authoritative international standard.

### Decision
Restructure `hazards.json` top-level from C40/Arup-primary to UNDRR-ISC HIPs 2025-primary. Use 7 of 8 HIPs clusters (omit Extraterrestrial as out of scope for urban climate adaptation): meteorological_hydrological, geohazards, environmental, biological, chemical, technological, societal. Keep the curated subset of hazards (don't import all 281 HIPs entries). Add `c40_arup_category` backref on every hazard for legacy crosswalk. Promote technological + societal hazards to first-class clusters. Reclassify tsunami from wave_action to geohazards per HIPs 2025 (geophysical trigger, not meteorological).

### Alternatives Considered
- **Keep C40/Arup primary, add HIPs cluster mapping field** — rejected: leaves technological + societal buried under "rcc_non_climate" naming, which obscures their importance for cascading-failure modeling.
- **Switch to full HIPs 281-hazard list** — rejected: bloats the vocabulary with hazards not relevant to urban adaptation (extraterrestrial, esoteric chemical hazards).

---

## Decision 23 (v0.1.1): ICLEI five-pathway crosswalk on solution categories

**Date:** 2026-05-04
**Context:** Peer review observed that the solution taxonomy mapped to ICLEI milestones (A.Initiate → E.Monitor) but not to ICLEI's five urban-development pathways (low-emission, nature-based, circular, resilient, equitable_people_centered) which are the strategic framing layer above milestones.

### Decision
Add `iclei_pathways[]` to `framework_mappings` on every solution category. Most categories map to 2 pathways; Planning & Monitoring is cross-cutting on all five.

### Implications
Enables queries like "Which solutions advance the equitable people-centered pathway?" and supports cross-walk to ICLEI's GreenClimateCities reporting framework.

---

## Decision 24 (v0.1.1): EbA and CbA as distinct solution subcategories

**Date:** 2026-05-04
**Context:** Peer review noted that Ecosystem-based Adaptation (EbA) and Community-based Adaptation (CbA) are distinct technical concepts in the UNFCCC and IPCC AR6 literature, not interchangeable with generic "nature-based" or "engagement" solutions.

### Decision
Add `ecosystem_based_adaptation_eba` subcategory under `nature` (distinct from urban_greening: EbA is anchored in CBD/UNFCCC framing and emphasizes biodiversity outcomes). Add `community_based_adaptation_cba` subcategory under `communication_and_community` (distinct from generic engagement: CbA frames the community as the lead agent of adaptation, not as an audience to be consulted).

---

## Decision 25 (v0.1.1): Informal service systems as a subsector

**Date:** 2026-05-04
**Context:** Peer review cited IPCC AR6 Ch. 6's critique that ISO 37120 (the source standard underlying our urban-systems taxonomy) misses informal urban systems entirely, even when those systems serve a majority of residents — particularly in cities of the Global South.

### Decision
Add `informal_service_systems` subsector under `socioeconomic_health` covering informal water supply, sanitation, solid waste, transport, energy, food systems, and community-led disaster response. Distinct from existing `informal_settlements` (built-environment / land-tenure axis) and `informal_economies` (livelihood / labor axis): this subsector captures the SERVICE-PROVISION axis where formal infrastructure is absent.

### Alternatives Considered
- **Top-level "Informal Systems" sector** — rejected: would create double-counting with existing informal_settlements and informal_economies entries.
- **Distribute across existing sectors** — rejected: makes the informal-system theme harder to query as a coherent class.

---

## Decision 26 (v0.1.1): Housing tenure as a vulnerability axis (atomic, not derived)

**Date:** 2026-05-04
**Context:** Peer review cited Shelters in the Storm (Bradshaw et al. 2025) on housing-tenure form (co-ops, condos, mobile homes, tenure-insecure residents) as a distinct vulnerability driver not captured by income-only or settlement-form-only framings. Reviewer also flagged intersectional vulnerability as a gap.

### Decision
Add three housing-tenure entries to `vulnerable-populations`: `manufactured_mobile_home_residents`, `cooperative_condo_residents`, `tenure_insecure_residents`. Do NOT add an `intersectional` flag or hard-coded intersectional categories. Intersectionality is expressed by listing multiple atomic groups on the same Vulnerability or Solution node — queries derive the intersection rather than the vocabulary hard-coding it.

### Rationale
Atomic groups + multi-value arrays + queries is more expressive than enumerated intersections. Adding an `intersectional` boolean would be metadata about the source's framing, not about the vulnerability itself; enumerating intersections (e.g., `low_income_elderly`) would explode the vocabulary into a Cartesian product. The reviewer's underlying concern — that intersectional vulnerability be queryable — is satisfied by `array<string>` semantics already in place on `Vulnerability.affected_group` and `Solution.target_populations`.

---

## Decision 27 (v0.1.1): AF/GCF accreditation modalities on FinancingSource (not on mechanism_vocabulary)

**Date:** 2026-05-04
**Context:** Peer review recommended that Adaptation Fund and Green Climate Fund terminology — National Implementing Entities (NIEs), direct access, pooled facilities — should align our `mechanism_vocabulary`. This was a misreading of the ontology: our `Mechanism` entity (and its `mechanism_vocabulary` enum) is explicitly the *functional/operational* process by which a Solution physically achieves adaptation effect (absorb, redirect, harden, sense_and_detect, etc.), not the financial-institutional arrangement. The Mechanism entity definition states explicitly that "financial and governance mechanisms are captured by FinancialInstrument and EnablingCondition respectively" (ontology v0.1, line 301).

### Decision
Add an `accreditation_modality` enum to `enums.json` (NIE, RIE, MIE, direct_access, enhanced_direct_access, pooled_facility, readiness_programme, not_applicable) and an `accreditation_modality` property on `FinancingSource`. Leave `mechanism_vocabulary` untouched. Document the distinction in the FinancingSource notes: source_type (broad funder category) vs. accreditation_modality (institutional access arrangement) vs. FinancialInstrument.instrument_type (structural form of capital) vs. Mechanism.mechanism_type (operational adaptation process).

### Rationale
Conflating finance-institutional arrangements with operational adaptation mechanisms would collapse a useful structural distinction. The four-axis split (who funds → how they're accredited → what instrument carries the capital → what the solution physically does) is the resolution the ontology already commits to; this decision extends it cleanly.

---

## Decision 1: Absorb Student Ontology Planning Vocabulary (Phase 2)

**Date:** 2026-04-14 to 2026-04-15  
**Context:** Ruowen's student ontology focused on adaptation planning, while our ontology was initially solutions-focused.

### Strategic Insight
Solutions exist within the planning context. Adaptation planners are our end users. The "solutions vs planning" framing was a false dichotomy.

### What We Absorbed

**Phase 2a (Critical for Planning Context):**
- **Vulnerability** node (IPCC AR6 framework)
- **REDUCES** relationship (Solution → Vulnerability) - KEY planning outcome
- **IMPROVES** relationship (Solution → Infrastructure/UrbanSystem)
- Spatial targeting properties on IMPLEMENTED_IN
- Actor coordination relationships: COORDINATES_WITH, REPORTS_TO, PARTICIPATES_IN, MONITORS, MANAGES

**Phase 2b (Temporal Modeling):**
- **TimePoint** node for planning cycles and policy windows
- Temporal relationships: STARTED_AT, ISSUED_AT, RECORDED_AT
- Enhanced Barrier with Constraint properties

**Phase 2c (Exposure & Infrastructure):**
- **Infrastructure** node (split from UrbanSystem)
- **ExposureUnit** node (UNDRR alignment)
- Exposure relationships: EXPOSES, SERVES, EXPERIENCES_VULN

### Rationale
1. **User-centered design:** Planners need to contextualize solutions within vulnerability reduction frameworks
2. **Framework alignment:** IPCC AR6, UNDRR Sendai, CRF all emphasize vulnerability reduction and exposure analysis
3. **Reusability:** Solutions appear in plans, so planning vocabulary is essential for solution documentation

### Alternatives Considered
- **Keep ontologies separate:** Rejected - creates integration burden and misses planning context
- **Merge entirely:** Rejected - some student concepts (ClimateHazard properties) are too climate-science focused

### Implications
- Extraction schema must support planning-domain relationships
- Graph queries can now ask: "Which solutions reduce flood vulnerability in low-income neighborhoods?"
- Multi-stakeholder governance is now first-class

---

## Decision 2: Barrier vs. Constraint Terminology

**Date:** 2026-04-15  
**Context:** Student ontology uses "Constraint", we use "Barrier". Both represent obstacles to implementation.

### Decision
**Keep "Barrier" terminology, absorb Constraint properties.**

### Rationale
1. **Domain clarity:** "Barrier" is more common in adaptation literature and clearer to practitioners
2. **Semantic richness:** Absorbed student's properties (severity_score, affected_stakeholder, is_structural) to enhance Barrier
3. **Relationship consistency:** Our "Solution FACES Barrier" reads more naturally than "Solution HINDERED_BY Constraint"

### Enhanced Properties
- `severity_score` - Quantifies barrier severity
- `affected_stakeholder` - Which actor faces this barrier
- `is_structural` - Whether barrier is systemic vs. addressable

### Notes
Student model: Actor FACES Constraint  
Our model: Solution FACES Barrier  
Both perspectives are valid - captures different angles on implementation obstacles.

---

## Decision 3: TimePoint as Node vs. Property

**Date:** 2026-04-15  
**Context:** We already have `year_of_deployment` property on Solution. Do we need a TimePoint node?

### Decision
**Add TimePoint as a node, keep year_of_deployment property.**

### Rationale
1. **Richer temporal modeling:** TimePoint enables policy_cycle tracking beyond simple year
2. **Relationship flexibility:** Multiple entities (Solution, Policy, Indicator) can link to same TimePoint
3. **Time-series data:** RECORDED_AT with multiple TimePoints enables trend analysis
4. **Planning alignment:** Policy cycles ("mayoral term 2020-2024") don't map to single year property

### When to Use Which
- **year_of_deployment property:** Quick lookups, simple temporal context
- **STARTED_AT → TimePoint:** Rich temporal context, policy cycle alignment, multi-entity temporal relationships

### Implications
- Schema must support extracting both simple year and complex temporal periods
- Graph can query: "Which solutions started during the 2020-2024 policy cycle?"

---

## Decision 4: Infrastructure Split from UrbanSystem

**Date:** 2026-04-15  
**Context:** Student ontology has separate Infrastructure node. We had folded this into UrbanSystem.

### Decision
**Create separate Infrastructure node (Phase 2c).**

### Critical Distinction
- **UrbanSystem:** What solutions **operate on** (sector/subsector classification)
- **Infrastructure:** What solutions **improve** (actual infrastructure entities)

### Example
A bioswale (solution):
- **OPERATES_ON:** `hydrological_water` system (UrbanSystem)
- **IMPROVES:** `stormwater_network` (Infrastructure)

### Rationale
1. **Semantic precision:** Operating on vs. improving are fundamentally different relationships
2. **Planning outcomes:** Planners measure success by infrastructure improvements
3. **Green/grey/blue classification:** Infrastructure color (green/grey/blue) is about the infrastructure itself, not the system it's part of
4. **Equity analysis:** Infrastructure SERVES ExposureUnit enables "who benefits" queries

### Properties on Infrastructure
- `infra_type`, `infra_color`, `capacity`, `condition`, `service_coverage`
- Moved `infra_color` from IMPROVES relationship to Infrastructure node itself

### Implications
- More complex extraction: must identify both system operated on AND infrastructure improved
- Richer queries: "Which green infrastructure was improved to serve low-income neighborhoods?"

---

## Decision 5: ExposureUnit Node (UNDRR Alignment)

**Date:** 2026-04-15  
**Context:** UNDRR Sendai Framework defines Risk = Hazard × Exposure × Vulnerability. We had Hazard and Vulnerability, but no Exposure entity.

### Decision
**Add ExposureUnit node to complete UNDRR risk chain.**

### Rationale
1. **Framework completeness:** UNDRR Sendai Framework requires exposure as distinct concept
2. **Quantified exposure:** Plans specify exposed populations and assets with numeric values
3. **Equity analysis:** ExposureUnit enables identifying vulnerable populations
4. **Pathway mapping:** Completes risk chain: Hazard EXPOSES ExposureUnit, ExposureUnit EXPERIENCES_VULN Vulnerability

### Relationships Added
- **EXPOSES** (Hazard → ExposureUnit): What hazard exposes
- **SERVES** (Infrastructure → ExposureUnit): Who benefits from infrastructure
- **EXPERIENCES_VULN** (ExposureUnit → Vulnerability): Exposure-to-vulnerability pathway

### Properties
- `population_count`, `asset_value`, `vulnerable_ratio`, `social_capital_index`

### Implications
- Enables queries: "Which exposure units with >50% vulnerable populations are served by improved green infrastructure?"
- Supports UNDRR reporting requirements

---

## Decision 6: Node vs. Property Trade-offs

**Date:** Throughout Phase 2  
**Context:** When should something be a node vs. a property or relationship property?

### Guidelines Developed

**Make it a NODE when:**
1. **Reused across multiple entities:** TimePoint linked from Solution, Policy, Indicator
2. **Has rich properties:** Vulnerability has 5 properties, not just a type
3. **Subject of relationships:** Infrastructure SERVES ExposureUnit
4. **Framework alignment:** IPCC/UNDRR specify as distinct entity
5. **Query target:** Users will ask "show me all vulnerabilities" or "list all infrastructure"

**Keep as PROPERTY when:**
1. **Simple attribute:** year_of_deployment is sufficient for many use cases
2. **No relationships:** Doesn't connect to other entities
3. **Low reuse:** Only applies to one node type
4. **Implementation detail:** Technical components of mechanisms

**Make it RELATIONSHIP PROPERTY when:**
1. **Context-specific:** service_level only meaningful on SERVES relationship
2. **Temporal value:** Indicator value at specific TimePoint
3. **Qualified relationship:** coordination_type qualifies COORDINATES_WITH

### Examples
- ✅ Node: Vulnerability (rich properties, subject of REDUCES relationship)
- ✅ Property: year_of_deployment on Solution (simple, no relationships)
- ✅ Relationship property: value on RECORDED_AT (time-specific measurement)

---

## Decision 7: Mechanism Semantic Collision

**Date:** 2026-04-15  
**Context:** Student ontology uses "Mechanism" for governance enablers (financial, regulatory). We use "Mechanism" for functional processes (absorb, redirect, harden).

### Decision
**Keep our Mechanism definition, note semantic difference.**

### Student's Mechanism (Governance)
- Financial mechanisms, regulatory mechanisms
- Actor MANAGES Mechanism
- Properties: mechanism_type, source_of_funding, legal_basis, scale_usd

### Our Mechanism (Functional)
- How solution achieves effect: absorb, redirect, harden, monitor, govern
- Solution USES_MECHANISM Mechanism
- Properties: mechanism_type (functional process), technical_components

### Resolution
- **Added:** Actor MANAGES Mechanism relationship with note about semantic collision
- **Deferred:** Renaming Mechanism to "AdaptationMechanism" or creating separate "GovernanceMechanism"
- **Scheduled:** Mechanism taxonomy formalization in Weeks 7-8 will resolve this

### Implications
- Extraction must distinguish functional mechanisms from governance mechanisms
- May need separate nodes in future: FunctionalMechanism vs. GovernanceMechanism

---

## Decision 8: Spatial Targeting - Zone Properties vs. UrbanZone Node

**Date:** 2026-04-14  
**Context:** Student ontology has UrbanZone node. We need sub-city spatial targeting.

### Decision
**Phase 2a: Add zone properties to IMPLEMENTED_IN relationship (quick solution).**  
**Phase 2b+: Deferred creating separate UrbanZone node.**

### Properties Added to IMPLEMENTED_IN
- `zone_type`, `area_km2`, `population_density`, `land_use_type`

### Rationale for Properties Approach
1. **Simplicity:** Most solutions won't have detailed zone data
2. **Extract once:** Zone data captured during city-level extraction
3. **Query support:** "Solutions in high-density residential zones" still works
4. **Future-proof:** Can refactor to UrbanZone node later without breaking existing relationships

### When to Reconsider
- If many solutions specify multiple zones within same city
- If zone-level planning becomes primary use case
- If zones need their own properties (governance, planning status, etc.)

---

## Decision 9: Controlled Vocabularies vs. Free Text

**Date:** Throughout Phase 2  
**Context:** Student ontology has many free-text fields. When should we enforce vocabularies?

### Principles

**Enforce vocabulary when:**
1. **External standard exists:** UNDRR hazards, C40 climate hazards, CRF goals
2. **Enumerable and stable:** infra_color (green/grey/blue), condition levels
3. **Essential for queries:** Domain filters, barrier types
4. **Cross-comparison needed:** Can't compare if everyone uses different terms

**Allow free text when:**
1. **High variability:** Solution names, actor names, zone types
2. **Evolving domain:** Mechanism types (to be formalized later)
3. **Context-dependent:** Deployment context, notes fields
4. **No standard exists:** Many planning concepts lack agreed taxonomies

### Gray Areas (Guidance Only)
- **Mechanism types:** Currently free-text with seed vocabulary for guidance
- **Vulnerability types:** Free-text now, may formalize based on corpus clustering
- **Actor roles:** Enumerated but extensible

### Phase Evolution
1. **Phase 1-2:** Accept free text, build seed vocabularies from extraction
2. **Weeks 7-8:** Formalize via corpus clustering
3. **Post-corpus:** Lock down vocabularies based on evidence

---

## Decision 10: Evidence Tracking - claim_ids on Everything

**Date:** Throughout ontology design  
**Context:** How do we link ontology entities back to source text?

### Decision
**Every relationship has claim_ids property. Nodes have evidence_cases.**

### Rationale
1. **Provenance:** Track which text passage supports each relationship
2. **Evidence evaluation:** Can flag low-confidence vs. high-confidence relationships
3. **Contradiction handling:** Same relationship with conflicting claim_ids shows disagreement
4. **Review workflow:** Enables reviewing extractions at claim level

### Schema
- **Relationships:** `claim_ids: array<uuid>` (required)
- **Nodes:** `evidence_cases: array<string>` (case IDs, optional)

### Implications
- Extraction must generate claim UUIDs and link them to relationships
- Graph queries can filter by evidence strength: "high-confidence REDUCES relationships only"

---

---

## Decision 11: RCC Shocks + Stresses Taxonomy Integration (Sprint 3)

**Date:** 2026-04-23  
**Context:** RCC Shocks and Stresses taxonomy (25 shocks, 45 stresses) loaded from `resources/Shocks and Stresses.xlsx`. Need to determine how to integrate with existing Hazard node and planning domain.

### Decision
**Extend Hazard vocabulary for non-climate shocks. Map stresses to existing nodes. No new Stress node type.**

### Rationale
1. **13 of 25 RCC shocks** are already covered by C40/Arup climate hazard vocabulary — no change needed
2. **12 non-climate shocks** (cyber attack, earthquake, disease outbreak, etc.) added via `hazard_source: "rcc"` property on Hazard — single node, two vocabularies, disambiguated by source
3. **RCC stresses are not a new ontology concept** — they are chronic urban conditions that distribute across existing nodes:
   - Environmental stresses (sea level rise, environmental degradation) → Hazard (slow-onset vocabulary)
   - Socioeconomic stresses (poverty, inequality) → Vulnerability.vuln_type
   - Governance stresses (corruption, poor governance) → Barrier
   - Urban development stresses (aging infrastructure) → Infrastructure.condition / UrbanSystem context

### Alternatives Rejected
- **New Stress node**: Would duplicate Vulnerability (socioeconomic stresses), Barrier (governance stresses), and Hazard (environmental stresses) — high redundancy, low query value
- **Merge all RCC into single Hazard vocabulary**: Mixing acute climate hazards with chronic socioeconomic stresses (poverty, structural racism) in a "Hazard" node would be semantically incoherent

### Changes Made
- Added `hazard_source: enum[c40_arup, rcc]` property to Hazard node
- Updated vocabulary_bindings to reference both C40/Arup and RCC vocabularies
- Full crosswalk documented in `alignment/framework-crosswalk.md` §4

### Deferred
- Extending `hazards.json` with actual RCC shock IDs (vocabulary task, not schema task)
- Formalizing `Vulnerability.vuln_type` controlled vocabulary from RCC stress list
- Adding slow-onset environmental stresses to hazards.json

---

## Decision 12: Framework Crosswalk Approach (Sprint 3)

**Date:** 2026-04-23  
**Context:** Three external frameworks reviewed against Adaptation Planning domain: C40 Impacts Taxonomy, ICLEI 5-Milestones, GCoM CRF.

### Decision
**Crosswalk documentation over ontology restructuring. Two targeted property additions only.**

### Key Findings
1. **ICLEI 5-Milestones**: All 5 milestones are representable in the existing ontology. No new node types needed. The planning lifecycle (Initiate → Investigate → Plan → Implement → Monitor) maps cleanly to Actor → ExposureUnit/Vulnerability → Plan/ResilienceGoal → Solution/Barrier → Outcome/Indicator.
2. **GCoM CRF**: Strong alignment. Our nodes were implicitly designed against GCoM disclosure categories. Minor gap: action implementation stage tracking.
3. **C40 Impacts Taxonomy**: Hazard vocabulary already aligned. Main work is vocabulary metadata (crosswalk from our solution categories to C40 intervention types) — not schema change.

### Changes Made
- Added `implementation_stage: enum[committed, in_planning, under_implementation, completed]` to PRESCRIBES relationship — aligns with C40, ICLEI-D, and GCoM CRF action status
- Full crosswalk documented in `alignment/framework-crosswalk.md`

### Standardization Opportunities (deferred)
- `Plan.plan_type` vocabulary formalization (ICLEI plan type alignment)
- Solution categories → C40/GCoM crosswalk in vocabulary metadata
- `Vulnerability.vuln_type` formal vocabulary

---

## Decision 13: DEPENDS_ON — Solution-to-Solution Dependency (Sprint 4)

**Date:** 2026-04-23
**Context:** Tech-enabled solutions frequently reference prerequisite systems (sensors before predictive maintenance; data exchange before digital twin). The original to-do proposed three separate relationships: POWERED_BY, INTEGRATES_WITH, MONITORS_VIA.

### Decision
**Add one `DEPENDS_ON` (Solution → Solution) relationship with a `dependency_type` property. Reject all three originally-proposed named relationships.**

### Rationale
1. **Edge economy:** Three separate relationship types for one semantic concept (prerequisite) inflates the graph schema and complicates extraction — the LLM must choose between nearly-synonymous labels. One typed relationship is sufficient.
2. **Not tech-exclusive:** Dependency between solutions recurs for non-tech solutions too (e.g., a cooling-center activation program depends on a heat early-warning system regardless of tech content). Naming the relationship `POWERED_BY` would incorrectly imply a tech-only pattern.
3. **CQ coverage:** CQ-31 through CQ-34 and CQ-37 are all expressible with `DEPENDS_ON` + `dependency_type` filter alone.
4. **Conceptual lineage:** ISO/IEC 30145-1's System-of-Systems framing was consulted as prior art. We adopted its conceptual insight (solutions form interdependent stacks) without importing its vocabulary or structure. See decision to ignore 30145-2.

### dependency_type values
- `requires_data_from` — target produces data source needs
- `runs_on_platform` — target provides infrastructure layer
- `integrates_with` — peer interoperability
- `physically_coupled_to` — shared physical infrastructure
- `programmatically_requires` — target is an operational prerequisite

### Extraction guard
Self-referential (Solution → Solution). Extraction must distinguish from `SUPPLIED_BY` (which targets a vendor, not another adaptation solution) and must not create trivial cycles.

### Implications
- Extraction schema will need a `context.solution_dependencies[]` array in Sprint 4
- High-inbound-degree solutions ("platforms") should be flagged for curator review

---

## Decision 14: maturity_level on Solution — Provisional (Sprint 4)

**Date:** 2026-04-23
**Context:** Investor CQs require distinguishing proven solutions from experimental ones. Existing `Outcome.evidence_level` measures strength of evidence for a specific outcome; no property captures solution-class maturity independently of any single deployment.

### Decision
**Add optional `maturity_level` enum to Solution: emerging / demonstrated / established. Mark provisional — CQ-36 is a falsifiability test.**

### Rationale
1. **Conceptually distinct from evidence_level:** Maturity is a property of the solution class (all cities combined); evidence_level is a property of a specific outcome claim. A widely-deployed solution could have poor evidence; a single pilot could have a rigorous RCT.
2. **Investor/planner utility:** CQ-35 (maturity distribution) and CQ-37 (what's emerging in a category) are real questions that `evidence_level` can't answer.
3. **Three levels, not nine:** Rejected full TRL scale — LLMs cannot reliably extract TRL-3 vs. TRL-4 from city plan language. Three levels map to language that appears in practice: pilot / working-reference-deployment / standard-practice.

### Falsifiability condition
CQ-36 is a crosstab test: once ≥20 tech-enabled solutions are extracted, if `maturity_level` and `Outcome.evidence_level` are near-perfectly correlated, `maturity_level` should be removed as redundant. If they diverge meaningfully, it earns its place.

### Implications
- Extraction prompt must distinguish maturity (what documents say about this solution *type* generally) from evidence level (how well *this deployment's outcomes* are documented)

---

## Decision 15: Mechanism Vocabulary Formalization — Tech-Native Types (Sprint 4)

**Date:** 2026-04-23
**Context:** Sprint 4 tech-enabled solutions review identified a gap: digital mechanisms (sense, forecast, automate, alert) were all collapsed into the existing `monitor` seed value, which was originally designed for passive/human-led observation.

### Decision
**Add four tech-native mechanism types to `mechanism_seed_vocabulary` in enums.json. Retain all original eight. Refine `monitor` description to clarify the distinction.**

### New values
- `sense_and_detect` — active digital sensing, discrete event/threshold detection
- `forecast_and_model` — computational forward prediction (ML, simulation, digital twin)
- `automate_and_control` — closed-loop machine actuation without human-in-the-loop
- `inform_and_alert` — targeted dissemination to trigger human action (distinct from automate_and_control: response is human)

### Key distinction
`monitor` = ongoing observation, often passive or human-led
`sense_and_detect` = active digital sensing with event detection logic
`automate_and_control` = machine closes the loop; no human required
`inform_and_alert` = machine opens the loop to a human; human closes it

### Status
Still free-text with seed vocabulary guidance (not a constraint). Full formalization via corpus clustering remains scheduled for Month 2.

---

## Decision 16: Equity Ontology — Vulnerable Populations + Justice Dimensions (Sprint 5)

**Date:** 2026-04-23
**Context:** EDF/Cornell study on AI equity impacts in climate adaptation requires the graph to answer: who is targeted, what equity outcomes are documented, and what justice dimensions are addressed. Previously, `Vulnerability.affected_group` was a free-text string, and no solution-level equity framing existed.

### Decision
**Four targeted additions, one new vocabulary. No new node types.**

1. **`Solution.equity_focus` (enum: none / co_benefit / primary_target)** — solution-level classification of equity intent
2. **`Solution.target_populations` (array<string>, vocab-bound)** — which vulnerable groups the solution is designed to serve
3. **`Outcome.justice_dimension` (array<enum>: distributive / procedural / recognitional / epistemic)** — Shi (2024) justice rubric applied to documented outcomes
4. **`Vulnerability.affected_group` (type change: string → array<string>, vocab-bound)** — replaces free-text with controlled terms
5. **`ExposureUnit.affected_group` (new, array<string>, vocab-bound)** — parallel to Vulnerability; captures population composition of exposure units
6. **`packages/ontology/schemas/vocabularies/vulnerable-populations.json`** — 18 population groups sourced from IPCC AR6, UNDRR Sendai, and EDF equity framing

### Justice dimensions (from Shi 2024 rubric)
| Dimension | What it captures |
|---|---|
| `distributive` | Who bears costs; who receives benefits |
| `procedural` | Who participates in and shapes decisions |
| `recognitional` | Whose knowledge and experience is acknowledged |
| `epistemic` | How knowledge is produced; whose expertise is legitimized |

### Rationale
1. **Study-driven:** EDF research questions require classifying solutions by equity intent and outcomes by justice type. The four dimensions are directly from the study's analytic framework.
2. **No new nodes:** Equity framing is a property of existing entities (Solution, Outcome, Vulnerability, ExposureUnit), not a new structural concept. Adding an "EquityProfile" node would separate equity from the entities it characterizes, making extraction harder and queries more complex.
3. **Two-level equity capture:** `Solution.equity_focus` is a high-level tag (easy to extract, useful for filtering). `Outcome.justice_dimension` is fine-grained evidence (requires more specific documentation). Both are optional — most solutions won't have rich equity documentation.
4. **`equity_focus ≠ justice_dimension`:** `equity_focus` is set on Solution based on design intent (from planning docs, program descriptions). `justice_dimension` is set on Outcome based on what is actually documented (measured or anecdotal evidence). A solution can be `primary_target` with no `distributive` outcomes documented if evidence is absent.
5. **Vocabulary choice:** 18 groups is comprehensive enough to cover IPCC/UNDRR categories and EDF-specific US context (renters, limited English proficiency, environmental justice communities) without over-segmenting. Groups are socially-defined, not geographic, to support cross-city comparison.

### Alternatives rejected
- **EquityDimension node:** Would require Solution -[HAS_EQUITY_PROFILE]-> EquityDimension subgraph — unnecessary complexity when properties on existing nodes are sufficient
- **Free-text `justice_dimension`:** Rejected immediately — the four Shi dimensions are the analytic instrument; they must be controlled values to enable cross-corpus comparison
- **Keeping `affected_group` as free-text:** Inconsistent "elderly" vs "older adults" vs "seniors" would break CQ-5 and CQ-38 query aggregations

### Implications
- Extraction prompt should look for: explicit population targeting language, participation/governance sections, knowledge co-production mentions, equity co-benefit claims
- CQ-5 is now fully expressible (previously deferred)
- CQs 38–44 (new equity section) exercise these additions
- EDF proposal PDF is available at ~/Downloads for reference during researcher prompt design

---

## Decision 17: CHANNELS_THROUGH — FinancingSource ↔ FinancialInstrument Linkage (v0.1)

**Date:** 2026-04-23
**Context:** FinancingSource (who provides money) and FinancialInstrument (how money is structured) were independent leaf nodes off Solution, with no link between them. The "World Bank via green bond" relationship was unrepresentable.

### Decision
**Add `CHANNELS_THROUGH` (FinancingSource → FinancialInstrument) relationship. Keep both types separate.**

### Rationale
1. **Multiple sources per instrument:** A blended finance instrument can have multiple funders. Merging the two types would lose this multiplicity.
2. **Three-way path:** Solution ←FUNDED_BY← FinancingSource →CHANNELS_THROUGH→ FinancialInstrument ←USES_INSTRUMENT← Solution captures the full financing story.
3. **Extraction clarity:** Source and instrument are often co-mentioned in text ("World Bank issued a $50M green bond"). Keeping them as separate nodes with a linking relationship gives the LLM clear extraction targets.

### Alternatives Rejected
- **Merge into single Financing node:** Would lose the many-to-many source↔instrument relationship. Most instruments have multiple funders.

---

## Decision 18: Actor Relationship Pruning (v0.1)

**Date:** 2026-04-23
**Context:** Actor had 7 relationships — more than any non-Solution node. Three were aspirational (absorbed from student ontology) but unlikely to be populated from solution/plan literature.

### Decision
**Remove REPORTS_TO, MONITORS, MANAGES. Keep IMPLEMENTED_BY, PARTICIPATES_IN, COORDINATES_WITH, ISSUED_BY (4 relationships).**

### Removed
| Relationship | Reason |
|---|---|
| REPORTS_TO (Actor → Actor) | Governance hierarchies rarely documented at actor-specific granularity in adaptation plans |
| MONITORS (Actor → Indicator) | M&E responsibility attribution too granular for current extraction scope |
| MANAGES (Actor → Mechanism) | Semantic collision — our Mechanism is functional ("absorb"), not governance ("revolving fund"). Actor "managing" an "absorb" mechanism is incoherent |

### Kept
| Relationship | Reason |
|---|---|
| IMPLEMENTED_BY (Solution → Actor) | Core relationship |
| PARTICIPATES_IN (Actor → Solution) | Distinct from IMPLEMENTED_BY — non-lead involvement |
| COORDINATES_WITH (Actor → Actor) | Multi-stakeholder governance; more prevalent than initially estimated |
| ISSUED_BY (Plan → Actor) | Plan authorship/ownership |

### Implications
- Reduces extraction complexity (fewer Actor-adjacent relationships to disambiguate)
- Can re-add REPORTS_TO/MONITORS/MANAGES if plan-domain extraction reveals they're actually populated

---

## Decision 19: Ontology v0.1 Consolidation

**Date:** 2026-04-23
**Context:** Ontology data was split across 4 files (types.json, relationships.json, vocabularies.json, draft-v0.json). draft-v0.json was stale (missing Sprint 3-5 additions). Maintaining parallel files caused drift.

### Decision
**Consolidate into single `ontology-v0.1.json`. Delete all four source files.**

### Changes in v0.1
- Added CHANNELS_THROUGH (Decision 17)
- Removed REPORTS_TO, MONITORS, MANAGES (Decision 18)
- Removed deprecated MANDATES (previously replaced by Plan PRESCRIBES Solution)
- Removed HINDERS.constraint_type property (values were echoed extraction schema relationship names, not meaningful types)
- Disambiguated Mechanism definition to explicitly state "functional adaptation process only"
- Final counts: 20 types, 34 relationships, 7 vocabularies

### File Changes
- NEW: `ontology/ontology-v0.1.json` — single canonical file
- DELETED: `ontology/draft-v0.json`, `ontology/types.json`, `ontology/relationships.json`, `ontology/vocabularies.json`
- UPDATED: `viewer.html` — single file loader, cross-filter types↔relationships

---

## Decision 20: v0.1.1 — Type Simplification and Relationship Cleanup

**Date:** 2026-04-23
**Context:** Review of v0.1 revealed redundant types, awkward relationship directions, and opportunities to simplify.

### Changes
- **TimePoint removed** — converted to year properties on relevant types (Policy.year_issued, Indicator.recorded_year; Solution.year_of_deployment already existed)
- **Infrastructure merged into UrbanSystem** — added infra_color, condition, capacity, service_coverage as optional properties
- **Policy removed** — regulatory context covered by EnablingCondition + Barrier with condition_type/barrier_type: "regulatory"
- **City renamed to Location** — with location_type enum (city, district, neighborhood, region, watershed, coastline, corridor), GeoJSON geometry, WITHIN self-relationship for hierarchical nesting
- **COORDINATES_WITH removed** — Actor self-relationship not extractable
- **ISSUED_BY reversed** — now Actor ISSUES Plan (active voice, reads naturally)
- **Multiple relationship renames** for clarity (IMPLEMENTED_BY, SUPPLIES, etc.)

### Result
17 types (down from 20), cleaned relationship set

---

## Decision 21: IPCC AR6 Risk-Reduction Pathways

**Date:** 2026-04-23
**Context:** The IPCC AR6 risk framework defines Risk = f(Hazard, Exposure, Vulnerability). The ontology had Solution --mitigates--> Hazard and Solution --reduces--> Vulnerability, but no explicit pathway for exposure reduction. Adaptive capacity was implicit in the Vulnerability definition but not surfaced through relationships.

### Decision
**Explicitly represent all three AR6 risk-reduction pathways as separate relationships:**

1. `Solution --mitigates--> Hazard` — reduce hazard intensity or frequency (e.g., mangrove restoration attenuates storm surge)
2. `Solution --reduces--> Vulnerability` — reduce sensitivity or build adaptive capacity (e.g., social safety net improves coping capacity)
3. `Solution --reduces exposure of--> ExposureUnit` — shield, relocate, or protect exposed populations/assets (e.g., sea wall protects coastal neighborhood)

**Mechanism** (via `Solution --works by--> Mechanism`) describes the functional process by which a solution achieves any of these three pathways — it is orthogonal to the pathway choice.

### Additional: Socially Constructed Vulnerability
Added `UrbanSystem --shapes--> Vulnerability` to reflect the AR6 position that vulnerability is produced through systemic urban conditions (housing quality, infrastructure deficits, service gaps) independent of hazard exposure.

### Rationale
- Makes extraction more precise — the LLM can classify which risk component a solution targets
- Aligns with IPCC AR6 Chapter 17 framework used across adaptation literature
- Keeps Mechanism as a separate node describing HOW (functional process) rather than WHAT (risk component)

---

## Decision 22: v0.3 Peer Review — Governance, Barriers, Hazard Scenarios, Comparability

**Date:** 2026-04-29
**Context:** Full peer review of v0.2 ontology conducted via Claude Opus (OPUS-ONTOLOGY-REVIEW-2026-04-29). Eight clarifying questions resolved. Full punch list implemented in v0.3.

### Key decisions

**BLOCKS vs. FACES direction (Q3):** BLOCKS is Barrier → Solution (must remove barrier for solution to proceed); FACES is Action → Barrier (fuzzier, action may work around it). This captures a real semantic distinction: solutions need barriers removed, actions can sometimes adapt around them. FACES source changed from Solution to Action.

**GovernanceStructure as a separate type:** Rather than overloading Stakeholder with governance semantics, a dedicated GovernanceStructure type captures formal bodies (interagency committees, public agencies, task forces, PPPs) with an authority_level (advisory/regulatory/operational) and mandate_description. GOVERNS (GovernanceStructure → Plan) and MEMBER_OF (Stakeholder → GovernanceStructure) provide the linkages.

**SSP-only climate scenarios (Q1b):** Hazard.climate_scenario uses IPCC AR6 SSP vocabulary (SSP1-2.6, SSP2-4.5, SSP3-7.0, SSP5-8.5). Older RCP references from pre-2023 plans should be mapped to SSP equivalents by extractors. Crosswalk: RCP 4.5 ≈ SSP2-4.5, RCP 8.5 ≈ SSP5-8.5.

**RISK_ASSESSED_IN (Q5):** Added Hazard → Plan relationship to enable longitudinal comparison. Two successive plans can both link to the same hazard node to compare how the assessment changed (projection_year + climate_scenario capture within-plan temporal context; RISK_ASSESSED_IN captures plan-level provenance).

**other + _other_description convention (GC-1):** Every new or tightened enum gets an `other` value plus a companion `_other_description` free-text field. Ensures extraction never fails on outliers while preserving structured labels for ML training.

**Dropped items (GC-2):** EnablingCondition.scale_required and UrbanSystem.is_instance were not added — both are primarily useful for formal inference, not extraction or retrieval.

**Dropped items (user decision):** Solution.deployment_count_range dropped. Aggregation counts belong in graph queries, not schema properties.

**Mechanism vocabulary formalized:** Status changed from guidance-only to authoritative. Added restore, relocate, buffer, insulate, regulate as distinct mechanism types (with precise semantic distinctions from similar values). Added `other` value per GC-1 convention.

**Location comparability fields:** climate_zone (Köppen), population, coastal_status, income_classification (World Bank) added to Location type. Enables cross-city comparability queries.

**Action → Location direct link:** DEPLOYED_IN (Action → Location) added. Where IMPLEMENTED_IN captures general solution deployment geography, DEPLOYED_IN captures where a specific plan action is committed.

### Changes in v0.3

- **New type:** GovernanceStructure
- **New relationships (8):** LOCATED_IN, SHIFTS_RISK_TO, GOVERNS, COORDINATES_WITH (restored), BLOCKS, MEMBER_OF, RISK_ASSESSED_IN, DEPLOYED_IN
- **Modified relationships:** FACES source changed Solution → Action
- **Property additions:** Hazard (climate_scenario, projection_year), Location (4 comparability fields), ResilienceGoal (goal_text), Plan (review_cycle_years, plan_type → enum), Outcome (maladaptation/other + co_benefit_type), Indicator (measurement_period), DEMONSTRATES_PROGRESS_ON (achieved), Vulnerability (vuln_type → enum), PlanningData (7 properties)
- **Property removals:** UrbanSystem.infra_color
- **Vocabulary:** mechanism_seed_vocabulary → mechanism_vocabulary (authoritative), sdg_goals added to solution-categories.json

---

## Deferred Decisions (Post-Phase 2)

### 1. Separate GovernanceMechanism Node
**Why deferred:** Mechanism taxonomy work scheduled for Weeks 7-8  
**Revisit:** After corpus mining clarifies mechanism types

### 2. UrbanZone as Separate Node
**Why deferred:** Zone properties on IMPLEMENTED_IN sufficient for now  
**Revisit:** If multi-zone solutions become common or zones need governance properties

### 3. Outcome Subtypes
**Why deferred:** Outcome currently aggregates effectiveness_indicator, co_benefit, failure_mode  
**Revisit:** If different properties needed for each outcome type

### 4. ~~Policy Subtypes~~
**Resolved:** Policy node removed in v0.1.1 (Decision 20). Regulatory context now covered by EnablingCondition/Barrier with condition_type/barrier_type: "regulatory".

---

## Ontology Evolution Summary

| Phase | Types Added | Relationships Added | Key Decision |
|-------|-------------|---------------------|--------------|
| Initial | 15 | 18 | Solutions-focused baseline |
| Phase 2a | +1 (Vulnerability) | +8 (governance) | Planning context integration |
| Phase 2b | +1 (TimePoint) | +3 (temporal) | Temporal modeling |
| Phase 2c | +2 (Infrastructure, ExposureUnit) | +3 (exposure) | Infrastructure split, UNDRR alignment |
| Sprint 3 | 0 (properties only) | +1 property on PRESCRIBES | Framework crosswalk, RCC integration |
| Sprint 4 | +1 property on Solution | +1 (DEPENDS_ON) | Tech-enabled solution extensions |
| Sprint 5 | +3 properties on Solution, +1 on Outcome, +1 on Vulnerability (type change), +1 on ExposureUnit | 0 new relationships | Equity ontology — vulnerable populations vocabulary, justice dimensions |
| v0.1 | 0 | +1 (CHANNELS_THROUGH), -4 (REPORTS_TO, MONITORS, MANAGES, MANDATES) | Financing linkage, Actor pruning, consolidation |
| v0.1.1 | -3 (TimePoint, Infrastructure, Policy); City→Location | -1 (COORDINATES_WITH), renames/reversals | Type simplification, relationship cleanup |
| v0.1.2 | 0 | +2 (REDUCES_EXPOSURE, SHAPES) | IPCC AR6 risk-reduction pathways, socially constructed vulnerability |
| v0.2 | 0 | -4 deprecated (AUTHORED_BY, ALIGNS_WITH, SUPERSEDED_BY, REFERENCES); +4 restructured; +2 new (ENGAGES, GENERATES) | Public release cleanup — definitions rewritten, deprecated rels removed, schema fields stripped |
| v0.3 | +1 (GovernanceStructure) | +8 (LOCATED_IN, SHIFTS_RISK_TO, GOVERNS, COORDINATES_WITH, BLOCKS, MEMBER_OF, RISK_ASSESSED_IN, DEPLOYED_IN) | Peer review — governance, barriers, hazard scenarios, comparability fields |
| v0.2 | +1 (CapitalProject) | +9 (REALIZES, FUNDED_BY, COMMISSIONED_BY new; DEPLOYED_IN/USES_INSTRUMENT/IMPLEMENTED_BY/PRODUCES/FACES/SPECIFIES duplicate-id rows) | Resilience finance extension (Salkin / RCC, 5 May 2026) — capital-budget line items, debt-service modeling, multi-source funding stack, monetized co-benefits |
| **Total** | **21** | **53** | **Planning + solutions + tech + equity + consolidation + AR6 pathways + public release + peer review + resilience finance** |

---

## References

- **Student Ontology:** `resources/ruowen-climate-adaptation.py`
- **IPCC AR6 WGII:** Chapter 17 (Decision-Making Options for Managing Risk)
- **UNDRR Sendai Framework:** Disaster risk reduction framework
- **CRF 2024:** City Resilience Framework (Resilient Cities Network)
- **C40 Climate Hazards:** Climate hazard typology (13 categories, 31 hazards)

---

## Notes for Future Work

1. **Extraction Schema Update (May 15):** All Phase 2 additions must be added to extraction-schema-v1.json
2. **Viewer Testing:** Ensure all new nodes/relationships render correctly
3. **Query Patterns:** Document example queries enabled by Phase 2 additions
4. **Documentation:** Update TYPES-EXTRACTION-SUMMARY.md and RELATIONSHIPS-EXTRACTION-SUMMARY.md
5. **Validation:** Test ontology against real adaptation plans to validate planning-domain completeness

## Corpus mining distribution — rejected/deferred (2026-04-24)

_Applied from decisions/distribution-decisions.json._

- **[rejected]** `hazard` / `hazard:rcc.inadequate_basic_services` — Inadequate Basic Municipal Services
  - Rationale: Too broad; already covered by rcc.infrastructure_failure when chronic.
- **[rejected]** `solution_category` / `solution_category:waste_management` — Waste Management
  - Rationale: No clear climate adaptation or resilience application.
- **[rejected]** `hazard` / `hazard:rcc.waste_management_systems` — Waste Management Systems
  - Rationale: no clear climate adaptation and resilience application
- **[rejected]** `hazard` / `hazard:rcc.housing_vulnerability` — Housing Vulnerability / Inadequate Housing
  - Rationale: not a climate hazard, should be covered in a vulnerability vocabulary
- **[rejected]** `hazard` / `hazard:rcc.sustainable_mobility_infrastructure` — Sustainable Mobility Infrastructure
  - Rationale: not clear enough connection to adaptation and resilience
- **[rejected]** `urban_sector` / `urban_sector:agricultural_finance_insurance` — Agricultural Finance & Risk Management
  - Rationale: not really urban relevant
- **[rejected]** `solution_category` / `solution_category:disaster_preparedness` — Disaster Preparedness and Emergency Response
  - Rationale: this isnt functional, its sectoral. we will accept the new urban sector recommdnation instead to tag these

## Corpus mining mechanisms — rejected/deferred (2026-04-25)

_Applied from decisions/mechanisms-decisions.json._

- **[rejected]** `mechanism` / `9` — Provide Integrated Climate Decision-Support Tools
  - Rationale: these all seem to be the same example, and it doesnt make sense to add a mechanism for one example. this can also be classified under forecast_and_model
- **[rejected]** `mechanism` / `247` — Deploy Integrated Urban Resilience Assessment Tools
  - Rationale: can be put under forecast_and_model Forecast and Model
- **[rejected]** `mechanism` / `98` — Assess Urban Resilience Using Integrated Models
  - Rationale: categorize under forecast_and_model Forecast and Model
- **[rejected]** `mechanism` / `588` — Model Urban Drainage Systems
  - Rationale: categorize under forecast_and_model Forecast and Model
- **[rejected]** `mechanism` / `228` — Generate Evidence-Based Adaptation Recommendations
  - Rationale: categorize under forecast_and_model
- **[rejected]** `mechanism` / `432` — Train Staff in Climate Modeling Tools
  - Rationale: categorize under forecast_and_model
- **[rejected]** `mechanism` / `48` — Maintain Vulnerable Population Registry
  - Rationale: categorize under monitor and/or govern
- **[rejected]** `mechanism` / `302` — Monitor Hydrological Conditions
  - Rationale: categorize under monitor
- **[rejected]** `mechanism` / `114` — Provide Backup Power via Distributed Energy Storage
  - Rationale: categorize under harden
- **[rejected]** `mechanism` / `10` — Disseminate Real-Time Environmental Data
  - Rationale: categorize under monitor and / or inform_and_alert
- **[rejected]** `mechanism` / `37` — Disseminate Emergency Alerts
  - Rationale: categorize under inform_and_alert
- **[rejected]** `mechanism` / `53` — Assess Resilience Using Standardized Index
  - Rationale: categoriize under monitor and/or govern
- **[rejected]** `mechanism` / `124` — Downscale Climate Projections
  - Rationale: categorize under forecast_and_model
- **[rejected]** `mechanism` / `170` — Deploy Decision-Support Tools
  - Rationale: categorize under forecast_and_model and/or govern
- **[rejected]** `mechanism` / `237` — Model Economic Impacts of Disruptions
  - Rationale: categorize under forecast_and_model
- **[deferred]** `mechanism` / `326` — Deploy Geothermal Heat Pumps
  - Rationale: categorize under harden (for now)
- **[rejected]** `mechanism` / `445` — Establish Performance Targets for Planning Controls
  - Rationale: categorize under monitor and /or govern
- **[rejected]** `mechanism` / `4` — Harden Critical Infrastructure Against Flooding
  - Rationale: categorize under harden

## Corpus mining plans — rejected/deferred (2026-04-26)

_Applied from decisions/plans-decisions.json._

- **[rejected]** `plan_property` / `prop:geographic_scope` — Geographic Scope
  - Rationale: redundant with the geogrpahy relationship
- **[rejected]** `plan_relationship` / `rel:FUNDED_BY` — FUNDED_BY
  - Rationale: these will almost all be funded by municpalities
