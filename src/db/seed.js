import bcrypt from 'bcryptjs';
import db from './database.js';

const seedAdmin = () => {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@finance.com');
  if (existing) {
    console.log('Admin already exists. Skipping seed.');
    return;
  }

  const hash = bcrypt.hashSync('Admin@123', 10);
  db.prepare(`
    INSERT INTO users (name, email, password, role, status)
    VALUES (?, ?, ?, 'admin', 'active')
  `).run('Super Admin', 'admin@finance.com', hash);

  console.log('✅ Admin user created:');
  console.log('   Email:    admin@finance.com');
  console.log('   Password: Admin@123');
};

seedAdmin();