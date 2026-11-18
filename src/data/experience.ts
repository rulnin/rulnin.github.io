/** Selected roles from an owner-confirmed CV or employment record. */
export interface ExperienceEntry {
  company: string;
  title: string;
  start: string; // YYYY-MM
  end?: string; // YYYY-MM; omit only when confirmed to be current
  responsibilities: string[];
  source: string; // Provenance for review, e.g. owner-supplied CV and date
}

export const experience: ExperienceEntry[] = [
  {
    company: 'Jatis Mobile',
    title: 'Data Engineer',
    start: '2025-06',
    end: '2026-09',
    responsibilities: [
      'Built and maintained ETL pipelines that brought data from databases, APIs, and flat files into centralized storage.',
      'Validated datasets for reporting and monitored workflows for data freshness and reliability.',
    ],
    source: 'Owner-provided CV',
  },
  {
    company: 'Kimia Farma',
    title: 'Big Data Analytics Intern',
    start: '2025-04',
    end: '2025-05',
    responsibilities: [
      'Combined transaction, inventory, branch, and product data into a BigQuery analysis table and used it to build a performance dashboard in Looker Studio.',
    ],
    source: 'Owner-provided CV',
  },
  {
    company: 'PT Pukka Indonusa',
    title: 'System Specialist',
    start: '2023-01',
    end: '2025-03',
    responsibilities: [
      'Helped roll out a digital system for garment CAD and cutting-room operations, including testing and user training.',
      'Built reports and dashboards with SQL Server and SQL Server Reporting Services (SSRS) to track business processes.',
    ],
    source: 'Owner-provided CV',
  },
];
