import { Client } from 'pg';

async function probe() {
  const credentials = [
    { user: 'addruser', pass: 'addrpass' },
    { user: 'postgres', pass: 'addrpass' }
  ];

  for (const cred of credentials) {
    console.log(`Trying connection for user: "${cred.user}" with password: "${cred.pass}"`);
    const client = new Client({
      host: 'localhost',
      port: 5432,
      user: cred.user,
      password: cred.pass,
      database: 'postgres', // default DB to connect first
    });
    try {
      await client.connect();
      console.log(`SUCCESS! Connected user: "${cred.user}" using password: "${cred.pass}"`);
      await client.end();
      return;
    } catch (err: any) {
      console.log(`Failed for user "${cred.user}": ${err.message}`);
    }
  }
}

probe();
