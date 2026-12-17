-- CreateTable
CREATE TABLE "page_views" (
    "id" TEXT NOT NULL,
    "websiteId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "kind" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "page_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "page_views_websiteId_date_idx" ON "page_views"("websiteId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "page_views_websiteId_date_kind_key" ON "page_views"("websiteId", "date", "kind");

-- AddForeignKey
ALTER TABLE "page_views" ADD CONSTRAINT "page_views_websiteId_fkey" FOREIGN KEY ("websiteId") REFERENCES "websites"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
