ALTER TABLE "tutors"
ADD COLUMN "telegramChatId" TEXT,
ADD COLUMN "reportChannel" "ReportChannel" NOT NULL DEFAULT 'NONE';

CREATE UNIQUE INDEX "tutors_telegramChatId_key" ON "tutors"("telegramChatId");
