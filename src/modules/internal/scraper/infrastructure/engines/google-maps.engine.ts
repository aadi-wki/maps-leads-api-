import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { Lead } from '../../../../leads/domain/entities/lead.entity';
import { ScraperEngine } from '../../domain/interfaces/scraper-engine.interface';
import { BrowserUtils } from '../utils/browser.utils';

puppeteer.use(StealthPlugin());

export class GoogleMapsEngine implements ScraperEngine {
  async scrape(query: string, city: string, category: string): Promise<Partial<Lead>[]> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setUserAgent(BrowserUtils.getRandomUserAgent());
    await BrowserUtils.delay(2000, 5000);

    const searchUrl = `https://www.google.com/maps/search/${encodeURIComponent(query)}+in+${encodeURIComponent(city)}`;
    
    await page.goto(searchUrl, { waitUntil: 'networkidle2' });

    const leads: Partial<Lead>[] = [];

    try {
      // Scroll to load results
      await this.autoScroll(page);

      const items = await page.$$('div[role="feed"] > div, div[aria-label^="Results for"] > div');
      
      for (const item of items) {
        try {
          const data = await item.evaluate((el: any) => {
            const name = el.querySelector('div.fontHeadlineSmall')?.innerText;
            if (!name) return null;

            // This is a simplified extraction logic; selectors may change
            const phone = el.querySelector('span.Us79be')?.innerText || ''; // This selector is very fragile
            
            return {
              name,
              phone,
              city: '', // Will be filled from params
              category: '', // Will be filled from params
            };
          });

          if (data && data.name) {
            // Re-visiting the item to get more details if needed, 
            // but for a simple scraper we can try to extract from the list
            leads.push({
              ...data,
              city,
              category,
              email: 'pending@scrape.com', // Google Maps doesn't show email directly
              price: 50,
            });
          }
        } catch (e) {
          console.error('Error parsing item', e);
        }
      }
    } finally {
      await browser.close();
    }

    return leads;
  }

  private async autoScroll(page: any) {
    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let totalHeight = 0;
        const distance = 100;
        const timer = setInterval(() => {
          const scrollableElement = document.querySelector('div[role="feed"]');
          if (scrollableElement) {
            const scrollHeight = scrollableElement.scrollHeight;
            scrollableElement.scrollBy(0, distance);
            totalHeight += distance;

            if (totalHeight >= scrollHeight) {
              clearInterval(timer);
              resolve(true);
            }
          } else {
            clearInterval(timer);
            resolve(true);
          }
        }, 100);
      });
    });
  }
}
