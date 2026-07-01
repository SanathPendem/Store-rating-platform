import { Client } from 'pg';

const passwords = ['', 'postgres', 'admin', 'password', 'root'];

async function probe() {
  for (const pwd of passwords) {
    console.log(`Trying password: "${pwd}"`);
    const client = new Client({
      host: 'localhost',
      port: 5432,
      user: 'postgres',
      password: pwd,
      database: 'postgres',
    });
    try {
      await client.connect();
      console.log(`SUCCESS! Connected using password: "${pwd}"`);
      await client.end();
      return;
    } catch (err: any) {
      console.log(`Failed with password: "${pwd}" - error code: ${err.code}`);
    }
  }
  console.log('None of the common passwords worked.');
}

probe();
