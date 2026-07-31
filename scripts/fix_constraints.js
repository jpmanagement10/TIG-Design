require('dotenv').config({ path: '.env.local' });
const { Pool } = require('@neondatabase/serverless');
const ws = require('ws');
const { neonConfig } = require('@neondatabase/serverless');
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function fixConstraints() {
  const queries = [
    `DO $$ BEGIN ALTER TABLE "model_capability" RENAME CONSTRAINT "model_capability_modelId_capabilityCode_pk" TO model_capability_pkey; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "role_permission" RENAME CONSTRAINT "role_permission_roleId_permissionId_pk" TO role_permission_pkey; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "authenticator" RENAME CONSTRAINT "authenticator_userId_credentialID_pk" TO authenticator_pkey; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "verificationToken" RENAME CONSTRAINT "verificationToken_identifier_token_pk" TO verification_token_pkey; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "account" RENAME CONSTRAINT "account_provider_providerAccountId_pk" TO account_pkey; EXCEPTION WHEN others THEN null; END $$;`
  ];

  for (const q of queries) {
    try {
      await pool.query(q);
      console.log('Executed:', q);
    } catch (e) {
      console.error('Error on:', q, e.message);
    }
  }

  // Check what composite pks look like now
  const r = await pool.query(`SELECT conrelid::regclass::text as tbl, conname FROM pg_constraint WHERE conrelid::regclass::text IN ('"model_capability"', '"role_permission"', '"authenticator"', '"verificationToken"', 'account') AND contype = 'p'`);
  console.log('Current PKs:', JSON.stringify(r.rows, null, 2));
  pool.end();
}

fixConstraints();
