import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { Lead } from '../../../../leads/domain/entities/lead.entity';
import { ScraperEngine } from '../../domain/interfaces/scraper-engine.interface';
import { BrowserUtils } from '../utils/browser.utils';

puppeteer.use(StealthPlugin());

export class JustDialEngine implements ScraperEngine {
  async scrape(query: string, city: string, category: string): Promise<Partial<Lead>[]> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setUserAgent(BrowserUtils.getRandomUserAgent());
    await BrowserUtils.delay(2000, 5000);
    // Example JD URL: https://www.justdial.com/Delhi/Gyms
    const searchUrl = `https://www.justdial.com/${city}/${category}`;
    
    await page.goto(searchUrl, { waitUntil: 'networkidle2' });

    const leads: Partial<Lead>[] = [];

    try {
      // JustDial often has complex DOM structures for phone numbers
      const items = await page.$$('.jsx-74f4c803f2e64629'); // Frangile selector
      
      for (const item of items) {
        try {
          const data = await item.evaluate((el: any) => {
            const name = el.querySelector('.jsx-74f4c803f2e64629 .jsx-74f4c803f2e64629')?.innerText;
            if (!name) return null;

            return {
              name,
              phone: 'Contact JD', // Phone number scraping from JD is extremely difficult without specific decoders
              city: '',
              category: '',
            };
          });

          if (data && data.name) {
            leads.push({
              ...data,
              city,
              category,
              email: 'pending@scrape.com',
              price: 50,
            });
          }
        } catch (e) {
          console.error('Error parsing JD item', e);
        }
      }
    } finally {
      await browser.close();
    }

    return leads;
  }
}
