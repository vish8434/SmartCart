// Fetches up to 3 real, freely licensed photos from Wikimedia Commons per product and uses them as its gallery.
// Usage: node scripts/fetchRealImages.js
// A photo is only accepted when its title contains the product's main keyword, so unmatched products keep their
// placeholder images. Licence/author info goes to data/image_credits.json (CC BY / CC BY-SA require attribution).
const fs = require('node:fs');
const path = require('node:path');
const { readJSON, writeJSON } = require('../utils/jsonStore');

const root = path.join(__dirname, '..');
const PRODUCTS = path.join(root, 'data', 'products.json');
const CREDITS = path.join(root, 'data', 'image_credits.json');
const UA = { 'User-Agent': 'SmartCartDemo/1.0 (student project; contact: vishal.jadhav099@gmail.com)' };

const BAD_TITLE = /painting|illustration|logo|diagram|map|poster|drawing|museum|gallery|sculpture|statue|screenshot|icon|cartoon|\.svg|\.gif|\.pdf|\.tif/i;
const OK_LICENSE = /^(cc0|public domain|pd|cc[- ]by)/i;

// Searches that returned unrelated photos last time: these products keep their placeholder images.
const SKIP = new Set([
  'Curd 400g', 'Butter 500g', 'Sugar 1kg', 'Iodized Salt 1kg', 'Mineral Water 1L', 'Dinner Set 24pc', 'Leather Belt',
  'Fresh Cream 200ml', 'Cow Ghee 500ml', 'Dumbbell Set 10kg', 'Tennis Ball Pack of 3', 'Building Blocks 100pc',
  'Playing Cards', 'Football Size 5', 'Hand Wash 250ml', 'Desk Diary 2027', 'Toor Dal 1kg', 'Kids Guitar', 'Pencil Box',
  'Tea Powder 500g', 'Nachos Cheese 150g', 'Flavoured Milk 200ml', 'Story Book Collection', 'Ball Pen Pack of 10',
  'Cotton T-Shirt', 'Cotton Bedsheet',
]);

// Product names that don't search well on their own -> better search phrase.
const OVERRIDES = {
  'Coca Cola 750ml': 'Coca-Cola bottle', 'Pepsi 750ml': 'Pepsi bottle', 'Sprite 750ml': 'Sprite bottle',
  'Namkeen Mix 200g': 'namkeen', 'Murukku 200g': 'murukku', 'Poha 500g': 'poha', 'Toned Milk 1L': 'milk bottle',
  'Processed Cheese 200g': 'processed cheese', 'Redmi Note 4 Foldable': 'Redmi Note 4',
  'Sanitary Pads 20pc': 'sanitary napkin', 'Power Bank 10000mAh': 'power bank', 'Phone Charger 25W': 'phone charger',
  'Board Game Ludo': 'Ludo board', 'Cricket Bat': 'cricket bat', 'Yoga Mat': 'yoga mat', 'Doll House': 'dollhouse',
  'Steel Water Bottle 1L': 'stainless steel water bottle', 'Badminton Racket Pair': 'badminton racket',
  'Hooded Sweatshirt': 'hoodie', 'Cold Coffee 200ml': 'iced coffee', 'Energy Drink 250ml': 'energy drink can',
  'Lemon Soda 600ml': 'lemonade', 'Rolled Oats 1kg': 'rolled oats', 'Ground Coffee 200g': 'ground coffee',
  'Turmeric Powder 200g': 'turmeric powder', 'Red Chilli Powder 200g': 'chili powder',
  'Greek Yogurt 100g': 'Greek yogurt', 'Condensed Milk 400g': 'condensed milk', 'Sunscreen SPF50 50g': 'sunscreen',
  'Razor Pack of 3': 'razor', 'Hair Oil 200ml': 'hair oil',
};

function searchTerm(name) {
  if (OVERRIDES[name]) return OVERRIDES[name];
  return name
    .replace(/\b\d+(\.\d+)?\s?(kg|g|ml|l|pc|pcs|mah|w|pairs?|bags?|inch)\b/gi, '')
    .replace(/\b(pack of \d+|size \d+|set|\d+pc|a4|2027|with pins)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Title must mention the last word of the search phrase (loosely: stem without trailing "s").
function mainKeyword(term) {
  const w = term.toLowerCase().split(/[\s-]+/).filter(Boolean).pop() || '';
  return w.replace(/s$/, '');
}

const strip = (html = '') => html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function findPhotos(term, want) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=40' +
    `&gsrsearch=${encodeURIComponent(`${term} filetype:bitmap`)}` +
    '&prop=imageinfo&iiprop=url|extmetadata|mime|size&iiurlwidth=600&format=json';
  const res = await fetch(url, { headers: UA });
  if (!res.ok) return [];
  const data = await res.json();
  const pages = Object.values(data.query?.pages || {}).sort((a, b) => a.index - b.index);
  const key = mainKeyword(term);
  const found = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info || info.mime !== 'image/jpeg' || BAD_TITLE.test(p.title)) continue;
    if (!p.title.toLowerCase().includes(key)) continue;
    if (info.width < 500 || info.height < 350) continue;
    const license = info.extmetadata?.LicenseShortName?.value || '';
    if (!OK_LICENSE.test(license)) continue;
    found.push({
      thumb: info.thumburl,
      title: p.title,
      license,
      author: strip(info.extmetadata?.Artist?.value) || 'Unknown',
      source: info.descriptionurl,
    });
    if (found.length === want) break;
  }
  return found;
}

const photoPath = (id, n) => `/uploads/products/product-${id}-photo${n === 1 ? '' : n}.jpg`;

(async () => {
  const products = readJSON(PRODUCTS);
  const oldCredits = fs.existsSync(CREDITS) ? readJSON(CREDITS) : [];
  const credits = [];
  let withReal = 0;
  let totalPhotos = 0;

  for (const p of products) {
    if (SKIP.has(p.name)) continue;
    const existing = oldCredits.find((c) => c.product_id === p.id && c.file === photoPath(p.id, 1));
    const term = searchTerm(p.name);
    try {
      // Reuse the first photo already approved and downloaded; only look up the rest.
      const kept = existing && fs.existsSync(path.join(root, existing.file)) ? [existing] : [];
      const more = await findPhotos(term, 3);
      const wanted = more.filter((m) => !kept.some((k) => k.title === m.title)).slice(0, 3 - kept.length);
      const photos = [...kept];

      for (const m of wanted) {
        const n = photos.length + 1;
        const img = await fetch(m.thumb, { headers: UA });
        if (!img.ok) continue;
        fs.writeFileSync(path.join(root, photoPath(p.id, n)), Buffer.from(await img.arrayBuffer()));
        photos.push({ product_id: p.id, product: p.name, file: photoPath(p.id, n), title: m.title, license: m.license, author: m.author, source: m.source });
        await sleep(250);
      }

      if (photos.length) {
        const files = photos.map((x) => x.file);
        // With a single real photo keep the original placeholder as a second image so the gallery isn't empty.
        const original = `/uploads/products/product-${p.id}.svg`;
        p.images = files.length >= 2 || !fs.existsSync(path.join(root, original)) ? files : [...files, original];
        p.image = p.images[0];
        credits.push(...photos);
        withReal += 1;
        totalPhotos += photos.length;
        // Generated emoji extras are no longer used for this product.
        [2, 3].forEach((n) => fs.rmSync(path.join(root, `uploads/products/product-${p.id}-${n}.svg`), { force: true }));
      }
      console.log(`${photos.length ? 'OK ' : '-- '} ${p.name}: ${photos.length} photo(s)`);
    } catch (e) {
      console.log(`ERR ${p.name}: ${e.message}`);
    }
    await sleep(350);
  }

  writeJSON(PRODUCTS, products);
  writeJSON(CREDITS, credits);
  console.log(`\n${withReal} products have real photos (${totalPhotos} photos in total)`);
})();
