import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const categoriesData = [
  {
    name: 'Electronics',
    slug: 'electronics',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Home & Kitchen',
    slug: 'home-kitchen',
    imageUrl: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    imageUrl: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Sports & Outdoors',
    slug: 'sports-outdoors',
    imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Office & Books',
    slug: 'office-books',
    imageUrl: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Beauty & Personal Care',
    slug: 'beauty-care',
    imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
  },
];

const productsData = [
  {
    categorySlug: 'electronics',
    title: 'AcousticPro Wireless Noise-Cancelling Headphones',
    slug: 'acousticpro-wireless-anc-headphones',
    brand: 'AcousticPro',
    sku: 'AP-WH-001',
    priceCents: 18999,
    compareAtCents: 24999,
    stockQty: 42,
    isFeatured: true,
    ratingAvg: 4.8,
    reviewCount: 124,
    description:
      'Over-ear active noise-cancelling headphones with 40-hour battery life, plush memory-foam earcups, multipoint Bluetooth 5.4, and crisp spatial audio tuning for work or travel.',
    specsJson: { Battery: '40 hours', Connectivity: 'Bluetooth 5.4 / 3.5mm', Weight: '254 g', Charging: 'USB-C Fast Charge' },
    images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'electronics',
    title: 'ChronoFit Smartwatch Series 5 (GPS + Heart Rate)',
    slug: 'chronofit-smartwatch-series-5',
    brand: 'ChronoFit',
    sku: 'CF-SW-005',
    priceCents: 21900,
    compareAtCents: 27900,
    stockQty: 28,
    isFeatured: true,
    ratingAvg: 4.6,
    reviewCount: 89,
    description:
      'Bright AMOLED display, built-in dual-band GPS, continuous sleep and heart-rate tracking, 5 ATM water resistance, and up to 10 days of battery life on a single charge.',
    specsJson: { Display: '1.43" AMOLED', WaterResistance: '5 ATM', Battery: '10 days', Compatibility: 'iOS & Android' },
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'electronics',
    title: 'LumenDesk Minimal LED Monitor Light Bar',
    slug: 'lumendesk-led-monitor-light-bar',
    brand: 'LumenDesk',
    sku: 'LD-ML-012',
    priceCents: 5499,
    compareAtCents: 6999,
    stockQty: 65,
    isFeatured: false,
    ratingAvg: 4.7,
    reviewCount: 64,
    description:
      'Glare-free asymmetric optical design clips neatly onto any monitor and illuminates your desk evenly. Stepless brightness and warm-to-cool color temperature dial.',
    specsJson: { ColorTemp: '2700K–6500K', Power: 'USB-C 5W', Fit: 'Monitors up to 35mm thick' },
    images: ['https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'electronics',
    title: 'TactileKey 75% Mechanical Keyboard (Hot-Swap)',
    slug: 'tactilekey-75-mechanical-keyboard',
    brand: 'TactileKey',
    sku: 'TK-KB-075',
    priceCents: 11999,
    compareAtCents: 14999,
    stockQty: 19,
    isFeatured: true,
    ratingAvg: 4.9,
    reviewCount: 52,
    description:
      'Gasket-mounted 75% wireless mechanical keyboard with factory-lubed tactile switches, double-shot PBT keycaps, aluminum rotary volume knob, and tri-mode wireless.',
    specsJson: { Layout: '75% (82 keys)', Switches: 'Hot-swap Tactile', Connection: 'USB-C / 2.4GHz / BT' },
    images: ['https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'home-kitchen',
    title: 'BrewMaster Precision Pour-Over Coffee Kettle',
    slug: 'brewmaster-precision-gooseneck-kettle',
    brand: 'BrewMaster',
    sku: 'BM-KT-104',
    priceCents: 7499,
    compareAtCents: 8999,
    stockQty: 34,
    isFeatured: true,
    ratingAvg: 4.8,
    reviewCount: 93,
    description:
      'Variable-temperature electric gooseneck kettle with PID hold function, matte stainless steel body, balanced walnut-tone handle, and built-in brew stopwatch.',
    specsJson: { Capacity: '0.9 L', Power: '1200W', TempRange: '104°F–212°F' },
    images: ['https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'home-kitchen',
    title: 'CloudNest Organic Cotton Throw Blanket',
    slug: 'cloudnest-organic-cotton-throw-blanket',
    brand: 'CloudNest',
    sku: 'CN-TB-208',
    priceCents: 4499,
    compareAtCents: null,
    stockQty: 80,
    isFeatured: false,
    ratingAvg: 4.5,
    reviewCount: 41,
    description:
      'Breathable waffle-weave 100% organic cotton blanket sized generously for sofas and reading chairs. Pre-washed for effortless softness and machine-washable care.',
    specsJson: { Dimensions: '50" × 70"', Material: '100% Organic Cotton', Care: 'Machine Wash Cold' },
    images: ['https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'home-kitchen',
    title: 'ChefEdge Forged Carbon-Steel Santoku Knife 7"',
    slug: 'chefedge-santoku-knife-7-inch',
    brand: 'ChefEdge',
    sku: 'CE-KN-007',
    priceCents: 8999,
    compareAtCents: 11500,
    stockQty: 14,
    isFeatured: false,
    ratingAvg: 4.9,
    reviewCount: 77,
    description:
      'Razor-sharp 15-degree hand-honed blade with ergonomic pakkawood handle and full-tang balance. Effortlessly slices vegetables, herbs, and proteins.',
    specsJson: { BladeLength: '7 inches', Steel: 'High-Carbon Stainless', Handle: 'Pakkawood' },
    images: ['https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'fashion',
    title: 'UrbanStride Everyday Weatherproof Daypack 24L',
    slug: 'urbanstride-weatherproof-daypack-24l',
    brand: 'UrbanStride',
    sku: 'US-BP-024',
    priceCents: 7999,
    compareAtCents: 9900,
    stockQty: 50,
    isFeatured: true,
    ratingAvg: 4.7,
    reviewCount: 110,
    description:
      'Minimal commuter backpack made from recycled water-resistant canvas. Features a padded 16" laptop sleeve, hidden passport pocket, and luggage pass-through strap.',
    specsJson: { Volume: '24 L', LaptopFit: 'Up to 16"', Material: 'Recycled 900D Polyester' },
    images: ['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'fashion',
    title: 'Northline Classic Polarized Aviator Sunglasses',
    slug: 'northline-polarized-aviator-sunglasses',
    brand: 'Northline',
    sku: 'NL-SG-011',
    priceCents: 3899,
    compareAtCents: 5500,
    stockQty: 95,
    isFeatured: false,
    ratingAvg: 4.4,
    reviewCount: 38,
    description:
      'Lightweight brushed titanium-alloy frame paired with UV400 polarized lenses that cut highway and water glare. Includes hardshell case and microfiber cloth.',
    specsJson: { Protection: 'UV400 Polarized', LensWidth: '58mm', Frame: 'Titanium Alloy' },
    images: ['https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'fashion',
    title: 'AeroWalk Lightweight Knit Running Sneakers',
    slug: 'aerowalk-knit-running-sneakers',
    brand: 'AeroWalk',
    sku: 'AW-SN-042',
    priceCents: 9499,
    compareAtCents: 12000,
    stockQty: 31,
    isFeatured: true,
    ratingAvg: 4.6,
    reviewCount: 146,
    description:
      'Breathable engineered-knit upper with responsive dual-density midsole cushioning built for daily walks, errands, and light tempo runs.',
    specsJson: { Weight: '238 g (US 9)', Drop: '8 mm', Upper: 'Breathable Knit' },
    images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'sports-outdoors',
    title: 'TrailCore Insulated Stainless Water Bottle 32 oz',
    slug: 'trailcore-insulated-water-bottle-32oz',
    brand: 'TrailCore',
    sku: 'TC-WB-032',
    priceCents: 2999,
    compareAtCents: null,
    stockQty: 140,
    isFeatured: false,
    ratingAvg: 4.8,
    reviewCount: 215,
    description:
      'Triple-wall vacuum insulated bottle keeps drinks ice-cold for 24 hours or piping hot for 12 hours. Leak-proof spout lid with wide carry loop.',
    specsJson: { Capacity: '32 oz (946 ml)', Material: '18/8 Stainless Steel', BPAFree: 'Yes' },
    images: ['https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'sports-outdoors',
    title: 'FlexGrid High-Density Yoga & Core Exercise Mat',
    slug: 'flexgrid-yoga-exercise-mat',
    brand: 'FlexGrid',
    sku: 'FG-YM-006',
    priceCents: 4899,
    compareAtCents: 6200,
    stockQty: 3,
    isFeatured: false,
    ratingAvg: 4.7,
    reviewCount: 68,
    description:
      'Non-slip dual-textured 6mm cushioned mat with subtle alignment markers to support joints during yoga, stretching, and home bodyweight sessions.',
    specsJson: { Thickness: '6 mm', Size: '72" × 24"', Includes: 'Carry Strap' },
    images: ['https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'office-books',
    title: 'FolioCraft Hardcover Dotted Grid Journal (A5)',
    slug: 'foliocraft-dotted-grid-journal-a5',
    brand: 'FolioCraft',
    sku: 'FC-JN-005',
    priceCents: 1999,
    compareAtCents: null,
    stockQty: 120,
    isFeatured: false,
    ratingAvg: 4.8,
    reviewCount: 162,
    description:
      'Lay-flat thread-bound A5 notebook with 160 numbered pages of thick 120gsm bleed-resistant ivory paper, dual ribbon bookmarks, and back pocket.',
    specsJson: { Pages: '160 numbered', Paper: '120 gsm acid-free', Size: 'A5 (5.7" × 8.3")' },
    images: ['https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'office-books',
    title: 'ErgoLift Aluminum Foldable Laptop Stand',
    slug: 'ergolift-aluminum-laptop-stand',
    brand: 'ErgoLift',
    sku: 'EL-LS-009',
    priceCents: 3499,
    compareAtCents: 4499,
    stockQty: 4,
    isFeatured: false,
    ratingAvg: 4.6,
    reviewCount: 74,
    description:
      'Raises your laptop screen to comfortable eye level with 6 height angles and open airflow cooling. Folds completely flat inside a travel sleeve.',
    specsJson: { Material: 'Anodized Aluminum', Compatibility: '10"–17" Laptops', MaxLoad: '10 kg' },
    images: ['https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'beauty-care',
    title: 'BotaniGlow Vitamin C Brightening Daily Serum',
    slug: 'botaniglow-vitamin-c-daily-serum',
    brand: 'BotaniGlow',
    sku: 'BG-SR-030',
    priceCents: 2699,
    compareAtCents: 3400,
    stockQty: 58,
    isFeatured: true,
    ratingAvg: 4.7,
    reviewCount: 98,
    description:
      'Lightweight dermatologist-tested serum combining 15% stabilized Vitamin C, hyaluronic acid, and soothing vitamin E for balanced daily hydration.',
    specsJson: { Volume: '30 ml (1 fl oz)', SkinType: 'All skin types', Fragrance: 'Fragrance-free' },
    images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=1000&q=85'],
  },
  {
    categorySlug: 'beauty-care',
    title: 'PureMist Ultrasonic Essential Oil Diffuser',
    slug: 'puremist-ultrasonic-diffuser',
    brand: 'PureMist',
    sku: 'PM-DF-300',
    priceCents: 3299,
    compareAtCents: 4200,
    stockQty: 45,
    isFeatured: false,
    ratingAvg: 4.5,
    reviewCount: 51,
    description:
      'Whisper-quiet ceramic-inspired aromatherapy diffuser with warm ambient night light, 4 timer settings, and automatic waterless shut-off.',
    specsJson: { TankSize: '300 ml', Runtime: 'Up to 10 hrs', NoiseLevel: '< 25 dB' },
    images: ['https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1000&q=85'],
  },
];

async function main() {
  console.log('Seeding ShopSphere database...');

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, imageUrl: cat.imageUrl },
      create: cat,
    });
    categoryMap.set(cat.slug, saved.id);
  }

  for (const item of productsData) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) continue;

    const existing = await prisma.product.findUnique({ where: { slug: item.slug } });
    if (existing) continue;

    await prisma.product.create({
      data: {
        categoryId,
        title: item.title,
        slug: item.slug,
        brand: item.brand,
        sku: item.sku,
        priceCents: item.priceCents,
        compareAtCents: item.compareAtCents,
        stockQty: item.stockQty,
        isFeatured: item.isFeatured,
        ratingAvg: item.ratingAvg,
        reviewCount: item.reviewCount,
        description: item.description,
        specsJson: item.specsJson,
        images: {
          create: item.images.map((url, idx) => ({
            url,
            altText: item.title,
            sortOrder: idx,
          })),
        },
      },
    });
  }

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@shopsphere.local').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!';
  const adminName = process.env.SEED_ADMIN_NAME || 'Store Admin';

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: 'ADMIN',
      },
    });
    console.log(`Created admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  console.log(`Seed complete: ${categoriesData.length} categories, ${productsData.length} products.`);
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
