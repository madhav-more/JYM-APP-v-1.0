import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './src/models/User.model.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const adminData = {
      name: 'Admin JYM',
      email: 'admin@jym.com',
      password: '123456',
      role: 'admin',
      subscription: {
        status: 'premium',
      },
      fitnessProfile: {
        age: 30,
        gender: 'Male',
        goal: 'Muscle Gain',
        experienceLevel: 'Advanced',
      },
    };

    const existingAdmin = await User.findOne({ email: adminData.email });
    if (existingAdmin) {
      console.log('Admin user already exists');
      process.exit(0);
    }

    await User.create(adminData);
    console.log('Admin user seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();
