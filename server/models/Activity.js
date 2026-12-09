const mongoose = require('mongoose')

const activitySchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      default: 'info',
    },
  },
  {
    timestamps: true,
  }
)

module.exports = mongoose.model('Activity', activitySchema)