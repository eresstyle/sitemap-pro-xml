/// <reference types="vite/client" />
/**
 * Service to interact with Google Apps Script bridge
 */

const GAS_URL = import.meta.env.VITE_GAS_URL;

export interface GASResponse {
  status: 'success' | 'error';
  data?: string;
  message?: string;
  provider?: string;
}

export interface GASRequest {
  action: 'generate' | 'checkUser' | 'addUser';
  email?: string;
  prompt?: string;
  system?: string;
  model?: string;
  temperature?: number;
}

export const gasService = {
  /**
   * Calls the GAS doPost function to generate AI content
   */
  async generateAI(prompt: string, system: string = '', model: string = 'llama-3.3-70b-versatile'): Promise<GASResponse> {
    if (!GAS_URL || GAS_URL.includes('YOUR_SCRIPT_ID')) {
      return {
        status: 'error',
        message: 'GAS URL belum dikonfigurasi. Silakan atur VITE_GAS_URL di environment variables.'
      };
    }

    try {
      const payload: GASRequest = {
        action: 'generate',
        email: 'freetrial@winningtools.id', // Using the default free trial email from the script
        prompt,
        system,
        model,
        temperature: 0.7
      };

      const response = await fetch(GAS_URL, {
        method: 'POST',
        mode: 'no-cors', // GAS requires no-cors for simple POST or it might fail preflight depending on setup
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      // Note: with 'no-cors', we can't read the response body directly in some environments.
      // However, the user's script is designed to be a bridge. 
      // If 'no-cors' is used, the response is opaque.
      // Usually, GAS web apps for APIs should handle CORS or use a proxy.
      // Let's try a standard fetch first, if it fails due to CORS, we'll advise the user.
      
      const normalResponse = await fetch(GAS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain', // Using text/plain to avoid preflight if possible, GAS handles it
        },
        body: JSON.stringify(payload),
      });

      return await normalResponse.json();
    } catch (error) {
      console.error('GAS Service Error:', error);
      return {
        status: 'error',
        message: 'Gagal menghubungi server AI. Pastikan URL Apps Script sudah benar dan memiliki izin akses.'
      };
    }
  },

  /**
   * Increments the IP tracker via doGet
   */
  async trackIP(ip: string, feature: 'autoGen' | 'megaPrompt'): Promise<any> {
    if (!GAS_URL) return;
    try {
      const url = `${GAS_URL}?ip=${encodeURIComponent(ip)}&action=increment&feature=${feature}`;
      await fetch(url, { method: 'GET', mode: 'no-cors' });
    } catch (error) {
      console.error('IP Tracking Error:', error);
    }
  }
};
