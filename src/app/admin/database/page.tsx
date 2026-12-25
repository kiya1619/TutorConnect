import { db } from "@/lib/db";
import DatabaseRefreshButton from "@/components/DatabaseRefreshButton";

const tableInfo = [
  { name: "users", description: "Account identity, contact details, role, and status", count: () => db.user.count() },
  { name: "parents", description: "Parent profile, location, and reporting preferences", count: () => db.parent.count() },
  { name: "children", description: "Learner profiles linked to parent accounts", count: () => db.child.count() },
  { name: "tutors", description: "Tutor profile, subjects, rates, status, and ratings", count: () => db.tutor.count() },
  { name: "tutor_education", description: "Tutor education history", count: () => db.tutorEducation.count() },
  { name: "tutor_documents", description: "Tutor document metadata and file locations", count: () => db.tutorDocument.count() },
  { name: "requests", description: "Tutor requests, subject, schedule, budget, and status", count: () => db.tutorRequest.count() },
  { name: "contracts", description: "Tutor assignments, rates, dates, and contract status", count: () => db.contract.count() },
  { name: "session_logs", description: "Lesson logs, review status, and payment amounts", count: () => db.sessionLog.count() },
  { name: "payouts", description: "Tutor payout totals, periods, and payment status", count: () => db.payout.count() },
  { name: "parent_payments", description: "Parent payment records and references", count: () => db.parentPayment.count() },
  { name: "ratings", description: "Parent ratings and comments for tutors", count: () => db.rating.count() },
  { name: "conversations", description: "Message conversation participants and timestamps", count: () => db.conversation.count() },
  { name: "messages", description: "Conversation messages and read timestamps", count: () => db.message.count() },
  { name: "notifications", description: "In-app notifications and read status", count: () => db.notification.count() },
  { name: "audit_log", description: "Admin actions and associated change details", count: () => db.auditLog.count() },
  { name: "settings", description: "Global commission and reporting settings", count: () => db.settings.count() },
  { name: "login_events", description: "Successful sign-in timestamps, source IPs, and browser details", count: () => db.loginEvent.count() },
  { name: "database_metric_snapshots", description: "Saved transaction counters used to calculate transaction rates", count: () => db.databaseMetricSnapshot.count() },
] as const;

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${formatNumber(bytes)} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(size)} ${units[unit]}`;
}

export default async function AdminDatabasePage() {
  const [counts, databaseStats, connectionStats, transactionStats, previousSample, hasStatementStats] = await Promise.all([
    Promise.all(tableInfo.map((table) => table.count())),
    db.$queryRaw<Array<{ database: string; totalSize: string; totalBytes: string }>>`
      SELECT current_database() AS database,
        pg_size_pretty(pg_database_size(current_database())) AS "totalSize",
        pg_database_size(current_database())::text AS "totalBytes"
    `,
    db.$queryRaw<Array<{ active: number; idle: number; idleInTransaction: number; total: number; maxConnections: number }>>`
      SELECT
        count(*) FILTER (WHERE state = 'active')::int AS active,
        count(*) FILTER (WHERE state = 'idle')::int AS idle,
        count(*) FILTER (WHERE state LIKE 'idle in transaction%')::int AS "idleInTransaction",
        count(*)::int AS total,
        current_setting('max_connections')::int AS "maxConnections"
      FROM pg_stat_activity
      WHERE datname = current_database()
    `,
    db.$queryRaw<Array<{ committed: string; rolledBack: string }>>`
      SELECT xact_commit::text AS committed, xact_rollback::text AS "rolledBack"
      FROM pg_stat_database
      WHERE datname = current_database()
    `,
    db.databaseMetricSnapshot.findFirst({ orderBy: { sampledAt: "desc" } }),
    db.$queryRaw<Array<{ enabled: boolean }>>`
      SELECT EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'pg_stat_statements'
      ) AS enabled
    `,
  ]);

  const currentTransactions = transactionStats[0];
  const sampledAt = new Date();
  const currentSample = currentTransactions
    ? await db.databaseMetricSnapshot.create({
        data: {
          transactionsCommitted: BigInt(currentTransactions.committed),
          transactionsRolledBack: BigInt(currentTransactions.rolledBack),
          sampledAt,
        },
      })
    : null;
  if (currentSample) {
    await db.databaseMetricSnapshot.deleteMany({
      where: { sampledAt: { lt: new Date(sampledAt.getTime() - 30 * 24 * 60 * 60 * 1000) } },
    });
  }

  const previousSampleSeconds = previousSample && currentSample
    ? (currentSample.sampledAt.getTime() - previousSample.sampledAt.getTime()) / 1000
    : 0;
  const transactionRate = previousSample && currentSample && previousSampleSeconds > 0
    ? Number(
        currentSample.transactionsCommitted + currentSample.transactionsRolledBack -
          previousSample.transactionsCommitted - previousSample.transactionsRolledBack,
      ) / previousSampleSeconds
    : null;

  let slowQueries: Array<{ query: string; calls: string; meanMs: number; totalMs: number }> = [];
  let statementStatsError = false;
  if (hasStatementStats[0]?.enabled) {
    try {
      slowQueries = await db.$queryRaw<typeof slowQueries>`
        SELECT left(query, 240) AS query,
          calls::text AS calls,
          mean_exec_time::float8 AS "meanMs",
          total_exec_time::float8 AS "totalMs"
        FROM pg_stat_statements
        WHERE query NOT ILIKE '%pg_stat_statements%'
        ORDER BY mean_exec_time DESC
        LIMIT 5
      `;
    } catch {
      statementStatsError = true;
    }
  }

  const tableSizes = await db.$queryRaw<Array<{
    tableName: string;
    tableSize: string;
    indexSize: string;
    totalSize: string;
  }>>`
    SELECT c.relname AS "tableName",
      pg_size_pretty(pg_table_size(c.oid)) AS "tableSize",
      pg_size_pretty(pg_indexes_size(c.oid)) AS "indexSize",
      pg_size_pretty(pg_total_relation_size(c.oid)) AS "totalSize"
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
    ORDER BY c.relname
  `;

  const sizesByName = new Map(tableSizes.map((table) => [table.tableName, table]));
  const totalRecords = counts.reduce((sum, count) => sum + count, 0);
  const databaseName = databaseStats[0]?.database ?? "Unknown";
  const databaseSize = databaseStats[0]?.totalSize ?? "Unavailable";
  const usedBytes = Number(databaseStats[0]?.totalBytes);
  const storageLimitBytes = Number(process.env.DATABASE_STORAGE_LIMIT_BYTES);
  const hasStorageLimit = Number.isFinite(storageLimitBytes) && storageLimitBytes > 0;
  const remainingBytes = hasStorageLimit && Number.isFinite(usedBytes)
    ? Math.max(0, storageLimitBytes - usedBytes)
    : null;
  const connections = connectionStats[0];
  const saturation = connections && connections.maxConnections > 0
    ? Math.min(100, (connections.total / connections.maxConnections) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-5 py-8">
      <section className="rounded-3xl bg-slate-950 px-7 py-8 text-white sm:px-10">
        <p className="text-sm font-bold uppercase tracking-[.18em] text-teal-300">System administration</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Database monitoring</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
          Review the database structure, record counts, and storage footprint. Personal records are not shown here.
        </p>
      </section>

      <section aria-label="Database summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Connection</p>
          <p className="mt-2 text-xl font-bold text-emerald-700">Connected</p>
          <p className="mt-1 text-sm text-slate-500">PostgreSQL · {databaseName}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Application tables</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{tableInfo.length}</p>
          <p className="mt-1 text-sm text-slate-500">Tables defined in the app schema</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Total records</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{formatNumber(totalRecords)}</p>
          <p className="mt-1 text-sm text-slate-500">Across all application tables</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Remaining storage</p>
          <p className="mt-2 text-xl font-bold text-slate-950">
            {remainingBytes === null ? "Limit not configured" : formatBytes(remainingBytes)}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {remainingBytes === null
              ? "Set DATABASE_STORAGE_LIMIT_BYTES to your provider quota"
              : `${databaseSize} used of ${formatBytes(storageLimitBytes)}`}
          </p>
        </article>
      </section>

      <section aria-label="Database health metrics" className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-950">Database health</h2>
          <p className="mt-1 text-sm text-slate-500">Live connection state and PostgreSQL performance statistics.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">Active connections</p>
            <p className="mt-2 text-2xl font-bold text-slate-950">{connections?.active ?? "—"}</p>
            <p className="mt-1 text-xs text-slate-500">Currently running a query</p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">Idle connections</p>
            <p className="mt-2 text-2xl font-bold text-slate-950">{connections?.idle ?? "—"}</p>
            <p className="mt-1 text-xs text-slate-500">Open and waiting for work</p>
            {Boolean(connections?.idleInTransaction) && <p className="mt-1 text-xs font-semibold text-amber-700">{connections?.idleInTransaction} idle in transaction</p>}
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">Connection saturation</p>
            <p className="mt-2 text-2xl font-bold text-slate-950">{connections ? `${saturation.toFixed(1)}%` : "—"}</p>
            <p className="mt-1 text-xs text-slate-500">{connections?.total ?? "—"} of {connections?.maxConnections ?? "—"} connections</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${saturation >= 85 ? "bg-rose-500" : saturation >= 65 ? "bg-amber-500" : "bg-teal-600"}`} style={{ width: `${saturation}%` }} /></div>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-500">Transaction rate</p>
            <p className="mt-2 text-2xl font-bold text-slate-950">{transactionRate === null || transactionRate < 0 ? "Collecting data" : `${transactionRate.toFixed(2)} / sec`}</p>
            <p className="mt-1 text-xs text-slate-500">Since the previous database page visit</p>
          </article>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Query performance</h2>
            <p className="mt-1 text-sm text-slate-500">Execution timing and slowest tracked query patterns.</p>
          </div>
          {!hasStatementStats[0]?.enabled && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">pg_stat_statements not enabled</span>}
          {statementStatsError && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Statistics access unavailable</span>}
        </div>
        {hasStatementStats[0]?.enabled && !statementStatsError && (
          slowQueries.length ? (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Query pattern</th><th className="px-4 py-3 text-right">Calls</th><th className="px-4 py-3 text-right">Average</th><th className="px-4 py-3 text-right">Total time</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{slowQueries.map((query, index) => <tr key={`${index}-${query.query}`}><td className="max-w-2xl px-4 py-3 font-mono text-xs text-slate-700"><span className="line-clamp-3">{query.query}</span></td><td className="px-4 py-3 text-right tabular-nums">{query.calls}</td><td className="px-4 py-3 text-right tabular-nums">{query.meanMs.toFixed(2)} ms</td><td className="px-4 py-3 text-right tabular-nums">{(query.totalMs / 1000).toFixed(2)} s</td></tr>)}</tbody>
              </table>
            </div>
          ) : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No query statistics are available yet.</p>
        )}
        {!hasStatementStats[0]?.enabled && <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Enable the PostgreSQL pg_stat_statements extension and add it to shared_preload_libraries to collect query execution times and slow query data.</p>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Table inventory</h2>
            <p className="mt-1 text-sm text-slate-500">Database size: {databaseSize}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-slate-500">Counts and storage are read from the live database.</p>
            <DatabaseRefreshButton />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Table</th>
                <th className="px-5 py-3">What it stores</th>
                <th className="px-5 py-3 text-right">Records</th>
                <th className="px-5 py-3 text-right">Data</th>
                <th className="px-5 py-3 text-right">Indexes</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableInfo.map((table, index) => {
                const size = sizesByName.get(table.name);
                return (
                  <tr key={table.name}>
                    <th scope="row" className="px-5 py-3 font-mono text-xs font-semibold text-slate-800">{table.name}</th>
                    <td className="px-5 py-3 text-slate-600">{table.description}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-900">{formatNumber(counts[index])}</td>
                    <td className="px-5 py-3 text-right text-slate-600">{size?.tableSize ?? "—"}</td>
                    <td className="px-5 py-3 text-right text-slate-600">{size?.indexSize ?? "—"}</td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-800">{size?.totalSize ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
