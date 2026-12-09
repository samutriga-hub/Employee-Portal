
const express = require('express')
const mongoose = require('mongoose')
const Employee = require('../models/Employee')
const Asset = require('../models/Asset')

const router = express.Router()

// GET: Get all employees
router.get('/', async (req, res) => {
  try {
    const employees = await Employee.find()
      .populate('assignedAssets')
      .sort({ createdAt: -1 })

    res.status(200).json(employees)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: 'Failed to fetch employees' })
  }
})

// POST: Add a new employee
router.post('/', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      department,
      designation,
      assignedAssets = [],
    } = req.body

    if (!firstName || !lastName || !email || !department || !designation) {
      return res.status(400).json({
        message: 'All employee fields are required',
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: 'Please enter a valid email',
      })
    }

    if (!Array.isArray(assignedAssets)) {
      return res.status(400).json({
        message: 'Invalid asset selection',
      })
    }

    const assetIds = [...new Set(assignedAssets.map(String))]

    if (!assetIds.every((id) => mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({ message: 'Invalid asset ID' })
    }

    const assets = await Asset.find({
      _id: { $in: assetIds },
    })

    if (assets.length !== assetIds.length) {
      return res.status(400).json({
        message: 'One or more assets were not found',
      })
    }

    if (assets.some((asset) => asset.status !== 'Available')) {
      return res.status(400).json({
        message: 'Some assets are not available',
      })
    }

    const employee = await Employee.create({
      firstName,
      lastName,
      email,
      department,
      designation,
      assignedAssets: assetIds,
    })

    await Asset.updateMany(
      { _id: { $in: assetIds } },
      { $set: { status: 'Assigned' } }
    )

    const savedEmployee = await Employee.findById(employee._id)
      .populate('assignedAssets')

    res.status(201).json(savedEmployee)
  } catch (error) {
    console.error(error)

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Email already exists',
      })
    }

    res.status(500).json({
      message: 'Failed to create employee',
    })
  }
})

// PUT: Update an employee
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid employee ID' })
    }

    const employee = await Employee.findById(id)

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' })
    }

    const {
      firstName,
      lastName,
      email,
      department,
      designation,
      assignedAssets = [],
    } = req.body

    if (!firstName || !lastName || !email || !department || !designation) {
      return res.status(400).json({
        message: 'All employee fields are required',
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: 'Please enter a valid email',
      })
    }

    if (!Array.isArray(assignedAssets)) {
      return res.status(400).json({
        message: 'Invalid asset selection',
      })
    }

    const newAssetIds = [...new Set(assignedAssets.map(String))]
    const oldAssetIds = employee.assignedAssets.map((asset) =>
      asset.toString()
    )

    if (!newAssetIds.every((assetId) =>
      mongoose.Types.ObjectId.isValid(assetId)
    )) {
      return res.status(400).json({ message: 'Invalid asset ID' })
    }

    const assets = await Asset.find({
      _id: { $in: newAssetIds },
    })

    if (assets.length !== newAssetIds.length) {
      return res.status(400).json({
        message: 'One or more assets were not found',
      })
    }

    const invalidAsset = assets.some((asset) => {
      const alreadyAssigned = oldAssetIds.includes(
        asset._id.toString()
      )

      return asset.status !== 'Available' && !alreadyAssigned
    })

    if (invalidAsset) {
      return res.status(400).json({
        message: 'Some assets are not available',
      })
    }

    employee.firstName = firstName
    employee.lastName = lastName
    employee.email = email
    employee.department = department
    employee.designation = designation
    employee.assignedAssets = newAssetIds

    await employee.save()

    const removedAssetIds = oldAssetIds.filter(
      (assetId) => !newAssetIds.includes(assetId)
    )

    await Asset.updateMany(
      { _id: { $in: removedAssetIds } },
      { $set: { status: 'Available' } }
    )

    await Asset.updateMany(
      { _id: { $in: newAssetIds } },
      { $set: { status: 'Assigned' } }
    )

    const updatedEmployee = await Employee.findById(id)
      .populate('assignedAssets')

    res.status(200).json(updatedEmployee)
  } catch (error) {
    console.error(error)

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Email already exists',
      })
    }

    res.status(500).json({
      message: 'Failed to update employee',
    })
  }
})

// DELETE: Delete an employee
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid employee ID' })
    }

    const employee = await Employee.findById(id)

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' })
    }

    await Asset.updateMany(
      { _id: { $in: employee.assignedAssets } },
      { $set: { status: 'Available' } }
    )

    await Employee.findByIdAndDelete(id)

    res.status(200).json({
      message: 'Employee deleted successfully',
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      message: 'Failed to delete employee',
    })
  }
})

module.exports = router
