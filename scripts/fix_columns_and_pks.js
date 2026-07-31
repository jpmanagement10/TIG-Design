require('dotenv').config({ path: '.env.local' });
const { Pool } = require('@neondatabase/serverless');
const ws = require('ws');
const { neonConfig } = require('@neondatabase/serverless');
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function fixColumnsAndPKs() {
  const queries = [
    // model_capability
    `DO $$ BEGIN ALTER TABLE "model_capability" RENAME COLUMN "modelId" TO model_id; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "model_capability" RENAME COLUMN "capabilityCode" TO capability_code; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "model_capability" DROP CONSTRAINT model_capability_pkey; EXCEPTION WHEN others THEN null; END $$;`,
    `ALTER TABLE "model_capability" ADD CONSTRAINT model_capability_pkey PRIMARY KEY (model_id, capability_code);`,

    // role_permission
    `DO $$ BEGIN ALTER TABLE "role_permission" RENAME COLUMN "roleId" TO role_id; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "role_permission" RENAME COLUMN "permissionId" TO permission_id; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "role_permission" DROP CONSTRAINT role_permission_pkey; EXCEPTION WHEN others THEN null; END $$;`,
    `ALTER TABLE "role_permission" ADD CONSTRAINT role_permission_pkey PRIMARY KEY (role_id, permission_id);`,

    // authenticator
    `DO $$ BEGIN ALTER TABLE "authenticator" RENAME COLUMN "credentialID" TO credential_id; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "authenticator" RENAME COLUMN "userId" TO user_id; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "authenticator" RENAME COLUMN "providerAccountId" TO provider_account_id; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "authenticator" RENAME COLUMN "credentialPublicKey" TO credential_public_key; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "authenticator" RENAME COLUMN "credentialDeviceType" TO credential_device_type; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "authenticator" RENAME COLUMN "credentialBackedUp" TO credential_backed_up; EXCEPTION WHEN others THEN null; END $$;`,
    `DO $$ BEGIN ALTER TABLE "authenticator" DROP CONSTRAINT authenticator_pkey; EXCEPTION WHEN others THEN null; END $$;`,
    `ALTER TABLE "authenticator" ADD CONSTRAINT authenticator_pkey PRIMARY KEY (user_id, credential_id);`
  ];

  for (const q of queries) {
    try {
      await pool.query(q);
      console.log('Success:', q);
    } catch (e) {
      console.log('Error/Notice on:', q, '->', e.message);
    }
  }

  // Verify
  const r = await pool.query(`
    SELECT table_name, column_name 
    FROM information_schema.columns 
    WHERE table_name IN ('model_capability', 'role_permission', 'authenticator')
    ORDER BY table_name, ordinal_position
  `);
  console.log('Verified Columns:', JSON.stringify(r.rows, null, 2));

  pool.end();
}

fixColumnsAndPKs();
