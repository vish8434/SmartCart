// One-off seeder: adds 3-5 sample customer reviews to every product (never more than 5 per product in total).
// Usage: node scripts/seedReviews.js   (skips products that already have 5+ reviews; tops up the rest)
// Reviewers are fictional names with ids >= 1000, so they don't collide with real users.
const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

const PRODUCTS = path.join(__dirname, '..', 'data', 'products.json');
const CATEGORIES = path.join(__dirname, '..', 'data', 'categories.json');
const REVIEWS = path.join(__dirname, '..', 'data', 'reviews.json');
const MAX_PER_PRODUCT = 5;

const NAMES = [
  'Aarav Sharma', 'Priya Patel', 'Rohan Mehta', 'Ananya Iyer', 'Vikram Singh', 'Sneha Kulkarni', 'Arjun Nair',
  'Neha Gupta', 'Karan Malhotra', 'Pooja Deshmukh', 'Rahul Verma', 'Isha Reddy', 'Siddharth Joshi', 'Meera Pillai',
  'Aditya Rao', 'Kavya Menon', 'Nikhil Bansal', 'Divya Chauhan', 'Amit Shah', 'Riya Kapoor', 'Manish Yadav', 'Tanvi Jain',
];

// 1-2 star and 3 star are rare; most reviews are positive, like real stores.
const RATINGS = [5, 5, 5, 5, 4, 4, 4, 4, 3, 5, 4, 2];

const COMMENTS = {
  5: [
    'Excellent quality, exactly as described. Totally worth the price!',
    'Very happy with this purchase. Fast delivery and well packed.',
    'Great product, will definitely buy again.',
    'Superb! Better than what I expected for this price.',
    'Perfect. My whole family loves it.',
  ],
  4: [
    'Good quality and value for money. Packaging could be slightly better.',
    'Works well and looks good. Happy with it overall.',
    'Nice product, delivered on time. Recommended.',
    'Pretty good, does the job. Would buy again.',
  ],
  3: [
    'Decent product, but nothing special. Okay for the price.',
    'Average quality. It works, but I expected a little more.',
  ],
  2: ['Not as good as expected. Quality could be improved.'],
};

const CATEGORY_NOTES = {
  Groceries: ['Fresh and clean, no adulteration.', 'Cooks well and tastes great.', 'Good quantity for the price.'],
  Beverages: ['Chilled and refreshing.', 'Tastes just right, not too sweet.', 'Sealed properly and fresh.'],
  Snacks: ['Crispy and tasty, finished in a day!', 'Perfect for tea time.', 'Fresh, and the pack was sealed well.'],
  Dairy: ['Fresh and creamy.', 'Good taste, was delivered cold.', 'Within expiry and well packed.'],
  'Personal Care': ['Gentle on skin and smells nice.', 'Good results after a week of use.', 'Lasts longer than my previous brand.'],
  Electronic: ['Sound and build quality are good.', 'Battery life is impressive.', 'Easy to set up and works smoothly.'],
  Fashion: ['Fits perfectly and the fabric is comfortable.', 'Looks stylish and the stitching is neat.', 'True to size, colour is as shown.'],
  'Home & Kitchen': ['Sturdy and easy to clean.', 'Looks great in my kitchen.', 'Solid build, useful every day.'],
  'Books & Stationery': ['Smooth writing and good paper quality.', 'Great for school and office use.', 'Nice finish and good value.'],
  'Toys & Games': ['My kids love playing with it.', 'Safe materials and well made.', 'Great gift idea.'],
  'Sports & Fitness': ['Good grip and durable.', 'Helps my daily workout a lot.', 'Solid quality for the price.'],
};

const pick = (arr, i) => arr[i % arr.length];
const rnd = (n) => Math.floor(Math.random() * n);

const products = readJSON(PRODUCTS);
const categories = readJSON(CATEGORIES);
const reviews = readJSON(REVIEWS);
let nextUser = Math.max(999, ...reviews.map((r) => r.user_id)) + 1;
let added = 0;

for (const p of products) {
  const existing = reviews.filter((r) => r.product_id === p.id);
  const room = MAX_PER_PRODUCT - existing.length;
  if (room <= 0) continue;

  const count = Math.min(room, 3 + rnd(3)); // 3 to 5
  const catName = categories.find((c) => c.id === p.category_id)?.name;
  const notes = CATEGORY_NOTES[catName] || [];
  const usedNames = new Set(existing.map((r) => r.user_name));
  let nameIdx = rnd(NAMES.length);

  for (let i = 0; i < count; i++) {
    let name;
    do {
      name = NAMES[nameIdx++ % NAMES.length];
    } while (usedNames.has(name));
    usedNames.add(name);

    const rating = pick(RATINGS, rnd(RATINGS.length));
    const base = pick(COMMENTS[rating], rnd(10));
    const note = rating >= 4 && notes.length && Math.random() < 0.7 ? ` ${pick(notes, rnd(10))}` : '';
    const daysAgo = 1 + rnd(75);
    const at = new Date(Date.now() - daysAgo * 86400000 - rnd(86400000)).toISOString();

    reviews.push({
      id: nextId(reviews),
      product_id: p.id,
      user_id: nextUser++,
      user_name: name,
      rating,
      comment: `${base}${note}`,
      created_at: at,
      updated_at: at,
    });
    added += 1;
  }
}

writeJSON(REVIEWS, reviews);
const perProduct = products.map((p) => reviews.filter((r) => r.product_id === p.id).length);
console.log(`Added ${added} reviews. Per product: min ${Math.min(...perProduct)}, max ${Math.max(...perProduct)}`);
