const fs = require('node:fs/promises');
const puppeteer = require('puppeteer');

async function crawlAndUpdateJsonWithBarcodes(jsonFilePath = 'lays.json') {
    try {
        const browser = await puppeteer.launch({
            headless: 'new',
            args: ['--no-sandbox', '--disable-setuid-sandbox'],
            defaultViewport: { width: 1280, height: 720 },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        });
        const page = await browser.newPage();
        const fileContent = await fs.readFile(jsonFilePath, 'utf-8');
        const data = JSON.parse(fileContent);

        for (let i = 0; i < data.length; i++) {
            const item = data[i];
            if (item.url) {
                const url = item.url;
                console.log(`Crawling product`);
                try {
                    const response = await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
                    console.log(`HTTP Status: ${response ? response.status() : 'No Response'}`);

                    console.log(`Waiting...`);
                    await new Promise(resolve => setTimeout(resolve, 10000)); // 10-second delay

                    const barcode = await page.evaluate(() => {
                        const bodyText = document.body ? document.body.innerText.trim() : '';
                        const barcodeRegex = /Barcode\s*(\d{10,})/i; // Matches "Barcode" (case-insensitive), optional whitespace, and then 10 or more digits
                        const match = bodyText.match(barcodeRegex);
                        if (match && match[1]) {
                            return match[1];
                        }
                        return null;
                    });

                    if (barcode) {
                        console.log(`  Found barcode: ${barcode}`);
                        item.barcode = barcode;
                    } else {
                        console.log(`  Barcode not found on URL: ${url}`);
                        item.barcode = null;
                    }

                    // Write the updated data back to the JSON file after each item
                    await fs.writeFile(jsonFilePath, JSON.stringify(data, null, 2), 'utf-8');
                    console.log(`  Updated ${jsonFilePath}`);

                    const delay = Math.random() * 2000 + 1000; // Random delay before next page
                    await new Promise(resolve => setTimeout(resolve, delay));

                } catch (error) {
                    console.error(`  Error navigating to or processing URL (${url}): ${error.message}`);
                    item.barcode = null;
                    // Even on error, write back the (potentially) updated data
                    await fs.writeFile(jsonFilePath, JSON.stringify(data, null, 2), 'utf-8');
                    console.log(`  Updated ${jsonFilePath} after error`);
                }
            }
        }

        await browser.close();
        console.log('\nBrowser closed.');

    } catch (error) {
        console.error('Error during Puppeteer execution:', error);
    }
}

// Run the Puppeteer crawler
crawlAndUpdateJsonWithBarcodes();