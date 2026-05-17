/**
 * Seed script - creates admin user and sample data
 * Run: node config/seed.js
 */
require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const Volunteer = require('../models/Volunteer.model');
const Request = require('../models/Request.model');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/eldercare');
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Volunteer.deleteMany({}),
      Request.deleteMany({}),
    ]);
    console.log('🗑️  Cleared existing data');

    // Create Admin
    const admin = await User.create({
      name: 'System Admin',
      email: 'admin@eldercare.com',
      password: 'Admin@1234',
      role: 'admin',
      phone: '+1-000-000-0000',
    });
    console.log('👑 Admin created:', admin.email);

    // Create Elderly Users
    const elderly1 = await User.create({
      name: 'Margaret Thompson',
      email: 'margaret@example.com',
      password: 'Elder@1234',
      role: 'elderly',
      phone: '+1-555-001-0001',
    });

    const elderly2 = await User.create({
      name: 'Robert Johnson',
      email: 'robert@example.com',
      password: 'Elder@1234',
      role: 'elderly',
      phone: '+1-555-001-0002',
    });
    console.log('👴 Elderly users created');

    // Create Volunteers
    const vol1User = await User.create({
      name: 'Sarah Mitchell',
      email: 'sarah@example.com',
      password: 'Vol@1234',
      role: 'volunteer',
      phone: '+1-555-002-0001',
    });

    const vol2User = await User.create({
      name: 'James Wilson',
      email: 'james@example.com',
      password: 'Vol@1234',
      role: 'volunteer',
      phone: '+1-555-002-0002',
    });

    await Volunteer.create({
      volunteer_id: vol1User._id,
      skills: ['medical', 'first aid', 'companionship'],
      availability: true,
      verified: true,
      rating: { average: 4.8, count: 12 },
      bio: 'Retired nurse with 20 years experience. Happy to help with medical needs.',
      location: 'Downtown',
    });

    await Volunteer.create({
      volunteer_id: vol2User._id,
      skills: ['grocery', 'transportation', 'home repair'],
      availability: true,
      verified: false, // pending verification
      rating: { average: 0, count: 0 },
      bio: 'I have a car and am happy to help with errands and grocery shopping.',
      location: 'Uptown',
    });
    console.log('🙋 Volunteers created');

    // Create sample requests
    await Request.create([
      {
        user_id: elderly1._id,
        title: 'Need medicine pickup urgently',
        description: 'I urgently need my blood pressure medicine picked up from the pharmacy. I cannot move much today due to pain.',
        category: 'Medical',
        priority: 'High',
        status: 'pending',
        location: '123 Maple Street',
      },
      {
        user_id: elderly1._id,
        title: 'Weekly grocery shopping',
        description: 'Need someone to help me with weekly grocery shopping at the supermarket.',
        category: 'Grocery',
        priority: 'Medium',
        status: 'assigned',
        location: '123 Maple Street',
        assigned_volunteer: vol1User._id,
      },
      {
        user_id: elderly2._id,
        title: 'Company needed for evening',
        description: 'Feeling lonely and would appreciate some company for conversation this evening.',
        category: 'Companionship',
        priority: 'Low',
        status: 'pending',
        location: '456 Oak Avenue',
      },
    ]);
    console.log('📋 Sample requests created');

    console.log('\n✅ Seed complete!');
    console.log('─────────────────────────────');
    console.log('Admin:     admin@eldercare.com / Admin@1234');
    console.log('Elderly 1: margaret@example.com / Elder@1234');
    console.log('Elderly 2: robert@example.com / Elder@1234');
    console.log('Volunteer: sarah@example.com / Vol@1234 (verified)');
    console.log('Volunteer: james@example.com / Vol@1234 (unverified)');
    console.log('─────────────────────────────\n');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
};

seed();
