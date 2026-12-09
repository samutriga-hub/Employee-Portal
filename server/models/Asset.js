const mongoose = require('mongoose')

const assetSchema = new mongoose.Schema(
  {
    serialNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: ['Laptop', 'Monitor', 'Headphones', 'Keyboard', 'Mouse', 'Other'],
    },

    status: {
      type: String,
      required: true,
      enum: ['Available', 'Assigned', 'In Repair', 'Returned'],
      default: 'Available',
    },
  },
  {
    timestamps: true,
  }
)

module.exports = mongoose.model('Asset', assetSchema)