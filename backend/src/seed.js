import mongoose from 'mongoose';
import './config/env.js';
import { connectDB } from './config/db.js';
import { Place } from './models/Place.js';
import { Review } from './models/Review.js';
import { User } from './models/User.js';
import { recalculatePlaceRating } from './utils/recalculatePlaceRating.js';

const DEMO_PASSWORD = 'talash1234';

const seedUsers = [
  { name: 'Demo User', email: 'demo@talash.app' },
  { name: 'Ayesha Khan', email: 'ayesha@talash.app' },
  { name: 'Bilal Ahmed', email: 'bilal@talash.app' },
  { name: 'Sana Malik', email: 'sana@talash.app' },
];

// Demo places around Lahore, Pakistan (≈ 10 km spread from the city centre)
const seedPlaces = [
  {
    name: 'Bhatti Shappata Role',
    description:
      'Famous late-night street stall for flaky shappata role with egg, spicy chutney and doodh patti. Cash only — expect a short queue after 9pm.',
    category: 'food',
    lat: 31.5152,
    lng: 74.3421,
    address: 'Main Boulevard, Gulberg III, Lahore',
    priceLevel: 1,
    tags: ['shappata', 'role', 'street food', 'desi', 'egg', 'paratha', 'chai'],
  },
  {
    name: 'Lahori Chargha Corner',
    description:
      'Evening chargha and seekh kebab spot with outdoor seating. Whole chargha served with raita, salad and hot naan.',
    category: 'food',
    lat: 31.4818,
    lng: 74.3246,
    address: 'Model Town Link Road, Lahore',
    priceLevel: 2,
    tags: ['chargha', 'bbq', 'desi', 'fried chicken', 'family'],
  },
  {
    name: 'Chai Wala Diaries',
    description:
      'Roadside chai dhaba with karak doodh patti, elaichi chai and hot paratha omelette. Open till 3am.',
    category: 'cafe',
    lat: 31.5162,
    lng: 74.3502,
    address: 'MM Alam Road, Gulberg, Lahore',
    priceLevel: 1,
    tags: ['chai', 'tea', 'paratha', 'doodh patti', 'late night'],
  },
  {
    name: 'Brew & Bloom Cafe',
    description:
      'Cozy specialty coffee shop with pour-over, cheesecake and fast Wi-Fi. Good for remote work and casual meetings.',
    category: 'cafe',
    lat: 31.4696,
    lng: 74.2728,
    address: 'Block H, Johar Town, Lahore',
    priceLevel: 2,
    tags: ['coffee', 'brunch', 'cake', 'wifi', 'work'],
  },
  {
    name: 'Al-Madina Superstore',
    description:
      'Neighbourhood superstore for fresh produce, bakery items and daily essentials with free home delivery over a small bill.',
    category: 'grocery',
    lat: 31.4835,
    lng: 74.3182,
    address: 'Model Town, Lahore',
    priceLevel: 2,
    tags: ['supermarket', 'groceries', 'bakery', 'home delivery', 'fresh'],
  },
  {
    name: 'Sehat Pharmacy',
    description:
      '24/7 pharmacy with prescription medicines, baby care and first-aid essentials. Free blood pressure check at the counter.',
    category: 'pharmacy',
    lat: 31.5098,
    lng: 74.3455,
    address: 'Garden Town, Lahore',
    priceLevel: 2,
    tags: ['medicines', 'chemist', 'first aid', '24 hours'],
  },
  {
    name: 'CityCare Clinic',
    description:
      'Family clinic with general physicians, lab collection and vaccination services. Evening OPD available.',
    category: 'health',
    lat: 31.4785,
    lng: 74.2795,
    address: 'Johar Town, Lahore',
    priceLevel: 2,
    tags: ['doctor', 'clinic', 'lab', 'general physician', 'vaccination'],
  },
  {
    name: 'Mobile Zone Electronics',
    description:
      'Phone accessories, power banks and same-day screen replacement for all major brands. Wholesale rates available.',
    category: 'electronics',
    lat: 31.5635,
    lng: 74.3145,
    address: 'Hall Road, Lahore',
    priceLevel: 2,
    tags: ['mobile', 'phone', 'repair', 'accessories', 'charger', 'screen'],
  },
  {
    name: 'Threadline Boutique',
    description:
      'Designer lawn, pret wear and custom stitching with quick turnaround. Seasonal collections every month.',
    category: 'fashion',
    lat: 31.5128,
    lng: 74.333,
    address: 'Liberty Market, Gulberg, Lahore',
    priceLevel: 3,
    tags: ['clothes', 'stitching', 'lawn', 'unstitched', 'boutique'],
  },
  {
    name: 'Woodcraft Furniture',
    description:
      'Solid sheesham wood furniture made to order — beds, dining tables and sofa sets. Delivery across Lahore.',
    category: 'furniture',
    lat: 31.4702,
    lng: 74.2862,
    address: 'Block G, Johar Town, Lahore',
    priceLevel: 2,
    tags: ['sofa', 'bed', 'table', 'custom order', 'wood'],
  },
  {
    name: 'FixIt Home Services',
    description:
      'On-call electricians, plumbers and AC technicians for home repairs. Same-day visit within 10 km.',
    category: 'services',
    lat: 31.4925,
    lng: 74.3115,
    address: 'Garden Town, Lahore',
    priceLevel: 2,
    tags: ['electrician', 'plumber', 'ac repair', 'technician', 'home service', 'geyser'],
  },
  {
    name: 'The Learners Academy',
    description:
      'After-school tuition for O/A levels and matric in maths, physics and computer science. Small batches with weekly tests.',
    category: 'education',
    lat: 31.5288,
    lng: 74.3712,
    address: 'Cantt, Lahore',
    priceLevel: 2,
    tags: ['tuition', 'academy', 'math', 'science', 'o levels', 'computer'],
  },
];

const seedReviews = [
  { place: 'Bhatti Shappata Role', author: 'Ayesha Khan', rating: 5, comment: 'Crispy, hot and packed with flavour. Best street snack in Gulberg, hands down.' },
  { place: 'Bhatti Shappata Role', author: 'Bilal Ahmed', rating: 5, comment: 'Came for shappata role, stayed for the chai. Fresh off the tawa every single time.' },
  { place: 'Bhatti Shappata Role', author: 'Sana Malik', rating: 4, comment: 'Absolute gem for late-night cravings. Slightly long wait on weekends.' },
  { place: 'Lahori Chargha Corner', author: 'Bilal Ahmed', rating: 5, comment: 'Chargha was juicy inside and crisp outside — perfect with their garlic raita.' },
  { place: 'Lahori Chargha Corner', author: 'Demo User', rating: 4, comment: 'Great desi dinner with friends. Portions are huge and prices are fair.' },
  { place: 'Chai Wala Diaries', author: 'Sana Malik', rating: 5, comment: 'The karak chai is unreal and the paratha omelette tastes like home.' },
  { place: 'Chai Wala Diaries', author: 'Ayesha Khan', rating: 4, comment: 'Super cheap, super fresh. Gets crowded after midnight but totally worth it.' },
  { place: 'Brew & Bloom Cafe', author: 'Ayesha Khan', rating: 5, comment: 'Flat white was spot on and the cheesecake is dangerously good. Calm vibe for working.' },
  { place: 'Brew & Bloom Cafe', author: 'Demo User', rating: 4, comment: 'Nice coffee and friendly staff. A bit pricey but the quality shows.' },
  { place: 'Al-Madina Superstore', author: 'Sana Malik', rating: 4, comment: 'Fresh vegetables every morning and the staff are always helpful.' },
  { place: 'Al-Madina Superstore', author: 'Bilal Ahmed', rating: 3, comment: 'Good selection, but weekends get really busy at the checkout.' },
  { place: 'Sehat Pharmacy', author: 'Demo User', rating: 5, comment: 'Open at 2am when we needed medicine urgently. Lifesavers.' },
  { place: 'Sehat Pharmacy', author: 'Ayesha Khan', rating: 4, comment: 'Well-stocked pharmacy with polite staff and genuine medicines.' },
  { place: 'CityCare Clinic', author: 'Bilal Ahmed', rating: 4, comment: 'Doctor listened patiently and the lab reports came the same evening.' },
  { place: 'CityCare Clinic', author: 'Sana Malik', rating: 4, comment: 'Clean clinic and reasonable consultation fee. Appointment recommended.' },
  { place: 'Mobile Zone Electronics', author: 'Demo User', rating: 5, comment: 'Replaced my screen in under an hour at a very fair price.' },
  { place: 'Mobile Zone Electronics', author: 'Bilal Ahmed', rating: 4, comment: 'Genuine chargers and knowledgeable staff. Bargain a little and get a great deal.' },
  { place: 'Threadline Boutique', author: 'Ayesha Khan', rating: 5, comment: 'Stitching quality is excellent and the fit was exactly how I wanted it.' },
  { place: 'Threadline Boutique', author: 'Sana Malik', rating: 4, comment: 'Beautiful designs and friendly service. Prices are on the higher side.' },
  { place: 'Woodcraft Furniture', author: 'Bilal Ahmed', rating: 4, comment: 'Got a custom dining table built in 10 days. Solid wood and neat polish.' },
  { place: 'Woodcraft Furniture', author: 'Demo User', rating: 4, comment: 'Honest shopkeeper and reasonable prices. Delivery was on time.' },
  { place: 'FixIt Home Services', author: 'Sana Malik', rating: 5, comment: 'AC technician arrived within an hour and fixed the cooling issue on the spot.' },
  { place: 'FixIt Home Services', author: 'Ayesha Khan', rating: 4, comment: 'Polite plumber, fixed the leakage quickly and did not overcharge.' },
  { place: 'The Learners Academy', author: 'Ayesha Khan', rating: 5, comment: "My cousin's maths grade jumped from C to A in two months." },
  { place: 'The Learners Academy', author: 'Bilal Ahmed', rating: 4, comment: 'Dedicated teachers and regular parent updates. Good value for the fee.' },
];

const seed = async () => {
  try {
    await connectDB();

    // Wipe data but keep collections/indexes, then make sure geo + unique indexes exist
    await Promise.all([User.deleteMany({}), Place.deleteMany({}), Review.deleteMany({})]);
    await Promise.all([User.syncIndexes(), Place.syncIndexes(), Review.syncIndexes()]);

    const usersByName = new Map();
    for (const seedUser of seedUsers) {
      const user = await User.create({ ...seedUser, password: DEMO_PASSWORD });
      usersByName.set(user.name, user);
    }
    const demoUser = usersByName.get('Demo User');

    const places = await Place.insertMany(
      seedPlaces.map(({ lat, lng, ...place }) => ({
        ...place,
        location: { type: 'Point', coordinates: [lng, lat] },
        addedBy: demoUser._id,
        source: 'user',
      })),
    );
    const placesByName = new Map(places.map((place) => [place.name, place]));

    for (const review of seedReviews) {
      await Review.create({
        place: placesByName.get(review.place)._id,
        user: usersByName.get(review.author)._id,
        rating: review.rating,
        comment: review.comment,
      });
    }

    for (const place of places) await recalculatePlaceRating(place._id);

    const top = await Place.find().sort({ rating: -1, reviewCount: -1 }).limit(3);
    console.log(`[seed] Database "${mongoose.connection.name}" seeded`);
    console.log(`[seed] ${seedUsers.length} users, ${places.length} places, ${seedReviews.length} reviews`);
    console.log(`[seed] Top rated: ${top.map((p) => `${p.name} (${p.rating}★, ${p.reviewCount})`).join(' | ')}`);
    console.log(`[seed] Demo login → ${seedUsers[0].email} / ${DEMO_PASSWORD}`);
  } catch (error) {
    console.error('[seed] Failed:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();
