import bcrypt from 'bcrypt';
import { db } from '../src/lib/db';

async function seedAdmin() {
  const email = 'admin@salon.local';
  const password = 'admin123'; // Change this!
  
  const hash = await bcrypt.hash(password, 10);
  
  db.prepare(`
    UPDATE users 
    SET password_hash = ?
    WHERE email = ?
  `).run(hash, email);
  
  console.log(`Admin password set for ${email}`);
  console.log(`Password: ${password}`);
  console.log(`Hash: ${hash}`);
}

seedAdmin().catch(console.error);