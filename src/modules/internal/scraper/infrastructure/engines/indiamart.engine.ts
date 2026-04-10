import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { Lead } from '../../../../leads/domain/entities/lead.entity';
import { ScraperEngine } from '../../domain/interfaces/scraper-engine.interface';
import { BrowserUtils } from '../utils/browser.utils';

puppeteer.use(StealthPlugin());

export class IndiaMartEngine implements ScraperEngine {
  async scrape(query: string, city: string, category: string): Promise<Partial<Lead>[]> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setUserAgent(BrowserUtils.getRandomUserAgent());
    await BrowserUtils.delay(2000, 5000);
    const searchUrl = `https://dir.indiamart.com/search.mp?ss=${encodeURIComponent(query)}&city=${encodeURIComponent(city)}`;
    
    await page.goto(searchUrl, { waitUntil: 'networkidle2' });

    const leads: Partial<Lead>[] = [];

    try {
      const items = await page.$$('.mcat-item');
      
      for (const item of items) {
        try {
          const data = await item.evaluate((el: any) => {
            const name = el.querySelector('.companyname')?.innerText;
            if (!name) return null;

            return {
              name,
              phone: el.querySelector('.du-phone')?.innerText || '',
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
          console.error('Error parsing IM item', e);
        }
      }
    } finally {
      await browser.close();
    }

    return leads;
  }
}
