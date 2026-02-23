import cron from 'node-cron';
import { TariffsService } from '../services/tariffs.service';
import { SheetsService } from '../services/sheets.service';

export class CronScheduler {
  private fetchTariffsCron: string;
  private updateSheetsCron: string;

  constructor(
    private tariffsService: TariffsService,
    private sheetsService: SheetsService
  ) {
    this.fetchTariffsCron = process.env.FETCH_TARIFFS_CRON || '0 * * * *';
    this.updateSheetsCron = process.env.UPDATE_SHEETS_CRON || '*/30 * * * *';
  }

  async fetchTariffsTask(): Promise<void> {
    console.log('\n=== Scheduled Task: Fetch Tariffs ===');
    try {
      await this.tariffsService.fetchAndSaveTariffs();
    } catch (error) {
      console.error('✗ Error in fetchTariffsTask:', error);
    }
  }

  async updateSheetsTask(): Promise<void> {
    console.log('\n=== Scheduled Task: Update Google Sheets ===');
    try {
      const latestTariffs = await this.tariffsService.getLatestTariffs();

      if (latestTariffs.length === 0) {
        console.warn('⚠ No tariffs found in database, skipping sheets update');
        return;
      }

      await this.sheetsService.updateAllSpreadsheets(latestTariffs);
    } catch (error) {
      console.error('✗ Error in updateSheetsTask:', error);
    }
  }

  start(): void {
    console.log('\n🕐 Starting cron scheduler...');
    console.log(`  - Fetch tariffs: ${this.fetchTariffsCron}`);
    console.log(`  - Update sheets: ${this.updateSheetsCron}`);

    cron.schedule(this.fetchTariffsCron, async () => {
      await this.fetchTariffsTask();
    });

    cron.schedule(this.updateSheetsCron, async () => {
      await this.updateSheetsTask();
    });

    console.log('✓ Cron scheduler started successfully\n');
  }

  async runImmediately(): Promise<void> {
    console.log('\n🚀 Running all tasks immediately...\n');
    await this.fetchTariffsTask();
    await this.updateSheetsTask();
  }
}
