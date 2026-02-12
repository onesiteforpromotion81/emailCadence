import { Worker, NativeConnection } from '@temporalio/worker';
import * as activities from './activities/email.activities.js';
import * as dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config();

async function run() {
  const { address, namespace, taskQueue } = config.temporal;

  console.log('Starting Temporal Worker...');
  console.log('Configuration:', { temporalAddress: address, temporalNamespace: namespace, taskQueue });

  const connection = await NativeConnection.connect({ address });

  const worker = await Worker.create({
    workflowsPath: path.resolve(__dirname, 'workflows/email-cadence.workflow.ts'),
    activities,
    taskQueue,
    namespace,
    connection,
  });

  console.log('Worker created successfully');
  
  await worker.run();
  console.log('Worker running...');
}

run().catch((err) => {
  console.error('Failed to start worker:', err);
  process.exit(1);
});