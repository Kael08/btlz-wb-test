export interface WBTariffBox {
  warehouseName: string;
  boxDeliveryAndStorageExpr: string;
  boxDeliveryBase: number;
  boxDeliveryLiter: number;
  boxStorageBase: number;
  boxStorageLiter: number;
}

export interface WBTariffResponse {
  response: {
    data: {
      warehouseList: WBTariffBox[];
    };
  };
}

export interface TariffRecord {
  id?: number;
  date: string;
  warehouse_name: string;
  box_delivery_base: number;
  box_delivery_liter: number;
  box_storage_base: number;
  box_storage_liter: number;
  coefficient: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface GoogleSheetsConfig {
  spreadsheetIds: string[];
  sheetName: string;
}
