import readline from 'node:readline';
import { closePool } from '../config/db.js';
import { anyAdminExists, createInitialAdmin } from '../services/admin.service.js';

function askQuestion(rl, promptText) {
  return new Promise((resolve) => {
    rl.question(promptText, (answer) => resolve(answer));
  });
}

function askHiddenPassword(promptText) {
  return new Promise((resolve) => {
    if (!process.stdin.isTTY) {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      rl.question(promptText, (answer) => {
        rl.close();
        resolve(answer);
      });
      return;
    }

    process.stdout.write(promptText);
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let password = '';

    const onData = (ch) => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(password);
      } else if (ch === '\u0003') {
        process.stdout.write('\n');
        process.exit(1);
      } else if (ch === '\u007f' || ch === '\b') {
        if (password.length > 0) {
          password = password.slice(0, -1);
          process.stdout.write('\b \b');
        }
      } else {
        password += ch;
        process.stdout.write('*');
      }
    };

    stdin.on('data', onData);
  });
}

async function run() {
  try {
    const alreadyExists = await anyAdminExists();
    if (alreadyExists) {
      console.log('[SETUP] An administrator account already exists. No changes made.');
      return;
    }

    let name = process.env.ADMIN_NAME?.trim();
    let email = process.env.ADMIN_EMAIL?.trim();
    let password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });

      try {
        if (!name) name = (await askQuestion(rl, 'Initial Admin full name: ')).trim();
        if (!email) email = (await askQuestion(rl, 'Initial Admin email: ')).trim();
      } finally {
        rl.close();
      }

      if (!password) {
        password = await askHiddenPassword(
          'Initial Admin password (min 8 chars, letter + number): '
        );
      }
    }

    const admin = await createInitialAdmin({ name, email, password });

    console.log('[SETUP] Initial Admin account created successfully:');
    console.log(`  ID:    ${admin.id}`);
    console.log(`  Name:  ${admin.name}`);
    console.log(`  Email: ${admin.email}`);
    console.log(`  Role:  ${admin.role}`);
  } catch (error) {
    console.error('[SETUP ERROR]', error.message);
    process.exitCode = 1;
  } finally {
    await closePool();
  }
}

run();

