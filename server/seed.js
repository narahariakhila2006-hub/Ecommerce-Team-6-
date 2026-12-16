import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Category from './models/Category.js';
import Warehouse from './models/Warehouse.js';
import Product from './models/Product.js';
import Review from './models/Review.js';
import Coupon from './models/Coupon.js';
import Supplier from './models/Supplier.js';
import Purchase from './models/Purchase.js';
import Order from './models/Order.js';
import StockLog from './models/StockLog.js';
import Notification from './models/Notification.js';
import Banner from './models/Banner.js';
import Cart from './models/Cart.js';
import Wishlist from './models/Wishlist.js';

dotenv.config();

const seedDatabase = async () => {
  try {
    await connectDB();

    // Clear existing collections for clean repeatable seeding
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Warehouse.deleteMany({}),
      Product.deleteMany({}),
      Review.deleteMany({}),
      Coupon.deleteMany({}),
      Supplier.deleteMany({}),
      Purchase.deleteMany({}),
      Order.deleteMany({}),
      StockLog.deleteMany({}),
      Notification.deleteMany({}),
      Banner.deleteMany({}),
      Cart.deleteMany({}),
      Wishlist.deleteMany({})
    ]);

    // 1. Seed 1 Admin + 1 User per role (customer, seller, delivery)
    const admin = await User.create({
      name: 'Aarav Admin',
      email: 'admin@shopez.com',
      password: 'Password@123',
      role: 'admin',
      phone: '+91 9876543210'
    });

    const seller = await User.create({
      name: 'Priya Seller',
      email: 'seller@shopez.com',
      password: 'Password@123',
      role: 'seller',
      storeName: 'NovaTech Retail',
      phone: '+91 9876501122'
    });

    const customer = await User.create({
      name: 'Rohan Customer',
      email: 'customer@shopez.com',
      password: 'Password@123',
      role: 'user',
      phone: '+91 9123456789',
      addresses: [
        {
          label: 'Home',
          street: '42 MG Road, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
          isDefault: true
        }
      ]
    });

    const delivery = await User.create({
      name: 'Vikram Delivery',
      email: 'delivery@shopez.com',
      password: 'Password@123',
      role: 'delivery',
      phone: '+91 9988776655'
    });

    // 2. Categories
    const categories = await Category.insertMany([
      { name: 'Electronics', slug: 'electronics', description: 'Smartphones, audio, laptops and smart accessories' },
      { name: 'Fashion', slug: 'fashion', description: 'Apparel, footwear and everyday wear' },
      { name: 'Home & Kitchen', slug: 'home-kitchen', description: 'Appliances, cookware and smart home essentials' },
      { name: 'Fitness & Gear', slug: 'fitness-gear', description: 'Workout equipment, trackers and bottles' }
    ]);

    // 3. Warehouses
    const warehouses = await Warehouse.insertMany([
      { name: 'Bengaluru Central Hub', code: 'WH-BLR', location: 'Whitefield, Bengaluru', contactPhone: '080-4112233', capacity: 5000 },
      { name: 'Mumbai West Depot', code: 'WH-MUM', location: 'Andheri East, Mumbai', contactPhone: '022-6677889', capacity: 3500 }
    ]);

    // 4. Suppliers
    const suppliers = await Supplier.insertMany([
      { name: 'Karan Mehta', company: 'Apex Electronics Supply', email: 'karan@apexsupply.in', phone: '+91 9001122334', address: 'Electronic City, Bengaluru' },
      { name: 'Neha Kapoor', company: 'UrbanCraft Wholesale', email: 'neha@urbancraft.in', phone: '+91 9002233445', address: 'Lower Parel, Mumbai' }
    ]);

    // 5. Products (with realistic stock, barcodes, SKUs, and 2 low-stock items)
    const products = await Product.insertMany([
      {
        name: 'NovaSound Wireless ANC Headphones',
        sku: 'SEZ-AUD-101',
        barcode: '8901234560101',
        description: 'Active noise cancelling over-ear Bluetooth 5.3 headphones with 40-hour battery life and spatial audio.',
        price: 4999,
        discountPrice: 3999,
        category: categories[0]._id,
        seller: seller._id,
        warehouse: warehouses[0]._id,
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
        variants: [{ name: 'Color', value: 'Matte Black' }, { name: 'Color', value: 'Midnight Indigo' }],
        stock: 32,
        reorderPoint: 10,
        averageRating: 4.8,
        numReviews: 1
      },
      {
        name: 'ChronoFit Smart Watch Pro',
        sku: 'SEZ-WTC-102',
        barcode: '8901234560102',
        description: 'AMOLED fitness smartwatch with heart rate, SpO2 monitoring, GPS tracking and 10-day battery.',
        price: 6499,
        discountPrice: 5499,
        category: categories[0]._id,
        seller: seller._id,
        warehouse: warehouses[0]._id,
        image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80',
        variants: [{ name: 'Strap', value: 'Silicone Black' }, { name: 'Strap', value: 'Sport Slate' }],
        stock: 6,
        reorderPoint: 10,
        averageRating: 4.5,
        numReviews: 1
      },
      {
        name: 'KeyFlow Mechanical Keyboard RGB',
        sku: 'SEZ-KBD-103',
        barcode: '8901234560103',
        description: 'Compact 75% hot-swappable mechanical keyboard with tactile brown switches and aluminum frame.',
        price: 3899,
        discountPrice: null,
        category: categories[0]._id,
        seller: seller._id,
        warehouse: warehouses[1]._id,
        image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80',
        variants: [{ name: 'Switch', value: 'Tactile Brown' }, { name: 'Switch', value: 'Linear Red' }],
        stock: 24,
        reorderPoint: 8
      },
      {
        name: 'AeroStride Running Sneakers',
        sku: 'SEZ-FSH-201',
        barcode: '8901234560201',
        description: 'Lightweight breathable mesh running shoes with dual-density EVA cushioning for daily training.',
        price: 3299,
        discountPrice: 2699,
        category: categories[1]._id,
        seller: seller._id,
        warehouse: warehouses[1]._id,
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80',
        variants: [{ name: 'Size', value: 'UK 8' }, { name: 'Size', value: 'UK 9' }, { name: 'Size', value: 'UK 10' }],
        stock: 45,
        reorderPoint: 12
      },
      {
        name: 'UrbanWeave Minimalist Backpack',
        sku: 'SEZ-FSH-202',
        barcode: '8901234560202',
        description: 'Water-resistant 22L laptop backpack with padded 16-inch compartment and hidden anti-theft pocket.',
        price: 2199,
        discountPrice: 1799,
        category: categories[1]._id,
        seller: seller._id,
        warehouse: warehouses[0]._id,
        image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80',
        variants: [{ name: 'Color', value: 'Charcoal' }],
        stock: 4,
        reorderPoint: 8
      },
      {
        name: 'BrewMaster Espresso Pour-Over Kettle',
        sku: 'SEZ-HOM-301',
        barcode: '8901234560301',
        description: 'Stainless steel gooseneck electric kettle with precision temperature hold for specialty coffee.',
        price: 2999,
        discountPrice: 2499,
        category: categories[2]._id,
        seller: seller._id,
        warehouse: warehouses[1]._id,
        image: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=600&q=80',
        variants: [{ name: 'Capacity', value: '800ml' }],
        stock: 19,
        reorderPoint: 6
      },
      {
        name: 'Lumina Smart Desk Lamp',
        sku: 'SEZ-HOM-302',
        barcode: '8901234560302',
        description: 'Dimmable LED architect lamp with eye-care modes and built-in Qi wireless phone charging pad.',
        price: 1899,
        discountPrice: null,
        category: categories[2]._id,
        seller: seller._id,
        warehouse: warehouses[0]._id,
        image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80',
        variants: [{ name: 'Finish', value: 'Space Gray' }],
        stock: 28,
        reorderPoint: 8
      },
      {
        name: 'FlexCore Resistance Band Kit',
        sku: 'SEZ-FIT-401',
        barcode: '8901234560401',
        description: '5-level natural latex resistance band set with ankle straps, door anchor and carry pouch.',
        price: 1299,
        discountPrice: 999,
        category: categories[3]._id,
        seller: seller._id,
        warehouse: warehouses[0]._id,
        image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600&q=80',
        variants: [{ name: 'Set', value: '5-Band Pro' }],
        stock: 50,
        reorderPoint: 15
      }
    ]);

    // 6. Reviews
    await Review.insertMany([
      {
        product: products[0]._id,
        user: customer._id,
        rating: 5,
        comment: 'Crisp soundstage and impressive active noise cancellation for daily commutes.'
      },
      {
        product: products[1]._id,
        user: customer._id,
        rating: 4,
        comment: 'Very accurate step tracking and battery easily lasts over a week.'
      }
    ]);

    // 7. Coupons & Banners
    await Coupon.insertMany([
      {
        code: 'WELCOME10',
        description: '10% off on orders above ₹1,000 (up to ₹600)',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 1000,
        maxDiscount: 600,
        expiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        isActive: true
      },
      {
        code: 'SHOPEZ250',
        description: 'Flat ₹250 off on orders above ₹2,000',
        discountType: 'flat',
        discountValue: 250,
        minOrderAmount: 2000,
        expiryDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        isActive: true
      }
    ]);

    await Banner.insertMany([
      {
        title: 'Winter Tech & Retail Mega Sale',
        subtitle: 'Use code WELCOME10 for 10% instant savings across electronics and gear.',
        badgeText: 'LIMITED OFFER',
        link: '/shop',
        isActive: true
      },
      {
        title: 'Multi-Warehouse Express Dispatch',
        subtitle: 'Same-day dispatch from Bengaluru & Mumbai fulfillment hubs.',
        badgeText: 'FAST DELIVERY',
        link: '/shop',
        isActive: true
      }
    ]);

    // 8. Sample Purchases
    await Purchase.insertMany([
      {
        purchaseNumber: 'PO-202601',
        supplier: suppliers[0]._id,
        warehouse: warehouses[0]._id,
        items: [{ product: products[0]._id, quantity: 20, unitCost: 2400 }],
        totalCost: 48000,
        status: 'received',
        notes: 'Q4 initial inventory restock',
        createdBy: admin._id,
        receivedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
      },
      {
        purchaseNumber: 'PO-202602',
        supplier: suppliers[1]._id,
        warehouse: warehouses[0]._id,
        items: [{ product: products[4]._id, quantity: 25, unitCost: 1100 }],
        totalCost: 27500,
        status: 'ordered',
        notes: 'Pending warehouse arrival for low-stock backpacks',
        createdBy: admin._id
      }
    ]);

    // 9. Sample Orders (1 delivered & paid, 1 out_for_delivery assigned to delivery partner)
    await Order.insertMany([
      {
        orderNumber: 'SEZ-100401',
        user: customer._id,
        items: [
          {
            product: products[0]._id,
            seller: seller._id,
            name: products[0].name,
            image: products[0].image,
            price: 3999,
            quantity: 1,
            variant: 'Matte Black'
          }
        ],
        shippingAddress: {
          street: '42 MG Road, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
          phone: '+91 9123456789'
        },
        subtotal: 3999,
        discount: 400,
        couponCode: 'WELCOME10',
        totalAmount: 3599,
        paymentMethod: 'card',
        paymentStatus: 'paid',
        transactionId: 'TXN-SEED-9041',
        paidAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        orderStatus: 'delivered',
        deliveryPartner: delivery._id,
        deliveryCode: '4829',
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        statusHistory: [
          { status: 'pending', note: 'Order placed' },
          { status: 'confirmed', note: 'Payment confirmed' },
          { status: 'delivered', note: 'Delivered with OTP verification' }
        ]
      },
      {
        orderNumber: 'SEZ-100402',
        user: customer._id,
        items: [
          {
            product: products[1]._id,
            seller: seller._id,
            name: products[1].name,
            image: products[1].image,
            price: 5499,
            quantity: 1,
            variant: 'Silicone Black'
          }
        ],
        shippingAddress: {
          street: '42 MG Road, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
          phone: '+91 9123456789'
        },
        subtotal: 5499,
        discount: 0,
        totalAmount: 5499,
        paymentMethod: 'upi',
        paymentStatus: 'paid',
        transactionId: 'TXN-SEED-9088',
        paidAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        orderStatus: 'out_for_delivery',
        deliveryPartner: delivery._id,
        deliveryCode: '7315',
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        statusHistory: [
          { status: 'pending', note: 'Order placed' },
          { status: 'packed', note: 'Packed at Bengaluru Central Hub' },
          { status: 'out_for_delivery', note: 'Assigned to Vikram Delivery' }
        ]
      }
    ]);

    // 10. Stock Logs & Notifications
    await StockLog.insertMany([
      {
        product: products[0]._id,
        warehouse: warehouses[0]._id,
        changeType: 'purchase',
        quantityChange: 20,
        previousStock: 13,
        newStock: 33,
        referenceId: 'PO-202601',
        note: 'Supplier stock received',
        performedBy: admin._id
      },
      {
        product: products[0]._id,
        warehouse: warehouses[0]._id,
        changeType: 'sale',
        quantityChange: -1,
        previousStock: 33,
        newStock: 32,
        referenceId: 'SEZ-100401',
        note: 'Customer order SEZ-100401',
        performedBy: customer._id
      },
      {
        product: products[1]._id,
        warehouse: warehouses[0]._id,
        changeType: 'sale',
        quantityChange: -1,
        previousStock: 7,
        newStock: 6,
        referenceId: 'SEZ-100402',
        note: 'Customer order SEZ-100402',
        performedBy: customer._id
      }
    ]);

    await Notification.insertMany([
      {
        user: admin._id,
        title: 'Low Stock Alert: ChronoFit Smart Watch Pro',
        message: 'SKU SEZ-WTC-102 has 6 unit(s) remaining (reorder point: 10).',
        type: 'low_stock',
        link: '/inventory/products'
      },
      {
        user: admin._id,
        title: 'Low Stock Alert: UrbanWeave Minimalist Backpack',
        message: 'SKU SEZ-FSH-202 has 4 unit(s) remaining (reorder point: 8).',
        type: 'low_stock',
        link: '/inventory/products'
      },
      {
        user: seller._id,
        title: 'Low Stock Alert: ChronoFit Smart Watch Pro',
        message: 'SKU SEZ-WTC-102 dropped below reorder threshold (6 left).',
        type: 'low_stock',
        link: '/inventory/products'
      },
      {
        user: delivery._id,
        title: 'Assigned Delivery: SEZ-100402',
        message: 'Order SEZ-100402 is out for delivery in Indiranagar, Bengaluru (OTP: 7315).',
        type: 'delivery',
        link: '/delivery/dashboard'
      },
      {
        user: customer._id,
        title: 'Order SEZ-100402 Out for Delivery',
        message: 'Share delivery code 7315 with your delivery partner upon arrival.',
        type: 'order',
        link: '/orders'
      }
    ]);

    await Wishlist.create({ user: customer._id, products: [products[2]._id, products[5]._id] });
    await Cart.create({ user: customer._id, items: [{ product: products[3]._id, quantity: 1, variant: 'UK 9' }] });

    console.log('ShopEZ database seeded successfully!');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedDatabase();
