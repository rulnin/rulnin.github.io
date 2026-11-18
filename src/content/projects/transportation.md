---
slug: "transportation-data-lakehouse"
number: "02"
title: "Transportation Data Lakehouse"
category: "LAKEHOUSE / DATA QUALITY"
summary: "I built a lakehouse that produced reconciled metrics for about six million valid NYC taxi trips across two months. Rejected records retain their source and a reason code."
repository: "https://github.com/rulnin/aws-inspired-transportation-lakehouse"
highlight: "Checksum verification. Quarantine with lineage."
tags: ["Spark", "Iceberg", "MinIO", "Trino", "Airflow"]
flow: ["NYC TLC Parquet", "MinIO Bronze", "Iceberg Silver / Gold", "Trino"]
revision: "cc21cb20a81016130c3492893b9c44fc63b677f2"
reviewed: "2026-11-17"
dataset: "NYC TLC Yellow Taxi monthly Parquet"
outputs: "Monthly, hourly, and pickup-zone Gold aggregates"
---
## Overview

A reproducible local batch lakehouse for public NYC TLC Yellow Taxi trip records. The platform keeps original source files, classifies records with explicit quality rules, builds reconciled analytical aggregates, and exposes those tables through SQL.

> This is an AWS-inspired local project. It does not provision AWS resources or demonstrate AWS production experience. Spark runs in local mode.

## The problem

Monthly trip files need to be safe to ingest again, traceable to their source, and inspectable when records fail validation. Analysts also need consistent metric definitions rather than ad hoc calculations over raw files.

## Architecture

<figure class="architecture-flow" aria-label="Transportation Data Lakehouse architecture">
<figcaption>Data path <span>Local implementation</span></figcaption>
<ol class="architecture-stages">
<li><strong>Source</strong><span>Official NYC TLC Parquet files</span></li>
<li><strong>Python → MinIO Bronze</strong><span>Unchanged bytes, SHA-256 digest, and lineage manifest</span></li>
<li><strong>Spark local mode</strong><span>Canonical schema and explicit quality classification</span></li>
<li><strong>Iceberg Silver</strong><span>Valid trip records, partitioned by source month</span></li>
<li><strong>Iceberg Gold</strong><span>Reconciled monthly, hourly, and pickup-zone aggregates</span></li>
<li><strong>Trino SQL</strong><span>Query Iceberg tables through the shared catalog</span></li>
</ol>
<div class="architecture-notes">
<p><strong>Rejected records</strong> Spark routes invalid rows into a separate Iceberg quarantine table with reason codes and lineage.</p>
<p><strong>Catalog</strong> Hive Metastore with PostgreSQL shares table metadata between Spark and Trino.</p>
<p><strong>Operations</strong> Airflow orchestrates processing. Prometheus and Grafana expose pipeline and service metrics.</p>
</div>
</figure>

This simplified diagram follows the [repository architecture](https://github.com/rulnin/aws-inspired-transportation-lakehouse/blob/cc21cb20a81016130c3492893b9c44fc63b677f2/docs/architecture.md). An object store retains source bytes, while Iceberg provides analytical tables and partition-scoped replacement. A shared catalog lets Spark write tables that Trino can query.

## Technology stack

Python, Spark, Apache Iceberg, MinIO, Hive Metastore, PostgreSQL, Trino, Airflow, Docker Compose, Prometheus, and Grafana. Development checks use pytest, Ruff, uv, and GitHub Actions. Local service mappings to AWS concepts are comparisons, not service equivalence.

## Data flow

1. Python downloads official TLC monthly Parquet files with bounded retries and checksums.
2. Bronze retains unchanged file bytes and a manifest with source URL, month, retrieval time, run ID, byte count, and SHA-256 digest.
3. Verification compares stored bytes with the manifest and reads source row counts.
4. Spark canonicalizes the schema and writes valid records to Iceberg Silver. Invalid records retain lineage and reason codes in quarantine.
5. Spark builds monthly, hourly, and pickup-zone Gold aggregates. Reconciliation checks run before writing outputs.
6. Trino queries the same Iceberg catalog using documented analytical SQL.

## Implementation and reliability

The medallion design separates preservation, classification, and analytical modeling. Optional source fields become typed nulls; known aliases are mapped explicitly. Required missing columns fail processing rather than silently changing the contract.

Silver and quarantine are partitioned by source month. Month-filtered overwrites make retries repeatable. Their commits are independent: a failure between commits fails the run, and rerunning the month repairs both outputs. Bronze remains available for replay. Gold tables are also replaced per month after reconciliation.

## Data quality and testing

Timestamp presence and order, nonnegative trip distance, valid location domains, and castability determine quarantine. Negative monetary values are retained with warning flags because adjustments cannot be dismissed without domain evidence.

Silver plus quarantine counts must reconcile to Bronze. Gold trip counts and financial aggregates reconcile to Silver. The repository includes unit tests and opt-in service integration and end-to-end checks. CI runs Ruff, DAG syntax compilation, and unit tests; it does not run the entire service stack. The end-to-end fixture contains four rows and does not download the real TLC dataset.

## Monitoring and operations

Airflow orchestrates ingestion and processing. Structured logs and pipeline metrics expose row counts and stage behavior. Prometheus collects metrics and Grafana supplies provisioned dashboards. The operations runbook covers startup, backfills, retries, and recovery.

## Engineering challenges

- Preserving source lineage through schema normalization and aggregation.
- Making rejected records explainable rather than silently dropping them.
- Sharing Iceberg tables between Spark and Trino through one metastore.
- Keeping a multi-service stack manageable on a single development machine.

## Results and lessons learned

The repository records Gold results for January and February 2024: **2,964,568** and **3,007,519** valid trips respectively. These are repository-reported results, not a benchmark reproduced for this website. Gold metric definitions explain the grain and treatment of source-reported amounts.

Explicit contracts make data quality decisions reviewable. Replayable source files, reason-coded quarantine, and reconciliation checks provide a clearer recovery path than a pipeline that only produces a final table.

## Scope and limitations

The implementation uses one local machine, local-mode Spark, and an S3-compatible MinIO service. It does not validate AWS IAM, S3, Glue, EMR, Athena, MWAA, or CloudWatch. Only Yellow Taxi monthly records are in scope. Source-reported total amount is not settlement revenue or profit, and quarantine is a technical classification rather than a verdict about trip legitimacy.

## Explore the implementation

[GitHub repository](https://github.com/rulnin/aws-inspired-transportation-lakehouse) · [Data quality rules](https://github.com/rulnin/aws-inspired-transportation-lakehouse/blob/cc21cb20a81016130c3492893b9c44fc63b677f2/docs/data-quality.md) · [Gold metric definitions](https://github.com/rulnin/aws-inspired-transportation-lakehouse/blob/cc21cb20a81016130c3492893b9c44fc63b677f2/docs/gold-metrics.md) · [Operations runbook](https://github.com/rulnin/aws-inspired-transportation-lakehouse/blob/cc21cb20a81016130c3492893b9c44fc63b677f2/docs/operations-runbook.md)
