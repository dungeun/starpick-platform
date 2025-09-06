#!/usr/bin/env node

/**
 * Stop all processes running on common development ports
 */

const { exec } = require('child_process');
const os = require('os');

const ports = [3000, 3001, 3002, 3003, 3004, 3005, 3006, 3007, 3008, 3009];

function killPort(port) {
  return new Promise((resolve) => {
    if (os.platform() === 'win32') {
      // Windows
      exec(`netstat -ano | findstr :${port}`, (error, stdout) => {
        if (!error && stdout) {
          const lines = stdout.split('\n');
          lines.forEach(line => {
            const parts = line.trim().split(/\s+/);
            const pid = parts[parts.length - 1];
            if (pid && pid !== '0') {
              exec(`taskkill /F /PID ${pid}`, (error) => {
                if (!error) {
                  console.log(`✓ Stopped process on port ${port}`);
                }
                resolve();
              });
            } else {
              resolve();
            }
          });
        } else {
          resolve();
        }
      });
    } else {
      // Mac/Linux
      exec(`lsof -ti:${port} | xargs kill -9 2>/dev/null`, (error) => {
        if (!error) {
          console.log(`✓ Stopped process on port ${port}`);
        }
        resolve();
      });
    }
  });
}

async function stopAllPorts() {
  console.log('Stopping all processes on development ports...');
  
  for (const port of ports) {
    await killPort(port);
  }
  
  console.log('✅ All ports cleared');
}

stopAllPorts().catch(console.error);