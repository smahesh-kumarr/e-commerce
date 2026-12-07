const bcrypt = require('bcrypt');
const { connectDB, disconnectDB } = require('../shared/db');
const logger = require('../shared/logger');
const User = require('../services/auth-service/model');
const { Product } = require('../services/catalog-service/model');
const Cart = require('../services/cart-service/model');
const { Order } = require('../services/order-service/model');
const PaymentTransaction = require('../services/payment-service/model');

const PRODUCTS = [
  // Electronics (6)
  {
    name: 'Aether Studio ANC Headphones',
    description:
      'Precision-tuned 40mm planar drivers with adaptive active noise cancellation, 45-hour battery life, and machined aluminum yokes.',
    price: 27999,
    category: 'electronics',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    stock: 28,
    rating: 4.9,
    reviewCount: 214,
    sku: 'EL-1001',
    featured: true,
  },
  {
    name: 'Keychron K2 Pro Mechanical Keyboard',
    description:
      'Hot-swappable low-profile wireless mechanical keyboard with PBT keycaps, white backlight, and QMK/VIA programmability.',
    price: 12499,
    category: 'electronics',
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
    stock: 42,
    rating: 4.8,
    reviewCount: 168,
    sku: 'EL-1002',
    featured: true,
  },
  {
    name: 'Mono 4K Mirrorless Camera',
    description:
      'Compact APS-C mirrorless body engineered for crisp street photography, 4K60 log video, and fast hybrid phase-detection autofocus.',
    price: 98999,
    category: 'electronics',
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
    stock: 11,
    rating: 4.9,
    reviewCount: 89,
    sku: 'EL-1003',
    featured: false,
  },
  {
    name: 'Pulse Acoustic Smart Speaker',
    description:
      '360-degree spatial room-filling audio encased in woven acoustic fabric with lossless Wi-Fi streaming and AirPlay 2.',
    price: 16499,
    category: 'electronics',
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=80',
    stock: 35,
    rating: 4.6,
    reviewCount: 112,
    sku: 'EL-1004',
    featured: false,
  },
  {
    name: 'Arc Titanium Smartwatch',
    description:
      'Sapphire crystal AMOLED display in a brushed grade-5 titanium case with dual-frequency GPS and 7-day battery endurance.',
    price: 32999,
    category: 'electronics',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
    stock: 19,
    rating: 4.7,
    reviewCount: 143,
    sku: 'EL-1005',
    featured: true,
  },
  {
    name: 'Volt MagSafe 100W GaN Charger',
    description:
      'Ultra-compact gallium nitride desktop power hub delivering 100W USB-C PD across three ports with thermal monitoring.',
    price: 6499,
    category: 'electronics',
    image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80',
    stock: 64,
    rating: 4.8,
    reviewCount: 95,
    sku: 'EL-1006',
    featured: false,
  },

  // Fashion (6)
  {
    name: 'Merino Heavyweight Overshirt',
    description:
      'Structured 320gsm Australian merino wool overshirt with matte corozo buttons, chest utility pockets, and relaxed architectural drape.',
    price: 14999,
    category: 'fashion',
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80',
    stock: 25,
    rating: 4.8,
    reviewCount: 74,
    sku: 'FA-2001',
    featured: true,
  },
  {
    name: 'Kuro Minimalist Leather Sneakers',
    description:
      'Full-grain Italian calfskin low-top court sneakers stitched onto a lightweight Margom rubber cup sole for all-day comfort.',
    price: 18499,
    category: 'fashion',
    image: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80',
    stock: 30,
    rating: 4.9,
    reviewCount: 187,
    sku: 'FA-2002',
    featured: true,
  },
  {
    name: 'Nomad Technical Shell Parka',
    description:
      'Three-layer waterproof breathable Japanese nylon shell with taped seams, storm hood, and articulated sleeves.',
    price: 27999,
    category: 'fashion',
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80',
    stock: 16,
    rating: 4.7,
    reviewCount: 61,
    sku: 'FA-2003',
    featured: false,
  },
  {
    name: 'Atelier Organic Cotton Hoodie',
    description:
      '480gsm French terry brushed fleece hoodie garment-dyed in deep obsidian with double-lined hood and zero-shrink finish.',
    price: 8999,
    category: 'fashion',
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
    stock: 50,
    rating: 4.8,
    reviewCount: 203,
    sku: 'FA-2004',
    featured: false,
  },
  {
    name: 'Selvedge Tapered Raw Denim',
    description:
      '14oz rope-dyed Kurabo Japanese selvedge denim tailored in a modern tapered fit with custom brushed nickel hardware.',
    price: 13499,
    category: 'fashion',
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80',
    stock: 34,
    rating: 4.6,
    reviewCount: 92,
    sku: 'FA-2005',
    featured: false,
  },
  {
    name: 'Cashmere Ribbed Crewneck Knit',
    description:
      'Grade-A Mongolian cashmere knit in a refined fisherman rib stitch, offering featherlight warmth and pilling resistance.',
    price: 19999,
    category: 'fashion',
    image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80',
    stock: 22,
    rating: 4.9,
    reviewCount: 58,
    sku: 'FA-2006',
    featured: false,
  },

  // Home (6)
  {
    name: 'Halo Matte Architectural Desk Lamp',
    description:
      'CNC-machined anodized aluminum task light with high-CRI 97+ warm-to-cool dimming and weighted solid steel base.',
    price: 12999,
    category: 'home',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
    stock: 31,
    rating: 4.8,
    reviewCount: 119,
    sku: 'HM-3001',
    featured: true,
  },
  {
    name: 'Kanso Stoneware Pour-Over Set',
    description:
      'Wheel-thrown matte ceramic dripper and double-walled carafe crafted in small batches for balanced, clean coffee extraction.',
    price: 6999,
    category: 'home',
    image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80',
    stock: 46,
    rating: 4.9,
    reviewCount: 134,
    sku: 'HM-3002',
    featured: false,
  },
  {
    name: 'Nordic Solid Oak Lounge Chair',
    description:
      'Steam-bent FSC white oak frame paired with natural bouclé upholstery, engineered for sculptural simplicity and lumbar support.',
    price: 47999,
    category: 'home',
    image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=80',
    stock: 9,
    rating: 4.9,
    reviewCount: 47,
    sku: 'HM-3003',
    featured: true,
  },
  {
    name: 'Loom Belgian Linen Throw Blanket',
    description:
      'Stonewashed 100% Belgian flax linen throw with subtle herringbone weave that softens with every wash.',
    price: 9999,
    category: 'home',
    image: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80',
    stock: 38,
    rating: 4.7,
    reviewCount: 83,
    sku: 'HM-3004',
    featured: false,
  },
  {
    name: 'Mist Ultrasonic Ceramic Diffuser',
    description:
      'Porcelain-shelled ultrasonic aroma diffuser with whisper-quiet operation, ambient warm glow, and automatic shutoff.',
    price: 5999,
    category: 'home',
    image: 'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=900&q=80',
    stock: 52,
    rating: 4.6,
    reviewCount: 108,
    sku: 'HM-3005',
    featured: false,
  },
  {
    name: 'Forma Walnut Desk Organizer Tray',
    description:
      'Milled American black walnut catchall tray with cork-lined compartments for pens, earbuds, keys, and daily essentials.',
    price: 4999,
    category: 'home',
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=80',
    stock: 44,
    rating: 4.8,
    reviewCount: 77,
    sku: 'HM-3006',
    featured: false,
  },

  // Accessories (6)
  {
    name: 'Transit Ballistic Nylon Backpack',
    description:
      '22L weatherproof Cordura 1680D everyday carry pack with suspended 16-inch laptop vault, YKK AquaGuard zippers, and luggage pass-through.',
    price: 17499,
    category: 'accessories',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
    stock: 29,
    rating: 4.9,
    reviewCount: 191,
    sku: 'AC-4001',
    featured: true,
  },
  {
    name: 'Chrono Bauhaus Automatic Watch',
    description:
      '39mm 316L stainless steel dress watch powered by a 24-jewel Japanese automatic movement under domed sapphire glass.',
    price: 29999,
    category: 'accessories',
    image: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80',
    stock: 15,
    rating: 4.8,
    reviewCount: 86,
    sku: 'AC-4002',
    featured: true,
  },
  {
    name: 'Solstice Acetate Polarized Sunglasses',
    description:
      'Hand-finished Mazzucchelli bio-acetate frames fitted with Japanese CR-39 polarized lenses and five-barrel hinges.',
    price: 11999,
    category: 'accessories',
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80',
    stock: 40,
    rating: 4.7,
    reviewCount: 129,
    sku: 'AC-4003',
    featured: false,
  },
  {
    name: 'Vanguard RFID Leather Cardholder',
    description:
      'Slim vegetable-tanned bridle leather wallet holding up to 8 cards and folded bills with integrated RFID shielding.',
    price: 4999,
    category: 'accessories',
    image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
    stock: 75,
    rating: 4.8,
    reviewCount: 164,
    sku: 'AC-4004',
    featured: false,
  },
  {
    name: 'Hydro Insulated Titanium Flask',
    description:
      'Double-wall vacuum-insulated 600ml vessel forged from ultra-lightweight pure titanium that keeps drinks cold 24h or hot 12h.',
    price: 3999,
    category: 'accessories',
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80',
    stock: 58,
    rating: 4.7,
    reviewCount: 142,
    sku: 'AC-4005',
    featured: false,
  },
  {
    name: 'Monolith Leather Weekender Duffel',
    description:
      'Cabin-sized full-grain pebble leather duffel bag with solid brass feet, detachable padded strap, and internal shoe pocket.',
    price: 24499,
    category: 'accessories',
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
    stock: 14,
    rating: 4.9,
    reviewCount: 67,
    sku: 'AC-4006',
    featured: false,
  },
];

const seed = async () => {
  try {
    await connectDB();

    const shouldResetAll = process.argv.includes('--reset');
    logger.info('seed_started', { resetAll: shouldResetAll });

    if (shouldResetAll) {
      await Promise.all([
        User.deleteMany({}),
        Product.deleteMany({}),
        Cart.deleteMany({}),
        Order.deleteMany({}),
        PaymentTransaction.deleteMany({}),
      ]);
    } else {
      await Product.deleteMany({});
    }

    const [adminPasswordHash, userPasswordHash] = await Promise.all([
      bcrypt.hash('Admin@123', 10),
      bcrypt.hash('User@123', 10),
    ]);

    const adminUser = await User.findOneAndUpdate(
      { email: 'admin@demo.com' },
      {
        $set: {
          name: 'Alex Morgan (Admin)',
          email: 'admin@demo.com',
          password: adminPasswordHash,
          role: 'admin',
        },
      },
      { upsert: true, new: true }
    );

    const demoUser = await User.findOneAndUpdate(
      { email: 'user@demo.com' },
      {
        $set: {
          name: 'Jordan Taylor',
          email: 'user@demo.com',
          password: userPasswordHash,
          role: 'user',
        },
      },
      { upsert: true, new: true }
    );

    const insertedProducts = await Product.insertMany(PRODUCTS);

    // Seed one sample historical order for the demo user if none exist yet
    const existingDemoOrders = await Order.countDocuments({ userId: demoUser._id });
    const sampleProduct = insertedProducts[0];
    if (existingDemoOrders === 0 && sampleProduct) {
      await Order.create({
        orderNumber: 'ORD-20261201-DEMO01',
        userId: demoUser._id,
        userEmail: demoUser.email,
        userName: demoUser.name,
        items: [
          {
            productId: sampleProduct._id,
            name: sampleProduct.name,
            price: sampleProduct.price,
            image: sampleProduct.image,
            quantity: 1,
            lineTotal: sampleProduct.price,
          },
        ],
        shippingAddress: {
          fullName: 'Jordan Taylor',
          street: '12th Main, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
        },
        subtotal: sampleProduct.price,
        tax: Math.round(sampleProduct.price * 0.08 * 100) / 100,
        shipping: 0,
        total: Math.round(sampleProduct.price * 1.08 * 100) / 100,
        status: 'DELIVERED',
        transactionId: 'TXN-DEMO9F8A21C0',
        paymentMeta: {
          cardLast4: '4242',
          cardBrand: 'Visa',
          failureReason: null,
        },
        statusHistory: [
          { status: 'PENDING', note: 'Order created and awaiting payment', timestamp: new Date(Date.now() - 86400000 * 4) },
          { status: 'PAID', note: 'Payment authorized (Transaction TXN-DEMO9F8A21C0)', timestamp: new Date(Date.now() - 86400000 * 4 + 60000) },
          { status: 'SHIPPED', note: 'Dispatched from San Francisco fulfillment hub', timestamp: new Date(Date.now() - 86400000 * 2) },
          { status: 'DELIVERED', note: 'Delivered to recipient doorstep', timestamp: new Date(Date.now() - 86400000) },
        ],
      });
    }

    logger.info('seed_completed', {
      users: 2,
      products: insertedProducts.length,
      adminEmail: adminUser.email,
      demoEmail: demoUser.email,
    });

    await disconnectDB();
    process.exit(0);
  } catch (err) {
    logger.error('seed_failed', { error: err.message });
    await disconnectDB();
    process.exit(1);
  }
};

seed();
