import axios, { AxiosInstance } from 'axios';
import { WBTariffResponse } from '../types/tariffs.types';

export class WBApiService {
  private client: AxiosInstance;
  private readonly API_URL = 'https://common-api.wildberries.ru/api/v1';

  constructor(apiToken: string) {
    this.client = axios.create({
      baseURL: this.API_URL,
      headers: {
        'Authorization': apiToken,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  async fetchBoxTariffs(date?: string): Promise<WBTariffResponse> {
    try {
      const requestDate = date || new Date().toISOString().split('T')[0];

      const response = await this.client.get<WBTariffResponse>('/tariffs/box', {
        params: {
          date: requestDate
        }
      });
      console.log(`✓ Successfully fetched tariffs from WB API for date: ${requestDate}`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('✗ Error fetching tariffs:', error.response?.status, error.response?.data);
        throw new Error(`WB API Error: ${error.response?.status} - ${error.response?.statusText}`);
      }
      throw error;
    }
  }
}
