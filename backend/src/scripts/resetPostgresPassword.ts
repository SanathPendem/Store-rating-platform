import { Client } from 'pg';

async function resetPassword() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: 'any_password_because_in_trust_mode',
    database: 'postgres',
  });

  try {
    await client.connect();
    console.log('Connected to PostgreSQL in trust mode. Setting password for "postgres" user...');
    await client.query("ALTER USER postgres WITH PASSWORD 'postgrespassword'");
    console.log('Password altered successfully!');
  } catch (err) {
    console.error('Failed to set password:', err);
  } finally {
    await client.end();
  }
}

resetPassword();
