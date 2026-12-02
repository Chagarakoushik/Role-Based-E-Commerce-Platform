import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Product from './models/Product.js';
import Cart from './models/Cart.js';
import Wishlist from './models/Wishlist.js';
import Order from './models/Order.js';
import Transaction from './models/Transaction.js';

const DEMO_USERS = [
  {
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'Password123!',
    role: 'admin',
  },
  {
    name: 'Alex Salesperson',
    email: 'sales@example.com',
    password: 'Password123!',
    role: 'sales',
  },
  {
    name: 'Maya Merchant',
    email: 'sales2@example.com',
    password: 'Password123!',
    role: 'sales',
  },
  {
    name: 'Jordan Shopper',
    email: 'user@example.com',
    password: 'Password123!',
    role: 'user',
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Cart.deleteMany({}),
      Wishlist.deleteMany({}),
      Order.deleteMany({}),
      Transaction.deleteMany({}),
    ]);

    const createdUsers = [];
    for (const userData of DEMO_USERS) {
      const user = await User.create(userData);
      createdUsers.push(user);
    }

    const sales1 = createdUsers.find((u) => u.email === 'sales@example.com');
    const sales2 = createdUsers.find((u) => u.email === 'sales2@example.com');

    const sampleProducts = [
      {
        name: 'Studio ANC Wireless Headphones',
        description: 'Active noise-cancelling over-ear headphones with 40-hour battery life and spatial audio support.',
        price: 4999,
        category: 'Electronics',
        stock: 25,
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
        seller: sales1._id,
      },
      {
        name: 'Mechanical Tactile Keyboard',
        description: 'Compact 75% wireless mechanical keyboard with hot-swappable tactile switches and aluminum frame.',
        price: 3499,
        category: 'Electronics',
        stock: 18,
        imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80',
        seller: sales1._id,
      },
      {
        name: 'Minimalist Chrono Watch',
        description: 'Sapphire crystal analog wristwatch with brushed stainless steel case and genuine leather strap.',
        price: 2799,
        category: 'Accessories',
        stock: 30,
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
        seller: sales1._id,
      },
      {
        name: 'Urban Canvas Everyday Backpack',
        description: 'Water-resistant 22L commuter backpack with padded 16-inch laptop sleeve and hidden pockets.',
        price: 1899,
        category: 'Fashion',
        stock: 40,
        imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
        seller: sales2._id,
      },
      {
        name: 'Nordic Ceramic Pour-Over Set',
        description: 'Hand-glazed stoneware coffee dripper and matching carafe for clean, balanced morning brews.',
        price: 1299,
        category: 'Home & Living',
        stock: 22,
        imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800&q=80',
        seller: sales2._id,
      },
      {
        name: 'Trail Runner Performance Sneakers',
        description: 'Lightweight breathable mesh running shoes with responsive cushioning and high-traction sole.',
        price: 3299,
        category: 'Sports',
        stock: 15,
        imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
        seller: sales2._id,
      },
      {
        name: 'Clean Architecture Handbook',
        description: 'Practical guide to building maintainable software systems, modular boundaries, and scalable APIs.',
        price: 699,
        category: 'Books',
        stock: 50,
        imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&q=80',
        seller: sales1._id,
      },
      {
        name: 'Polarized Aviator Sunglasses',
        description: 'UV400 polarized lenses in a lightweight titanium alloy frame with hard protective case.',
        price: 1499,
        category: 'Accessories',
        stock: 35,
        imageUrl: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800&q=80',
        seller: sales2._id,
      },
    ];

    await Product.insertMany(sampleProducts);
    console.log(`Seeded ${createdUsers.length} users and ${sampleProducts.length} products.`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
