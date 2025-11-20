import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';
import fs from 'node:fs/promises'; // For saving data to a file (optional)

// Function to wait for a specified number of milliseconds
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function crawlPicknPay(url) {
    try {
        const browser = await puppeteer.launch({ headless: "new" }); // Launch a new browser instance
        const page = await browser.newPage(); // Open a new page
        await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 }); // Go to the URL and wait for the page to load

        // Wait for 10 seconds
        await delay(10000);

        const html = await page.content(); // Get the rendered HTML content
        const $ = cheerio.load(html); // Load the HTML into Cheerio

        // Extract all text content from the body
        const allText = $('body').text();

        // Save the text content to blah.txt
        const filePath = '/Users/ulindumusa/Downloads/newcrawler/blah1.txt';
        await fs.writeFile(filePath, allText, 'utf8');
        console.log(`All text content saved to ${filePath}`);

        // Search the entire body for product items
        const productItems = $('body').find('ui-product-grid-item._nghost-spartacus-app-c342.ng-star-inserted');
        const productsData = [];

        for (let i = 0; i < productItems.length; i++) {
            const item = $(productItems[i]);

            // Find the name and href within the <a> tag
            const linkElement = item.find('a.product-grid-item__info-container__name.product-action');
            const nameElement = linkElement.find('span');
            const href = linkElement.attr('href');
            const productLink = href ? 'https://www.pnp.co.za' + href : null;

            // Find the price
            const priceElement = item.find('div.price');
            const priceText = priceElement.text().trim();
            const priceMatch = priceText.match(/R(\d+\.\d{2})/);
            const price = priceMatch ? parseFloat(priceMatch[1]) : null;

            if (nameElement.length && productLink && price !== null) {
                const name = nameElement.text().trim();
                const product = { name, price, link: productLink };
                productsData.push(product);
                console.log('Found product:', JSON.stringify(product, null, 2)); // Log the product
            }
        }

        await browser.close(); // Close the browser

        return productsData;

    } catch (error) {
        console.error(`An error occurred: ${error}`);
        return [];
    }
}

async function main() {
    const targetUrl = "https://www.pnp.co.za/c/proudly-pick-n-pay?query=:relevance:allCategories:proudly-pick-n-pay:category:milk-dairy-and-eggs-423144840&currentPage=1"; // Replace with the desired category URL
    const products = await crawlPicknPay(targetUrl);

    if (products.length > 0) {
        console.log(JSON.stringify(products, null, 4));
        // Optional: Save to a JSON file
        // await fs.writeFile('picknpay_products_data.json', JSON.stringify(products, null, 4), 'utf8');
        // console.log('Data saved to picknpay_products_data.json');
        console.log(`Crawled ${products.length} products.`); // Log the number of products
    } else {
        console.log("No product data found.");
    }
}

main();