-- EPIC-LGN-05 (US-LGN05-001): the workspace (role) a user used last in a company.
-- CreateTable
CREATE TABLE "user_workspaces" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "company_code" VARCHAR(10) NOT NULL,
    "role_code" VARCHAR(30) NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_workspaces_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_workspaces_user_id_company_code_key" ON "user_workspaces"("user_id", "company_code");
