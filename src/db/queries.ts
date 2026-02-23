import { db } from '../config/database';
import { TariffRecord } from '../types/tariffs.types';

export class TariffsRepository {
  private tableName = 'tariffs';

  async upsertTariffs(tariffs: Omit<TariffRecord, 'id' | 'created_at' | 'updated_at'>[]): Promise<void> {
    for (const tariff of tariffs) {
      await db(this.tableName)
        .insert(tariff)
        .onConflict(['date', 'warehouse_name'])
        .merge({
          box_delivery_base: tariff.box_delivery_base,
          box_delivery_liter: tariff.box_delivery_liter,
          box_storage_base: tariff.box_storage_base,
          box_storage_liter: tariff.box_storage_liter,
          coefficient: tariff.coefficient,
          updated_at: db.fn.now(),
        });
    }
  }

  async getTariffsByDate(date: string): Promise<TariffRecord[]> {
    return db(this.tableName)
      .where('date', date)
      .orderBy('coefficient', 'asc');
  }

  async getLatestTariffs(): Promise<TariffRecord[]> {
    const latestDate = await db(this.tableName)
      .max('date as max_date')
      .first();

    if (!latestDate || !latestDate.max_date) {
      return [];
    }

    return this.getTariffsByDate(latestDate.max_date);
  }
}
