#!/usr/bin/env node
import { startMcpStdio } from './server.js';

startMcpStdio().catch((error) => {
  console.error(error);
  process.exit(1);
});
