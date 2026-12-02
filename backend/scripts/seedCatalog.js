// One-off seeder: adds categories + products (SVG image + QR code each) to the JSON stores.
// Usage: node scripts/seedCatalog.js   (skips products whose name already exists)
const fs = require('node:fs');
const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');
const { generateProductQRCode } = require('../utils/qrGenerator');

const dataDir = path.join(__dirname, '..', 'data');
const imgDir = path.join(__dirname, '..', 'uploads', 'products');
const PRODUCTS = path.join(dataDir, 'products.json');
const CATEGORIES = path.join(dataDir, 'categories.json');

const NEW_CATEGORIES = [
  ['Fashion', 'Clothing, footwear and accessories'],
  ['Home & Kitchen', 'Kitchenware and home essentials'],
  ['Books & Stationery', 'Books, notebooks and stationery'],
  ['Toys & Games', 'Toys, games and kids items'],
  ['Sports & Fitness', 'Sports gear and fitness accessories'],
];

// category name -> { sku prefix, bg colour, gst, items: [name, emoji, price] }
const CATALOG = {
  Groceries: { p: 'GRO', bg: '#FFF3D6', gst: 5, items: [
    ['Toor Dal 1kg', '🫘', 160], ['Moong Dal 1kg', '🫘', 140], ['Sugar 1kg', '🍚', 48], ['Iodized Salt 1kg', '🧂', 25],
    ['Tea Powder 500g', '🍵', 260], ['Ground Coffee 200g', '☕', 340], ['Turmeric Powder 200g', '🌶️', 70],
    ['Red Chilli Powder 200g', '🌶️', 85], ['Poha 500g', '🍚', 45], ['Rolled Oats 1kg', '🌾', 190]] },
  Beverages: { p: 'BEV', bg: '#DFF1FF', gst: 12, items: [
    ['Pepsi 750ml', '🥤', 45], ['Sprite 750ml', '🥤', 45], ['Mango Juice 1L', '🥭', 120], ['Apple Juice 1L', '🍎', 125],
    ['Green Tea 25 bags', '🍵', 150], ['Cold Coffee 200ml', '🧋', 60], ['Energy Drink 250ml', '⚡', 110],
    ['Lemon Soda 600ml', '🍋', 35], ['Coconut Water 200ml', '🥥', 40], ['Iced Tea 500ml', '🧊', 55]] },
  Snacks: { p: 'SNK', bg: '#FFE3D6', gst: 18, items: [
    ['Salted Peanuts 200g', '🥜', 55], ['Cream Biscuits 150g', '🍪', 30], ['Choco Cookies 200g', '🍪', 80],
    ['Popcorn Butter 100g', '🍿', 50], ['Nachos Cheese 150g', '🧀', 90], ['Roasted Almonds 200g', '🌰', 220],
    ['Cashew Nuts 200g', '🥜', 260], ['Chocolate Bar 50g', '🍫', 45], ['Banana Chips 200g', '🍌', 75], ['Murukku 200g', '🥨', 70]] },
  Dairy: { p: 'DRY', bg: '#EAF4FF', gst: 5, items: [
    ['Butter 500g', '🧈', 270], ['Paneer 200g', '🧀', 90], ['Curd 400g', '🥛', 40], ['Cow Ghee 500ml', '🧈', 340],
    ['Fresh Cream 200ml', '🥛', 65], ['Mozzarella Cheese 200g', '🧀', 150], ['Flavoured Milk 200ml', '🥛', 30],
    ['Greek Yogurt 100g', '🥣', 55], ['Buttermilk 500ml', '🥛', 25], ['Condensed Milk 400g', '🥫', 130]] },
  'Personal Care': { p: 'PC', bg: '#F9E3F3', gst: 18, items: [
    ['Toothpaste 150g', '🪥', 95], ['Toothbrush Soft', '🪥', 40], ['Body Lotion 400ml', '🧴', 280], ['Face Wash 100ml', '🧴', 175],
    ['Deodorant 150ml', '🧴', 210], ['Hand Wash 250ml', '🧼', 99], ['Hair Oil 200ml', '🧴', 120], ['Sunscreen SPF50 50g', '🧴', 399],
    ['Razor Pack of 3', '🪒', 150], ['Sanitary Pads 20pc', '🩹', 180]] },
  Electronic: { p: 'ELE', bg: '#E4E8FF', gst: 18, items: [
    ['Wireless Earbuds', '🎧', 1999], ['Bluetooth Speaker', '🔊', 1499], ['Power Bank 10000mAh', '🔋', 1299],
    ['USB-C Cable 1m', '🔌', 299], ['Smart Watch', '⌚', 2999], ['LED Desk Lamp', '💡', 799], ['Wireless Mouse', '🖱️', 599],
    ['Mechanical Keyboard', '⌨️', 2499], ['Phone Charger 25W', '🔌', 899], ['Laptop Stand', '💻', 1199]] },
  Fashion: { p: 'FSH', bg: '#FDE8EC', gst: 12, items: [
    ['Cotton T-Shirt', '👕', 499], ['Denim Jeans', '👖', 1299], ['Formal Shirt', '👔', 899], ['Summer Dress', '👗', 1099],
    ['Running Shoes', '👟', 1999], ['Leather Belt', '🧵', 449], ['Wool Cap', '🧢', 249], ['Sunglasses', '🕶️', 699],
    ['Backpack 25L', '🎒', 1199], ['Sports Socks 3 pairs', '🧦', 199], ['Hooded Sweatshirt', '🧥', 1499], ['Leather Wallet', '👛', 599]] },
  'Home & Kitchen': { p: 'HOM', bg: '#E8F5E9', gst: 18, items: [
    ['Non-stick Pan', '🍳', 899], ['Pressure Cooker 5L', '🍲', 1799], ['Steel Water Bottle 1L', '🍶', 399], ['Dinner Set 24pc', '🍽️', 2199],
    ['Cotton Bedsheet', '🛏️', 799], ['Wall Clock', '🕰️', 499], ['Storage Container Set', '🥡', 599], ['Kitchen Knife Set', '🔪', 749],
    ['Table Lamp', '💡', 699], ['Bath Towel', '🛁', 349], ['Dustbin 10L', '🗑️', 299], ['Glass Tumbler Set 6pc', '🥛', 399]] },
  'Books & Stationery': { p: 'BKS', bg: '#FFF8E1', gst: 12, items: [
    ['Ruled Notebook A4', '📓', 80], ['Ball Pen Pack of 10', '🖊️', 100], ['Gel Pen Set', '🖋️', 150], ['Sticky Notes', '🗒️', 60],
    ['Highlighter Set', '🖍️', 120], ['Geometry Box', '📐', 140], ['Pencil Box', '✏️', 90], ['Desk Diary 2027', '📔', 250],
    ['Story Book Collection', '📚', 399], ['Colour Pencils 24pc', '🖍️', 180], ['A4 Paper Ream', '📄', 320], ['Stapler with Pins', '📎', 110]] },
  'Toys & Games': { p: 'TOY', bg: '#FFEFD5', gst: 12, items: [
    ['Building Blocks 100pc', '🧱', 599], ['Remote Control Car', '🚗', 1299], ['Teddy Bear', '🧸', 499], ['Jigsaw Puzzle 500pc', '🧩', 349],
    ['Board Game Ludo', '🎲', 299], ['Chess Set', '♟️', 449], ['Water Gun', '🔫', 199], ['Kids Guitar', '🎸', 899],
    ['Doll House', '🏠', 1499], ['Football Size 5', '⚽', 399], ['Playing Cards', '🃏', 99], ['Art & Craft Kit', '🎨', 549]] },
  'Sports & Fitness': { p: 'SPT', bg: '#E0F7FA', gst: 18, items: [
    ['Yoga Mat', '🧘', 699], ['Dumbbell Set 10kg', '🏋️', 1499], ['Skipping Rope', '🪢', 199], ['Badminton Racket Pair', '🏸', 899],
    ['Cricket Bat', '🏏', 1799], ['Tennis Ball Pack of 3', '🎾', 249], ['Basketball', '🏀', 799], ['Resistance Bands', '💪', 399],
    ['Gym Gloves', '🥊', 349], ['Sports Water Bottle', '🧴', 249], ['Fitness Tracker Band', '⌚', 1799], ['Swimming Goggles', '🥽', 299]] },
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const svg = (name, emoji, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="${bg}"/>
  <text x="200" y="165" font-size="120" text-anchor="middle" font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">${emoji}</text>
  <text x="200" y="260" font-size="24" text-anchor="middle" font-family="Arial, sans-serif" fill="#333">${esc(name)}</text>
</svg>
`;

(async () => {
  const categories = readJSON(CATEGORIES);
  for (const [name, description] of NEW_CATEGORIES) {
    if (!categories.some((c) => c.name === name)) categories.push({ id: nextId(categories), name, description });
  }
  writeJSON(CATEGORIES, categories);

  const products = readJSON(PRODUCTS);
  const now = new Date().toISOString();
  let added = 0;
  for (const [catName, { p, bg, gst, items }] of Object.entries(CATALOG)) {
    const category = categories.find((c) => c.name === catName);
    let n = products.filter((x) => x.sku.startsWith(`SKU-${p}-`)).length;
    for (const [name, emoji, price] of items) {
      if (products.some((x) => x.name === name)) continue;
      n += 1;
      const id = nextId(products);
      const sku = `SKU-${p}-${String(n).padStart(3, '0')}`;
      const file = `product-${id}.svg`;
      fs.writeFileSync(path.join(imgDir, file), svg(name, emoji, bg), 'utf-8');
      products.push({
        id, name, description: `${name} - quality ${catName.toLowerCase()} product`, price,
        mrp: Math.ceil((price * (1.1 + Math.random() * 0.6)) / 5) * 5, gst_percent: gst,
        stock: 20 + Math.floor(Math.random() * 180), category_id: category.id,
        image: `/uploads/products/${file}`, qr_code: await generateProductQRCode(id, sku),
        sku, is_active: 1, created_at: now, updated_at: now,
      });
      added += 1;
    }
  }
  writeJSON(PRODUCTS, products);
  const counts = categories.map((c) => `${c.name}: ${products.filter((x) => x.category_id === c.id).length}`);
  console.log(`Added ${added} products\n${counts.join('\n')}`);
})();
