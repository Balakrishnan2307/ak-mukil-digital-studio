const mongoose = require('mongoose');
const { MONGODB_URI, DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD } = require('./config');
const { hashPassword } = require('./auth');
const { User, Category, Product, Coupon, Order, Payment, Enquiry, Review, Setting, AuditLog } = require('./models');

let memoryServer = null;
let connectionMode = 'external';

function getConnectionMode() {
  return connectionMode;
}

async function connectDatabase() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 2500 });
    connectionMode = MONGODB_URI.includes('mongodb+srv') ? 'atlas' : 'local_mongodb';
    console.log(`✅ Connected to MongoDB (${connectionMode})`);
  } catch (err) {
    console.log(`⚠️  MongoDB connection failed: ${err.message}`);
    console.log('ℹ️  Starting embedded MongoDB engine (mongodb-memory-server)...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'ak_mukil_studio' },
    });
    await mongoose.connect(memoryServer.getUri());
    connectionMode = 'embedded_mongodb';
    console.log('✅ Connected to embedded MongoDB (set MONGODB_URI in backend/.env to connect MongoDB Atlas/local)');
  }
  await seedDatabase();
}

async function logAudit(user, action, entity, details = '') {
  try {
    await AuditLog.create({ actor_name: user ? user.name : 'System', action, entity, details });
  } catch { /* non-blocking */ }
}

async function seedDatabase() {
  // 1. Admin account
  const existingAdmin = await User.findOne({ email: DEFAULT_ADMIN_EMAIL.toLowerCase() });
  if (!existingAdmin) {
    await User.create({
      name: 'Shop Owner Admin',
      email: DEFAULT_ADMIN_EMAIL.toLowerCase(),
      phone: '+91 73057 38603',
      address: 'Sirugambur, Tiruchirappalli (Trichy)',
      password_hash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      role: 'admin',
      active: true,
    });
  }

  // 2. Site Settings
  const defaults = {
    shop_name: 'AK Mukil Digital Studio',
    tagline: 'Printing • Flex & Banner • Bridal Makeup • Photo Frames • Albums • Fancy Store',
    hero_headline: 'Shop Custom Prints, Frames, Gifts & Bridal Packages',
    hero_subtext: 'Your all-in-one Trichy Sirugambur shop for custom printing, banners, photo frames, wedding albums, fancy gifts, and bridal makeup artistry — order online, upload files & track every step.',
    city: 'Trichy Sirugambur',
    address: 'Sirugambur, Tiruchirappalli (Trichy), Tamil Nadu',
    phone: '+91 73057 38603',
    whatsapp: '917305738603',
    email: 'akdigitalstudio15@gmail.com',
    hours: 'Mon – Sat: 9:30 AM – 8:30 PM | Sun: By Appointment',
    delivery_charge: '60',
    free_delivery_above: '999',
    offer_banner: '🎉 Festive Offer: Use code WELCOME10 for 10% OFF orders above ₹500 • Free local pickup in Trichy Sirugambur!',
    maps_query: 'Sirugambur, Tiruchirappalli, Tamil Nadu',
    auto_shiprocket: 'true',
  };
  for (const [key, value] of Object.entries(defaults)) {
    await Setting.updateOne({ key }, { $setOnInsert: { key, value } }, { upsert: true });
  }
  // Ensure old placeholder email is migrated to the official studio email
  await Setting.updateOne(
    { key: 'email', value: 'hello@akmukilstudio.com' },
    { $set: { value: 'akdigitalstudio15@gmail.com' } }
  );

  // 3. Coupons
  if (await Coupon.countDocuments() === 0) {
    await Coupon.insertMany([
      { code: 'WELCOME10', discount_type: 'percent', discount_value: 10, min_order: 500, active: true },
      { code: 'FLAT100', discount_type: 'flat', discount_value: 100, min_order: 1000, active: true },
    ]);
  }

  // 4. Categories (REAL downloaded Unsplash photographs!)
  if (await Category.countDocuments() === 0) {
    await Category.insertMany([
      { name: 'Printing Services', slug: 'printing-services', description: 'Visiting Cards, ID Cards, Xerox & Printout, Pamphlets, Brochures, Stickers & Invitations.', details_prompt: 'Size, paper/material, quantity, print type, finishing, required date and design file', image: '/images/printing-services.jpg', display_order: 1 },
      { name: 'Flex & Banner', slug: 'flex-banner', description: 'High-resolution flex banners, event backdrops and promotional vinyl boards.', details_prompt: 'Width × height, material, quantity, design file and delivery date', image: '/images/flex-banner.jpg', display_order: 2 },
      { name: 'Wedding Makeup', slug: 'wedding-makeup', description: 'Bridal makeup, engagement, reception and wedding styling packages with appointment booking.', details_prompt: 'Event date, venue, service package, contact number, preferred time', image: '/images/makeup-services.jpg', display_order: 3 },
      { name: 'Photo Frames', slug: 'photo-frames', description: 'Custom handcrafted and ready-made wooden, matte black & antique gold photo frames.', details_prompt: 'Frame size, orientation, quantity, photo upload and customization notes', image: '/images/photo-frames.jpg', display_order: 4 },
      { name: 'Album Designing', slug: 'album-designing', description: 'Luxury wedding, birthday and family photo album design and lay-flat printing packages.', details_prompt: 'Album size, sheets/pages, photos/design files, cover type and delivery date', image: '/images/album-designing.jpg', display_order: 5 },
      { name: 'Fancy Store', slug: 'fancy-store', description: 'Curated fancy store items, photo mugs, gift hampers and boutique accessories.', details_prompt: 'Product variation, quantity, stock availability and delivery/pickup choice', image: '/images/fancy-store.jpg', display_order: 6 },
    ]);
  }

  const catMap = {};
  for (const c of await Category.find()) catMap[c.slug] = c._id;

  // 5. Products (17 items using REAL local photographs!)
  if (await Product.countDocuments() === 0) {
    await Product.insertMany([
      { category: catMap['printing-services'], sku: 'PRT-VC-500', name: 'Visiting Cards (500 pcs)', slug: 'visiting-cards-500', item_type: 'custom_print', short_description: '350 GSM matte/gloss business cards with crisp edges.', description: 'Professional single- or double-sided visiting cards with matte, velvet, or gloss lamination options. Upload your logo/design or ask our studio to design it.', price: 499, compare_price: 650, stock_qty: 99, low_stock_threshold: 10, stock_status: 'Made to Order', options: ['Matte 350 GSM', 'Gloss Laminated', 'Velvet Touch', 'Round Corners'], custom_fields: ['size', 'paper', 'required_date', 'upload'], turnaround: '1–2 working days', image: '/images/printing-services.jpg', featured: true },
      { category: catMap['printing-services'], sku: 'PRT-ID-001', name: 'PVC ID Cards with Lanyard', slug: 'pvc-id-cards-lanyard', item_type: 'custom_print', short_description: 'Durable office & school ID cards with printed lanyards.', description: 'Vibrant thermal-printed PVC ID cards with barcode/QR support, protective holder, and satin printed lanyard.', price: 65, compare_price: 90, stock_qty: 200, low_stock_threshold: 20, stock_status: 'Made to Order', options: ['Single-Sided', 'Double-Sided', 'With Lanyard & Holder'], custom_fields: ['size', 'required_date', 'upload'], turnaround: '2–3 working days', image: '/images/printing-services.jpg', featured: false },
      { category: catMap['printing-services'], sku: 'PRT-XRX-001', name: 'Xerox & Document Printout Pack', slug: 'xerox-printout-pack', item_type: 'custom_print', short_description: 'Fast B&W / Colour printing, scanning & spiral binding.', description: 'High-speed A4/A3 printouts for college records, project reports, office documents, and lamination.', price: 120, stock_qty: 999, low_stock_threshold: 50, stock_status: 'Made to Order', options: ['A4 B&W Pack (50 pgs)', 'A4 Colour Pack (20 pgs)', 'Spiral Binding Included'], custom_fields: ['paper', 'required_date', 'upload'], turnaround: 'Same day', image: '/images/flex-banner.jpg', featured: false },
      { category: catMap['printing-services'], sku: 'PRT-BR-250', name: 'Pamphlets & Tri-Fold Brochures', slug: 'pamphlets-brochures', item_type: 'custom_print', short_description: 'Promotional flyers and art-paper brochures (250 pcs).', description: 'Vivid full-colour flyers and folded brochures printed on 170 GSM glossy art paper for launches, offers, and events.', price: 899, compare_price: 1100, stock_qty: 50, low_stock_threshold: 5, stock_status: 'Made to Order', options: ['A5 Flyer', 'A4 Sheet', 'Tri-Fold Brochure'], custom_fields: ['size', 'paper', 'required_date', 'upload'], turnaround: '2–3 working days', image: '/images/flex-banner.jpg', featured: false },
      { category: catMap['printing-services'], sku: 'PRT-STK-100', name: 'Custom Stickers & Labels (100 pcs)', slug: 'custom-stickers-labels', item_type: 'custom_print', short_description: 'Waterproof vinyl & gloss paper logo stickers.', description: 'Precision die-cut round, square, or custom-shape stickers for product packaging, jars, bakery boxes, and branding.', price: 299, compare_price: 399, stock_qty: 80, low_stock_threshold: 10, stock_status: 'Made to Order', options: ['Gloss Paper', 'Waterproof Vinyl', 'Transparent Clear'], custom_fields: ['size', 'required_date', 'upload'], turnaround: '2 working days', image: '/images/hero-studio.jpg', featured: false },
      { category: catMap['printing-services'], sku: 'PRT-INV-100', name: 'Invitation Printing Suite (100 cards)', slug: 'invitation-printing-suite', item_type: 'custom_print', short_description: 'Wedding, engagement & housewarming invitation cards.', description: 'Traditional and contemporary invitations with matching envelopes, optional gold foil highlights, and digital shareable copy.', price: 1499, compare_price: 1899, stock_qty: 40, low_stock_threshold: 5, stock_status: 'Made to Order', options: ['Classic Matte', 'Gold Foil Accent', 'Textured Cotton'], custom_fields: ['size', 'paper', 'required_date', 'upload'], turnaround: '3–5 working days', image: '/images/invitation-card.jpg', featured: true },
      { category: catMap['flex-banner'], sku: 'FLX-STD-01', name: 'Promotional Star Flex Banner', slug: 'promotional-star-flex-banner', item_type: 'custom_print', short_description: 'Heavy-duty event backdrop & shop board printing.', description: 'High-resolution weather-resistant flex printing with vibrant colours, clean folded edges, and brass eyelets ready to hang.', price: 399, compare_price: 499, stock_qty: 60, low_stock_threshold: 10, stock_status: 'Made to Order', options: ['Normal Flex', 'Star Flex Heavy', 'Vinyl Board'], custom_fields: ['dimensions', 'required_date', 'upload'], turnaround: 'Same day – 1 day', image: '/images/flex-banner.jpg', featured: true },
      { category: catMap['flex-banner'], sku: 'FLX-STN-02', name: 'Roll-Up Standee Banner (6×3 ft)', slug: 'roll-up-standee-banner', item_type: 'custom_print', short_description: 'Portable aluminum roll-up standee for events & shops.', description: 'Sharp non-curling matte vinyl print mounted on a sturdy roll-up stand with padded carry bag.', price: 1650, compare_price: 1999, stock_qty: 8, low_stock_threshold: 3, stock_status: 'In Stock', options: ['6×3 ft Standard', '6×2.5 ft Slim'], custom_fields: ['dimensions', 'required_date', 'upload'], turnaround: '1–2 working days', image: '/images/flex-banner.jpg', featured: false },
      { category: catMap['wedding-makeup'], sku: 'MKP-BRD-01', name: 'Bridal HD Makeup Package', slug: 'bridal-hd-makeup', item_type: 'booking', short_description: 'Complete traditional bridal look, hair styling & draping.', description: 'Long-wear, camera-ready HD bridal makeup tailored to your skin tone & silk saree, with hair styling, flower setting, and saree draping.', price: 8999, compare_price: 10500, stock_qty: 12, low_stock_threshold: 2, stock_status: 'In Stock', options: ['HD Bridal', 'Airbrush Bridal (+₹2500)', 'Trial Session'], custom_fields: ['event_date', 'preferred_time', 'venue'], turnaround: 'Confirm within 24 hrs', image: '/images/makeup-services.jpg', featured: true },
      { category: catMap['wedding-makeup'], sku: 'MKP-ENG-02', name: 'Engagement & Reception Makeup', slug: 'engagement-reception-makeup', item_type: 'booking', short_description: 'Luminous glam look for engagements & evening stages.', description: 'Balanced radiant makeup built for stage lighting and portraits, complete with styling and dupatta/saree draping.', price: 5999, compare_price: 7200, stock_qty: 15, low_stock_threshold: 2, stock_status: 'In Stock', options: ['Soft Glam', 'Traditional Classic', 'Hair Extensions'], custom_fields: ['event_date', 'preferred_time', 'venue'], turnaround: 'Confirm within 24 hrs', image: '/images/makeup-services.jpg', featured: false },
      { category: catMap['photo-frames'], sku: 'FRM-GLD-812', name: 'Antique Gold Custom Frame (8×12)', slug: 'antique-gold-frame-8x12', item_type: 'frame', short_description: 'Handcrafted antique gold beaded frame with clear glass.', description: 'Upload your favourite portrait and we print, mount, and frame it in our classic antique gold moulding ready to hang or gift.', price: 550, compare_price: 699, stock_qty: 14, low_stock_threshold: 4, stock_status: 'In Stock', options: ['6×8 in', '8×12 in', '12×18 in'], custom_fields: ['orientation', 'upload'], turnaround: '2 working days', image: '/images/photo-frames.jpg', featured: true },
      { category: catMap['photo-frames'], sku: 'FRM-TEK-1218', name: 'Gallery Wall Multi-Frame Set', slug: 'gallery-wall-multi-frame', item_type: 'frame', short_description: 'Warm wooden multi-photo frame set for walls & gifts.', description: 'Create a timeless story wall with 5–9 photos in a handcrafted wood finish frame set with optional custom dedication quote.', price: 990, compare_price: 1250, stock_qty: 3, low_stock_threshold: 5, stock_status: 'Low Stock', options: ['5-Photo Grid', '9-Photo Story', '12×18 Portrait'], custom_fields: ['orientation', 'upload'], turnaround: '3 working days', image: '/images/photo-frames.jpg', featured: true },
      { category: catMap['album-designing'], sku: 'ALB-WED-30', name: 'Luxury Wedding Album (30 Sheets)', slug: 'luxury-wedding-album-30', item_type: 'album', short_description: 'Lay-flat 12×18 wedding album with embossed velvet box.', description: 'Editorial storytelling spreads crafted with colour grading, seamless panoramic printing, and luxury hardcover box presentation.', price: 6500, compare_price: 7999, stock_qty: 10, low_stock_threshold: 2, stock_status: 'Made to Order', options: ['20 Sheets (40 pgs)', '30 Sheets (60 pgs)', '40 Sheets (80 pgs)'], custom_fields: ['cover_type', 'required_date', 'upload'], turnaround: '7–10 working days', image: '/images/album-designing.jpg', featured: true },
      { category: catMap['album-designing'], sku: 'ALB-FAM-20', name: 'Birthday & Family Album (20 Sheets)', slug: 'birthday-family-album-20', item_type: 'album', short_description: 'Compact hardcover keepsake album for milestones.', description: 'Bright, joyful layouts celebrating birthdays, baby showers, and family gatherings printed on archival matte/gloss pages.', price: 2999, compare_price: 3600, stock_qty: 15, low_stock_threshold: 3, stock_status: 'Made to Order', options: ['15 Sheets', '20 Sheets', 'Hardcover Gloss/Matte'], custom_fields: ['cover_type', 'required_date', 'upload'], turnaround: '5–7 working days', image: '/images/album-designing.jpg', featured: false },
      { category: catMap['fancy-store'], sku: 'FNC-MUG-01', name: 'Personalized Photo Ceramic Mug', slug: 'personalized-photo-ceramic-mug', item_type: 'product', short_description: 'Custom printed 330ml white ceramic keepsake mug.', description: 'Dishwasher-safe high-gloss ceramic mug customized with your photo, name, or gift message — ideal for birthdays & anniversaries.', price: 299, compare_price: 399, stock_qty: 28, low_stock_threshold: 6, stock_status: 'In Stock', options: ['White Classic', 'Magic Colour-Change', 'Inner Red'], custom_fields: ['upload'], turnaround: '1–2 working days', image: '/images/coffee-mug.jpg', featured: true },
      { category: catMap['fancy-store'], sku: 'FNC-HMP-02', name: 'Curated Boutique Gift Hamper Box', slug: 'curated-boutique-gift-hamper', item_type: 'product', short_description: 'Ribboned gift box with keepsakes & greeting card.', description: 'Elegant keepsake gift box packed with a scented candle, mini photo print, and handwritten note card.', price: 849, compare_price: 1099, stock_qty: 4, low_stock_threshold: 5, stock_status: 'Low Stock', options: ['Pastel Rose', 'Ivory Gold', 'Black & Gold'], custom_fields: [], turnaround: 'Same day pickup', image: '/images/fancy-store.jpg', featured: true },
      { category: catMap['fancy-store'], sku: 'FNC-GFT-03', name: 'Premium Gold-Ribbon Gift Box', slug: 'premium-gold-ribbon-gift-box', item_type: 'product', short_description: 'Luxury wrapped surprise box for weddings & birthdays.', description: 'Hand-wrapped boutique gift box finished with satin gold ribbon and custom name tag.', price: 450, compare_price: 599, stock_qty: 16, low_stock_threshold: 4, stock_status: 'In Stock', options: ['Pink & Gold', 'Black & Gold', 'Classic Cream'], custom_fields: [], turnaround: 'Ready to ship', image: '/images/gift-hamper.jpg', featured: false },
    ]);
  }

  // 6. Reviews
  if (await Review.countDocuments() === 0) {
    await Review.insertMany([
      { customer_name: 'Priya & Karthik', label: 'Wedding Album & Framing', quote: 'Stunning album spreads and the gallery wall frame set looks gorgeous in our home. Delivery and updates were super smooth!', rating: 5 },
      { customer_name: 'Suresh Kumar', label: 'Printing & Flex Banner', quote: 'Ordered visiting cards and shop flex banner together. Vivid print quality, fair pricing, and ready right on time.', rating: 5 },
      { customer_name: 'Meenakshi R.', label: 'Bridal HD Makeup', quote: 'Glowing, natural, and comfortable all day. Loved the hair styling and neat saree draping.', rating: 5 },
    ]);
  }

  // Ensure every category has at least 6 products/designs
  const EXTRA_BY_CAT = {
    'printing-services': [
      { sku: 'PRT-VC-501', name: 'Visiting Cards (500 pcs)', slug: 'visiting-cards-500-std', item_type: 'custom_print', short_description: '350 GSM matte/gloss business cards with crisp edges.', price: 499, compare_price: 650, stock_qty: 99, stock_status: 'Made to Order', options: ['Matte 350 GSM', 'Gloss Laminated'], image: '/images/printing-services.jpg', featured: true },
      { sku: 'PRT-ID-502', name: 'PVC ID Cards with Lanyard', slug: 'pvc-id-cards-lanyard-std', item_type: 'custom_print', short_description: 'Durable office & school ID cards with printed lanyards.', price: 65, compare_price: 90, stock_qty: 200, stock_status: 'Made to Order', options: ['Single-Sided', 'Double-Sided'], image: '/images/printing-services.jpg', featured: false },
      { sku: 'PRT-XRX-503', name: 'Xerox & Document Printout Pack', slug: 'xerox-printout-pack-std', item_type: 'custom_print', short_description: 'Fast B&W / Colour printing, scanning & spiral binding.', price: 120, stock_qty: 999, stock_status: 'Made to Order', options: ['A4 B&W Pack', 'A4 Colour Pack'], image: '/images/hero-studio.jpg', featured: false },
      { sku: 'PRT-BR-504', name: 'Pamphlets & Tri-Fold Brochures', slug: 'pamphlets-brochures-std', item_type: 'custom_print', short_description: 'Promotional flyers and art-paper brochures (250 pcs).', price: 899, compare_price: 1100, stock_qty: 50, stock_status: 'Made to Order', options: ['A5 Flyer', 'Tri-Fold Brochure'], image: '/images/flex-banner.jpg', featured: false },
      { sku: 'PRT-STK-505', name: 'Custom Stickers & Labels (100 pcs)', slug: 'custom-stickers-labels-std', item_type: 'custom_print', short_description: 'Waterproof vinyl & gloss paper logo stickers.', price: 299, compare_price: 399, stock_qty: 80, stock_status: 'Made to Order', options: ['Gloss Paper', 'Waterproof Vinyl'], image: '/images/hero-studio.jpg', featured: false },
      { sku: 'PRT-INV-506', name: 'Invitation Printing Suite (100 cards)', slug: 'invitation-printing-suite-std', item_type: 'custom_print', short_description: 'Wedding, engagement & housewarming invitation cards.', price: 1499, compare_price: 1899, stock_qty: 40, stock_status: 'Made to Order', options: ['Standard', 'Gold Foil'], image: '/images/invitation-card.jpg', featured: true },
    ],
    'flex-banner': [
      { sku: 'FLX-STD-01', name: 'Shop Frontage Flex Board (8×4 ft)', slug: 'shop-frontage-flex-8x4', item_type: 'custom_print', short_description: 'Weatherproof outdoor shop board flex with UV ink.', price: 1299, compare_price: 1599, stock_qty: 40, stock_status: 'Made to Order', options: ['Star Flex', 'Normal Flex', 'Backlit'], image: '/images/flex-banner.jpg', featured: false },
      { sku: 'FLX-ROL-02', name: 'Roll-Up Standee Banner (6×3 ft)', slug: 'roll-up-standee-6x3', item_type: 'custom_print', short_description: 'Portable aluminium roll-up standee for events & expos.', price: 1499, compare_price: 1850, stock_qty: 25, stock_status: 'In Stock', options: ['With Carry Bag', 'Print Only'], image: '/images/flex-banner.jpg', featured: false },
      { sku: 'FLX-WED-03', name: 'Wedding Welcome Arch Banner', slug: 'wedding-welcome-arch-banner', item_type: 'custom_print', short_description: 'Grand reception welcome flex with floral couple design.', price: 999, compare_price: 1250, stock_qty: 30, stock_status: 'Made to Order', options: ['6×4 ft', '8×6 ft'], image: '/images/flex-banner.jpg', featured: true },
      { sku: 'FLX-BDY-04', name: 'Birthday Backdrop Flex (6×4 ft)', slug: 'birthday-backdrop-flex-6x4', item_type: 'custom_print', short_description: 'Custom kids & family birthday theme backdrop banner.', price: 699, compare_price: 899, stock_qty: 50, stock_status: 'Made to Order', options: ['Matte Finish', 'Gloss Finish'], image: '/images/flex-banner.jpg', featured: false },
    ],
    'wedding-makeup': [
      { sku: 'MKP-REC-03', name: 'Reception Glam Makeup Package', slug: 'reception-glam-makeup', item_type: 'service', short_description: 'Evening shimmer eye look, hairdo & saree draping.', price: 7999, compare_price: 9500, stock_qty: 12, stock_status: 'Available', options: ['Studio', 'On-Location'], image: '/images/makeup-services.jpg', featured: false },
      { sku: 'MKP-ENG-04', name: 'Engagement & Haldi Makeup', slug: 'engagement-haldi-makeup', item_type: 'service', short_description: 'Fresh dewy base with floral hair styling.', price: 5499, compare_price: 6999, stock_qty: 15, stock_status: 'Available', options: ['HD Finish', 'Natural Matte'], image: '/images/makeup-services.jpg', featured: false },
      { sku: 'MKP-MAT-05', name: 'Maternity & Baby Shower Makeup', slug: 'maternity-baby-shower-makeup', item_type: 'service', short_description: 'Soft camera-ready glow for maternity photoshoots.', price: 3999, compare_price: 4999, stock_qty: 15, stock_status: 'Available', options: ['Studio', 'Home Visit'], image: '/images/makeup-services.jpg', featured: false },
      { sku: 'MKP-GRD-06', name: 'Groom & Bridesmaid Styling', slug: 'groom-bridesmaid-styling', item_type: 'service', short_description: 'Neat grooming, hair styling & touch-up kit.', price: 2999, compare_price: 3800, stock_qty: 20, stock_status: 'Available', options: ['Single', 'Group of 3'], image: '/images/makeup-services.jpg', featured: false },
      { sku: 'MKP-BRD-07', name: 'Bridal HD & Airbrush Makeup', slug: 'bridal-hd-airbrush-std', item_type: 'service', short_description: 'Long-lasting waterproof bridal makeup with hairdo & saree draping.', price: 12999, compare_price: 15999, stock_qty: 10, stock_status: 'Available', options: ['HD Bridal', 'Airbrush Bridal'], image: '/images/makeup-services.jpg', featured: true },
      { sku: 'MKP-PTY-08', name: 'Party & Muhurtham Makeup', slug: 'party-muhurtham-makeup-std', item_type: 'service', short_description: 'Traditional South Indian muhurtham look with flower styling.', price: 4999, compare_price: 6200, stock_qty: 15, stock_status: 'Available', options: ['Studio', 'On-Location'], image: '/images/makeup-services.jpg', featured: false },
    ],
    'album-designing': [
      { sku: 'ALB-ENG-03', name: 'Engagement & Pre-Wedding Album (25 Sheets)', slug: 'engagement-prewedding-album-25', item_type: 'album', short_description: '12×15 lay-flat album with acrylic cover.', price: 4499, compare_price: 5499, stock_qty: 15, stock_status: 'Made to Order', options: ['20 Sheets', '25 Sheets'], image: '/images/album-designing.jpg', featured: false },
      { sku: 'ALB-BAB-04', name: 'Baby Milestone & Naming Album (20 Sheets)', slug: 'baby-milestone-album-20', item_type: 'album', short_description: 'Cute pastel layouts for newborn & 1st birthday.', price: 2499, compare_price: 3100, stock_qty: 20, stock_status: 'Made to Order', options: ['15 Sheets', '20 Sheets'], image: '/images/album-designing.jpg', featured: false },
      { sku: 'ALB-MIN-05', name: 'Mini Pocket Brag Book (15 Sheets)', slug: 'mini-pocket-brag-book', item_type: 'album', short_description: 'Compact 6×8 gift album for parents & relatives.', price: 1199, compare_price: 1500, stock_qty: 30, stock_status: 'Made to Order', options: ['Matte', 'Glossy'], image: '/images/album-designing.jpg', featured: false },
      { sku: 'ALB-COR-06', name: 'Corporate Event & School Yearbook', slug: 'corporate-event-yearbook', item_type: 'album', short_description: 'Hardcover coffee-table book for events & alumni.', price: 3499, compare_price: 4200, stock_qty: 25, stock_status: 'Made to Order', options: ['25 Sheets', '40 Sheets'], image: '/images/album-designing.jpg', featured: false },
    ],
    'fancy-store': [
      { sku: 'FNC-PIL-02', name: 'Custom LED Fur Cushion Pillow', slug: 'custom-led-fur-pillow', item_type: 'product', short_description: 'Soft heart/square photo cushion with warm LED glow.', price: 499, compare_price: 650, stock_qty: 25, stock_status: 'In Stock', options: ['Square 16×16', 'Heart Shape'], image: '/images/gift-hamper.jpg', featured: true },
      { sku: 'FNC-KEY-03', name: 'Personalized Acrylic & Wood Keychain', slug: 'personalized-photo-keychain', item_type: 'product', short_description: 'Double-sided photo & name engraved keychain.', price: 149, compare_price: 199, stock_qty: 80, stock_status: 'In Stock', options: ['Acrylic', 'Wooden'], image: '/images/fancy-store.jpg', featured: false },
      { sku: 'FNC-BOT-04', name: 'Custom Name Vacuum Water Bottle', slug: 'custom-name-water-bottle', item_type: 'product', short_description: '500ml stainless steel insulated bottle with print.', price: 449, compare_price: 599, stock_qty: 30, stock_status: 'In Stock', options: ['Black', 'White', 'Rose Gold'], image: '/images/coffee-mug.jpg', featured: false },
      { sku: 'FNC-HMP-05', name: 'Anniversary & Birthday Gift Hamper', slug: 'anniversary-birthday-gift-hamper', item_type: 'product', short_description: 'Curated box with mug, mini frame & greeting card.', price: 899, compare_price: 1199, stock_qty: 18, stock_status: 'In Stock', options: ['Standard Box', 'Luxury Box'], image: '/images/gift-hamper.jpg', featured: true },
      { sku: 'FNC-CRY-06', name: '3D Crystal LED Rotating Cube', slug: '3d-crystal-led-cube', item_type: 'product', short_description: 'Laser-etched photo crystal on rotating LED base.', price: 799, compare_price: 999, stock_qty: 15, stock_status: 'In Stock', options: ['Small', 'Medium'], image: '/images/fancy-store.jpg', featured: false },
      { sku: 'FNC-MUG-07', name: 'Magic Photo Ceramic Mug', slug: 'magic-photo-ceramic-mug', item_type: 'product', short_description: 'Custom printed 330ml magic colour-change ceramic mug.', price: 299, compare_price: 399, stock_qty: 28, stock_status: 'In Stock', options: ['White Classic', 'Magic Black'], image: '/images/coffee-mug.jpg', featured: true },
    ],
  };

  for (const [slug, items] of Object.entries(EXTRA_BY_CAT)) {
    const catId = catMap[slug] || Object.entries(catMap).find(([k]) => k.includes(slug.split('-')[0]))?.[1];
    if (!catId) continue;
    const existingCount = await Product.countDocuments({ category: catId });
    if (existingCount < 6) {
      const needed = items.slice(0, 6 - existingCount);
      for (const item of needed) {
        try {
          const exists = await Product.findOne({ slug: item.slug });
          if (!exists) {
            await Product.create({ ...item, category: catId });
          }
        } catch (err) {
          console.warn('Seed skip:', item.slug, err.message);
        }
      }
    }
  }

  // Sample orders & enquiries are intentionally NOT auto-seeded so reports stay clean.
}

module.exports = { connectDatabase, getConnectionMode, logAudit };
