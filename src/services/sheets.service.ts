import { sheets_v4 } from 'googleapis';
import { getGoogleSheetsClient, getSpreadsheetIds, SHEET_NAME } from '../config/google-sheets';
import { TariffRecord } from '../types/tariffs.types';

export class SheetsService {
  private sheetsClient: sheets_v4.Sheets | null = null;

  async initialize(): Promise<void> {
    const spreadsheetIds = getSpreadsheetIds();
    if (spreadsheetIds.length === 0) {
      console.log('⚠ Google Sheets not configured, skipping initialization');
      return;
    }
    this.sheetsClient = await getGoogleSheetsClient();
    console.log('✓ Google Sheets client initialized');
  }

  private formatTariffsForSheets(tariffs: TariffRecord[]): any[][] {
    const headers = [
      'Date',
      'Warehouse Name',
      'Box Delivery Base',
      'Box Delivery Liter',
      'Box Storage Base',
      'Box Storage Liter',
      'Coefficient',
    ];

    const rows = tariffs.map(tariff => [
      tariff.date,
      tariff.warehouse_name,
      tariff.box_delivery_base,
      tariff.box_delivery_liter,
      tariff.box_storage_base,
      tariff.box_storage_liter,
      tariff.coefficient,
    ]);

    return [headers, ...rows];
  }

  async updateSpreadsheet(spreadsheetId: string, tariffs: TariffRecord[]): Promise<void> {
    if (!this.sheetsClient) {
      throw new Error('Google Sheets client not initialized');
    }

    try {
      const sortedTariffs = [...tariffs].sort((a, b) => a.coefficient - b.coefficient);
      const values = this.formatTariffsForSheets(sortedTariffs);

      await this.sheetsClient.spreadsheets.values.clear({
        spreadsheetId,
        range: `${SHEET_NAME}!A:Z`,
      });

      await this.sheetsClient.spreadsheets.values.update({
        spreadsheetId,
        range: `${SHEET_NAME}!A1`,
        valueInputOption: 'RAW',
        requestBody: {
          values,
        },
      });

      console.log(`✓ Updated spreadsheet ${spreadsheetId} with ${tariffs.length} records`);
    } catch (error: any) {
      console.error(`✗ Error updating spreadsheet ${spreadsheetId}:`, error.message);
      throw error;
    }
  }

  async updateAllSpreadsheets(tariffs: TariffRecord[]): Promise<void> {
    const spreadsheetIds = getSpreadsheetIds();

    if (spreadsheetIds.length === 0) {
      console.warn('⚠ No spreadsheet IDs configured');
      return;
    }

    console.log(`→ Updating ${spreadsheetIds.length} spreadsheet(s)...`);

    for (const spreadsheetId of spreadsheetIds) {
      await this.updateSpreadsheet(spreadsheetId, tariffs);
    }

    console.log(`✓ All spreadsheets updated successfully`);
  }
}
