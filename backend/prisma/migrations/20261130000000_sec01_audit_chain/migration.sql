-- EPIC-SEC-01 (S47), story US-SEC01-006, AC-SEC-PLT-34: a tamper-evident audit log, one chain for each company (decision L-02).
-- Every new row carries the chain name (the company, or GLOBAL), the hash of the row before it in the chain and its own hash.
-- Rows written before this migration have no chain and are left as they are.
ALTER TABLE "audit_log" ADD COLUMN "chain" VARCHAR(10), ADD COLUMN "prev_hash" CHAR(64), ADD COLUMN "entry_hash" CHAR(64), ADD COLUMN "seq" BIGSERIAL;
CREATE INDEX "audit_log_chain_seq_idx" ON "audit_log" ("chain", "seq");
CREATE TABLE "audit_chain_head" ("chain" VARCHAR(10) NOT NULL, "last_hash" CHAR(64) NOT NULL, "updated_at" TIMESTAMP(3) NOT NULL, CONSTRAINT "audit_chain_head_pkey" PRIMARY KEY ("chain"));
