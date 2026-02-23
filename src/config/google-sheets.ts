import { google } from 'googleapis';
import dotenv from 'dotenv';

dotenv.config();

export const getGoogleSheetsClient = async () => {
  const auth = new google.auth.GoogleAuth({
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const authClient = await auth.getClient();
  const sheets = google.sheets({ version: 'v4', auth: authClient as any });

  return sheets;
};

export const getSpreadsheetIds = (): string[] => {
  const ids = process.env.GOOGLE_SHEETS_IDS || '';
  return ids.split(',').map(id => id.trim()).filter(id => id.length > 0);
};

export const SHEET_NAME = 'stocks_coefs';
