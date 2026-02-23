import dotenv from 'dotenv';
import { db } from './config/database';
import { WBApiService } from './services/wbApi.service';
import { TariffsService } from './services/tariffs.service';
import { SheetsService } from './services/sheets.service';
import { TariffsRepository } from './db/queries';
import { CronScheduler } from './scheduler/cron';

dotenv.config();

async function main() {
  console.log('='.repeat(60));
  console.log('WB Tariffs Service');
  console.log('='.repeat(60));

  try {
    console.log('\n→ Checking database connection...');
    await db.raw('SELECT 1');
    console.log('✓ Database connection established');

    console.log('\n→ Running database migrations...');
    await db.migrate.latest();
    console.log('✓ Migrations completed');

    const wbApiToken = process.env.WB_API_TOKEN;
    if (!wbApiToken) {
      throw new Error('WB_API_TOKEN environment variable is required');
    }

    console.log('\n→ Initializing services...');
    const wbApi = new WBApiService(wbApiToken);
    const repository = new TariffsRepository();
    const tariffsService = new TariffsService(wbApi, repository);
    const sheetsService = new SheetsService();

    try {
      await sheetsService.initialize();
    } catch (error) {
      console.warn('⚠ Google Sheets initialization failed, continuing without sheets:', error);
    }
    console.log('✓ All services initialized');

    const scheduler = new CronScheduler(tariffsService, sheetsService);

    const runOnStartup = process.env.RUN_ON_STARTUP !== 'false';
    if (runOnStartup) {
      await scheduler.runImmediately();
    }

    scheduler.start();

    console.log('\n✓ Application started successfully');
    console.log('→ Press Ctrl+C to stop\n');

    process.on('SIGINT', async () => {
      console.log('\n\n→ Shutting down gracefully...');
      await db.destroy();
      console.log('✓ Database connection closed');
      console.log('✓ Goodbye!\n');
      process.exit(0);
    });

  } catch (error) {
    console.error('\n✗ Fatal error:', error);
    await db.destroy();
    process.exit(1);
  }
}

main();
