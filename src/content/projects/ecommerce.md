---
slug: "ecommerce-data-platform"
number: "01"
title: "E-Commerce Data Platform"
category: "BATCH PIPELINES / ANALYTICS ENGINEERING"
summary: "I built a batch pipeline that publishes seven reporting tables from roughly 99,000 historical orders. When a quality check fails, the previous reports stay available."
repository: "https://github.com/rulnin/ecommerce-data-platform"
highlight: "Retry-safe ingestion. Quality-gated publication."
tags: ["Python", "PostgreSQL", "dbt", "Airflow", "Metabase"]
flow: ["CSV · FX · SQL Server", "PostgreSQL", "dbt + quality gate", "Metabase"]
revision: "a560332310c31207301e1e5e3a266281026aa2ad"
reviewed: "2026-11-17"
dataset: "Historical Olist orders, dated ECB FX, synthetic inventory"
outputs: "Seven published reporting tables"
---
## Overview

The repository’s test demo walks through three runs. A passing run publishes the reporting tables. A run with invalid data leaves those tables available. Once the data is corrected, a passing run publishes the new results. [See how the repository tests publication](https://github.com/rulnin/ecommerce-data-platform/blob/a560332310c31207301e1e5e3a266281026aa2ad/docs/testing.md).

A local batch analytics platform combining historical Brazilian commerce orders, dated foreign-exchange observations, and synthetic inventory. Python loads the sources into PostgreSQL, dbt builds and validates analytical models, Airflow coordinates the workflow, and Metabase reads published results.

## The problem

Source data arrives with different formats and grains. Joining order items directly to payments can multiply values, and publishing partially validated transformations can expose misleading reports. This project separates those grains and makes publication a deliberate quality boundary.

## Architecture

<figure class="architecture-flow" aria-label="E-Commerce Data Platform architecture">
<figcaption>Data path <span>Local implementation</span></figcaption>
<ol class="architecture-stages">
<li><strong>Sources</strong><span>Olist CSV · dated ECB FX · synthetic SQL Server inventory</span></li>
<li><strong>Python ingestion</strong><span>Transactional loads and retry-safe checkpoints</span></li>
<li><strong>PostgreSQL</strong><span>Raw source tables and audit records</span></li>
<li><strong>dbt candidates</strong><span>Staging and dimensional marts</span></li>
<li><strong>Quality gate</strong><span>Complete dbt model and test results required</span></li>
<li><strong>Published reporting</strong><span>Seven tables replaced atomically → Metabase and analytical SQL</span></li>
</ol>
<div class="architecture-notes">
<p><strong>On quality failure</strong> Reject the candidate; keep the previous published reports.</p>
<p><strong>Orchestration</strong> Airflow coordinates ingestion, checks, publication, and verification.</p>
</div>
</figure>

This diagram is a simplified rendering of the [repository architecture](https://github.com/rulnin/ecommerce-data-platform/blob/a560332310c31207301e1e5e3a266281026aa2ad/docs/architecture.md). Airflow orchestrates ingestion, operational checks, warehouse publication, and analytics verification. Metabase reads independently through a reporting login.

## Technology stack

- **Python and SQL:** ingestion, audit records, and analytical queries.
- **PostgreSQL:** raw data, audit state, candidate models, and published tables.
- **SQL Server:** a synthetic inventory source, rather than actual business inventory.
- **dbt:** staging, dimensional models, and tests.
- **Airflow and Docker Compose:** orchestration and reproducible local services.
- **Metabase:** dashboards over the published reporting tables.

## Data flow

Three source types are loaded into PostgreSQL before transformation, validation, and publication. Reporting consumers read the published tables.

## Implementation

CSV loaders ingest the historical Olist snapshot. A dated FX loader retains observations under an explicit currency contract. A SQL Server loader imports synthetic inventory. Transactions and checkpoints support retry-safe ingestion.

Four dimensions and three facts form the seven consumer tables: customer, product, seller, date, order items, payments, and daily sales. Separate item and payment facts preserve their respective grains. The publication command builds candidate schemas, reads the current dbt artifacts, and requires a complete passing result set before replacing consumer tables in a PostgreSQL transaction.

## Data quality and testing

Tests cover natural keys, required values, relationships, source vocabulary, and financial reconciliation. Snapshot counts are compared with an explicitly configured baseline. Financial checks treat item values and payments independently.

The repository CI runs unit tests, disposable PostgreSQL integration tests, and a Docker-based synthetic publication demo. The demo exercises rejection, preservation of prior results, and publication after corrected data. These are repository capabilities; the full data platform was not executed as part of building this website.

## Monitoring and operations

Airflow provides task-level orchestration. Audit data, operational summaries, and documented backup and recovery procedures help inspect runs. A rejected publication preserves prior consumer reports. A later analytics-verification failure does not roll back an already completed publication.

## Engineering challenges

- Avoiding double counting across item and payment grains.
- Coordinating cooperating loaders and publication with database locks.
- Preventing incomplete or stale dbt artifacts from opening the publication gate.
- Preserving a usable reporting surface when candidate validation fails.

## Results and lessons learned

The repository documents a verified historical snapshot of **99,441 orders, 112,650 items, and 103,886 payment entries**, plus seven published reporting tables. These are recorded dataset counts, not performance benchmarks independently reproduced for this portfolio.

The central lesson is that building a table and publishing a reliable reporting contract are separate concerns. Explicit gates and isolated candidates make failure behavior easier to reason about.

## Scope and limitations

This is a local demonstration, with no verified production deployment. Inventory is synthetic and FX coverage is partial. Delivered item value excludes freight, refunds, fees, and taxes; it is not profit or accounting revenue. Olist source data is attributed in the repository under CC BY-NC-SA 4.0. No source records or derived dataset are distributed by this website.

## Explore the implementation

[GitHub repository](https://github.com/rulnin/ecommerce-data-platform) · [Quality contract](https://github.com/rulnin/ecommerce-data-platform/blob/a560332310c31207301e1e5e3a266281026aa2ad/docs/data-quality.md) · [Testing guide](https://github.com/rulnin/ecommerce-data-platform/blob/a560332310c31207301e1e5e3a266281026aa2ad/docs/testing.md) · [Recorded analytics results](https://github.com/rulnin/ecommerce-data-platform/blob/a560332310c31207301e1e5e3a266281026aa2ad/docs/analytics-results.md)
