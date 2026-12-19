import db from '../config/db.js';

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error('Usage: npm run admin:promote -- user@example.com');
  process.exitCode = 1;
} else {
  try {
    const [users] = await db.query(
      'SELECT user_id, role FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      console.error('No account found for that email. Register it first, then retry.');
      process.exitCode = 1;
    } else if (users[0].role === 'admin') {
      console.log('That account already has the admin role.');
    } else {
      await db.query('UPDATE users SET role = ? WHERE user_id = ?', [
        'admin',
        users[0].user_id,
      ]);
      console.log('Admin role assigned. Sign in again to receive an updated token.');
    }
  } catch (error) {
    console.error('Unable to promote account:', error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}