
const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
require('dotenv').config()

const employeeRoutes = require('./routes/employeeRoutes')
const assetRoutes = require('./routes/assetRoutes')
const activityRoutes = require('./routes/activityRoutes')
const app = express()

app.use(cors())
app.use(express.json())
app.use('/api/employees', employeeRoutes)
app.use('/api/assets', assetRoutes)
app.use('/api/activities', activityRoutes)


app.get('/', (req, res) => {
  res.send('Employee Portal Backend is Running!')
})

const PORT = process.env.PORT || 5000

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB Connected Successfully!')

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
    })
  })
  .catch((error) => {
    console.error('MongoDB Connection Failed:', error.message)
  })
