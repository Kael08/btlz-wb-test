import { WBApiService } from './wbApi.service';
import { TariffsRepository } from '../db/queries';
import { TariffRecord, WBTariffBox } from '../types/tariffs.types';

export class TariffsService {
  constructor(
    private wbApi: WBApiService,
    private repository: TariffsRepository
  ) {}

  private parseNumericValue(value: any): number {
    if (typeof value === 'string') {
      const normalized = value.replace(',', '.');
      return parseFloat(normalized) || 0;
    }
    return typeof value === 'number' ? value : 0;
  }

  private calculateCoefficient(tariff: WBTariffBox): number {
    const deliveryBase = this.parseNumericValue(tariff.boxDeliveryBase);
    const deliveryLiter = this.parseNumericValue(tariff.boxDeliveryLiter);
    const storageBase = this.parseNumericValue(tariff.boxStorageBase);
    const storageLiter = this.parseNumericValue(tariff.boxStorageLiter);

    const numerator = deliveryBase + storageBase;
    const denominator = deliveryLiter + storageLiter;

    if (denominator === 0) {
      return numerator;
    }

    return parseFloat((numerator / denominator).toFixed(4));
  }

  private mapWBTariffToRecord(wbTariff: WBTariffBox, date: string): Omit<TariffRecord, 'id' | 'created_at' | 'updated_at'> {
    return {
      date,
      warehouse_name: wbTariff.warehouseName,
      box_delivery_base: this.parseNumericValue(wbTariff.boxDeliveryBase),
      box_delivery_liter: this.parseNumericValue(wbTariff.boxDeliveryLiter),
      box_storage_base: this.parseNumericValue(wbTariff.boxStorageBase),
      box_storage_liter: this.parseNumericValue(wbTariff.boxStorageLiter),
      coefficient: this.calculateCoefficient(wbTariff),
    };
  }

  async fetchAndSaveTariffs(): Promise<void> {
    try {
      console.log('→ Fetching tariffs from WB API...');
      const response = await this.wbApi.fetchBoxTariffs();

      const warehouseList = response.response?.data?.warehouseList || [];

      if (warehouseList.length === 0) {
        console.warn('No tariff data received from WB API');
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      const tariffRecords = warehouseList.map(wbTariff =>
        this.mapWBTariffToRecord(wbTariff, today)
      );

      console.log(`→ Saving ${tariffRecords.length} tariff records to database...`);
      await this.repository.upsertTariffs(tariffRecords);

      console.log(`Successfully saved ${tariffRecords.length} tariff records for date: ${today}`);
    } catch (error) {
      console.error('Error in fetchAndSaveTariffs:', error);
      throw error;
    }
  }

  async getLatestTariffs(): Promise<TariffRecord[]> {
    return this.repository.getLatestTariffs();
  }

  async getTariffsByDate(date: string): Promise<TariffRecord[]> {
    return this.repository.getTariffsByDate(date);
  }
}
