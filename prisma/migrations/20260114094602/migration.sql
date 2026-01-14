-- CreateTable
CREATE TABLE "BreakTime" (
    "id" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "workingHoursId" TEXT NOT NULL,

    CONSTRAINT "BreakTime_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BreakTime_workingHoursId_idx" ON "BreakTime"("workingHoursId");

-- AddForeignKey
ALTER TABLE "BreakTime" ADD CONSTRAINT "BreakTime_workingHoursId_fkey" FOREIGN KEY ("workingHoursId") REFERENCES "WorkingHours"("id") ON DELETE CASCADE ON UPDATE CASCADE;
