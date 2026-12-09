
const express = require('express')
const mongoose = require('mongoose')
const Asset = require('../models/Asset')
const Employee = require('../models/Employee')

const router = express.Router()

const categories = [
  'Laptop',
  'Monitor',
  'Headphones',
  'Keyboard',
  'Mouse',
  'Other',
]

const statuses = ['Available', 'Assigned', 'In Repair', 'Returned']

// GET: Get all assets
router.get('/', async (req, res) => {
  try {
    const assets = await Asset.find().sort({ createdAt: -1 })
    res.status(200).json(assets)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Failed to fetch assets' })
  }
})

// POST: Add a new asset
router.post('/', async (req, res) => {
  try {
    const { serialNumber, name, category, status = 'Available' } = req.body

    if (!serialNumber?.trim() || !name?.trim() || !category) {
      return res.status(400).json({ message: 'All asset fields are required' })
    }

    if (!categories.includes(category)) {
      return res.status(400).json({ message: 'Invalid asset category' })
    }

    if (status !== 'Available') {
      return res.status(400).json({
        message: 'New assets must have Available status',
      })
    }

    const asset = await Asset.create({
      serialNumber: serialNumber.trim(),
      name: name.trim(),
      category,
      status: 'Available',
    })

    res.status(201).json(asset)
  } catch (error) {
    console.error(error)

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Serial number already exists',
      })
    }

    res.status(500).json({ message: 'Failed to create asset' })
  }
})

// PUT: Update an asset
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid asset ID' })
    }

    const asset = await Asset.findById(id)

    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' })
    }

    const { serialNumber, name, category, status } = req.body

    if (!serialNumber?.trim() || !name?.trim() || !category || !status) {
      return res.status(400).json({ message: 'All asset fields are required' })
    }

    if (!categories.includes(category)) {
      return res.status(400).json({ message: 'Invalid asset category' })
    }

    if (!statuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid asset status' })
    }

    const assignedEmployee = await Employee.findOne({
      assignedAssets: id,
    })

    if (assignedEmployee && status !== 'Assigned') {
      return res.status(400).json({
        message: 'Remove this asset from the employee before changing its status',
      })
    }

    if (!assignedEmployee && status === 'Assigned') {
      return res.status(400).json({
        message: 'Assign this asset through an employee record',
      })
    }

    asset.serialNumber = serialNumber.trim()
    asset.name = name.trim()
    asset.category = category
    asset.status = status

    await asset.save()

    res.status(200).json(asset)
  } catch (error) {
    console.error(error)

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Serial number already exists',
      })
    }

    res.status(500).json({ message: 'Failed to update asset' })
  }
})

// DELETE: Delete an asset
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid asset ID' })
    }

    const asset = await Asset.findById(id)

    if (!asset) {
      return res.status(404).json({ message: 'Asset not found' })
    }

    const assignedEmployee = await Employee.findOne({
      assignedAssets: id,
    })

    if (assignedEmployee) {
      return res.status(400).json({
        message: 'Cannot delete an assigned asset',
      })
    }

    await Asset.findByIdAndDelete(id)

    res.status(200).json({ message: 'Asset deleted successfully' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Failed to delete asset' })
  }
})

module.exports = router
