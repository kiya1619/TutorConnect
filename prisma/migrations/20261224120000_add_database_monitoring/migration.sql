CREATE TABLE "login_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ipAddress" VARCHAR(45) NOT NULL,
    "userAgent" VARCHAR(512),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "login_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "login_events_createdAt_idx" ON "login_events"("createdAt");
CREATE INDEX "login_events_userId_createdAt_idx" ON "login_events"("userId", "createdAt");
ALTER TABLE "login_events" ADD CONSTRAINT "login_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "database_metric_snapshots" (
    "id" TEXT NOT NULL,
    "transactionsCommitted" BIGINT NOT NULL,
    "transactionsRolledBack" BIGINT NOT NULL,
    "sampledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "database_metric_snapshots_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "database_metric_snapshots_sampledAt_idx" ON "database_metric_snapshots"("sampledAt");
