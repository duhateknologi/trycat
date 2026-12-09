CREATE TYPE "OrderStatus" AS ENUM ('pending', 'paid', 'expired', 'failed');

CREATE TABLE "payment_order" (
    "id" UUID NOT NULL,
    "orderId" VARCHAR(50) NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'pending',
    "qrUrl" VARCHAR(500),
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "midtransTransactionId" VARCHAR(64),
    "paidAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_order_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "payment_order_orderId_key" ON "payment_order"("orderId");
CREATE INDEX "payment_order_userId_createdAt_idx" ON "payment_order"("userId", "createdAt");
CREATE INDEX "payment_order_status_idx" ON "payment_order"("status");
CREATE UNIQUE INDEX "payment_order_one_pending" ON "payment_order"("userId") WHERE "status" = 'pending';
ALTER TABLE "payment_order" ADD CONSTRAINT "payment_order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
