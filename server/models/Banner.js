import mongoose from 'mongoose';

const BannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Banner title is required'],
      trim: true
    },
    subtitle: {
      type: String,
      default: ''
    },
    badgeText: {
      type: String,
      default: 'FEATURED OFFER'
    },
    image: {
      type: String,
      default: ''
    },
    link: {
      type: String,
      default: '/shop'
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export default mongoose.model('Banner', BannerSchema);
