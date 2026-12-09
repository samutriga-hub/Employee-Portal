
const express = require('express')
const router = express.Router()
const Activity = require('../models/Activity')

// GET all activities
router.get('/', async (req, res) => {
  try {
    const activities = await Activity.find()
      .sort({ createdAt: -1 })
     

    res.status(200).json(activities)
  } catch (error) {
    res.status(500).json({
      message: 'Failed to fetch activities',
      error: error.message,
    })
  }
})

// POST new activity
router.post('/', async (req, res) => {
  try {
    const { message, type } = req.body

    const activity = await Activity.create({
      message,
      type,
    })

    res.status(201).json(activity)
  } catch (error) {
    res.status(500).json({
      message: 'Failed to save activity',
      error: error.message,
    })
  }
})

module.exports = router
