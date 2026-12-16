import mongoose from 'mongoose';

const WarehouseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Warehouse name is required'],
      trim: true
    },
    code: {
      type: String,
      required: [true, 'Warehouse code is required'],
      unique: true,
      uppercase: true,
      trim: true
    },
    location: {
      type: String,
      required: [true, 'Warehouse location is required'],
      trim: true
    },
    contactPhone: {
      type: String,
      default: ''
    },
    capacity: {
      type: Number,
      min: 0,
      default: 1000
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export default mongoose.model('Warehouse', WarehouseSchema);
