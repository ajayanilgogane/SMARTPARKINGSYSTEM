// Updated server2.js handling all three parking locations

const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();
const port = 4000; // Running server for all three locations

app.use(cors());
app.use(express.json());

// Parking data for all three locations
let parkingData = {
  "Mishal Parking MSRTC": {
    slots: Array.from({ length: 50 }, () => ({ available: true, paid: false })),
    bookings: []
  },
  "Shankar Mishra Parking": {
    slots: Array.from({ length: 50 }, () => ({ available: true, paid: false })),
    bookings: []
  },
  "Shree Swami Samarth Parking": {
    slots: Array.from({ length: 50 }, () => ({ available: true, paid: false })),
    bookings: []
  }
};

// Nodemailer setup
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: 'goganeajay@gmail.com',
    pass: 'qpdvjctuqoyeksgd'
  }
});

transporter.verify(err => {
  if (err) {
    console.error("❌ SMTP configuration error:", err);
  } else {
    console.log("✅ SMTP server is ready to send emails (server2)");
  }
});

// === ENDPOINTS === //

// Get parking status
app.get('/parkingStatus', (req, res) => {
  const location = req.query.location;
  const data = parkingData[location];

  if (!data) {
    return res.status(404).json({ message: 'Location not found' });
  }

  res.json({
    location,
    slots: data.slots.map(s => ({ available: s.available }))
  });
});

// Update parking slot status (Admin)
app.post('/updateSlotStatus', (req, res) => {
  const { slotIndex, location, status } = req.body;
  const data = parkingData[location];

  if (!data || typeof slotIndex !== 'number') {
    return res.status(400).json({ message: 'Invalid location or slotIndex' });
  }

  data.slots[slotIndex].available = (status === 'available');
  if (status === 'available') {
    data.slots[slotIndex].paid = false;
  }

  res.json({
    message: 'Slot status updated successfully',
    parkingStatus: data.slots.map(s => s.available)
  });
});

// Book a parking slot (User)
app.post('/bookSlot', (req, res) => {
  const { slotIndex, location, email, vehicleNumber } = req.body;
  const data = parkingData[location];

  if (!data || typeof slotIndex !== 'number') {
    return res.status(400).json({ message: 'Invalid location or slotIndex' });
  }

  const slot = data.slots[slotIndex];
  if (!slot.available) {
    return res.status(400).json({ message: 'Slot already booked' });
  }

  // Mark the slot as booked
  data.slots[slotIndex] = { available: false, paid: true };
  data.bookings.push({
    slotIndex: slotIndex + 1,
    vehicleNumber,
    email,
    location
  });

  // Send booking confirmation email
  const mailOptions = {
    from: 'goganeajay@gmail.com',
    to: email,
    subject: `Booking Receipt - ${location}`,
    html: `
      <h2 style="color:#2e6c80;">${location} - Booking Confirmation</h2>
      <p>Dear Customer,</p>
      <p>Your parking slot has been successfully booked at <strong>${location}</strong>.</p>
      <table style="border-collapse: collapse; width: 100%; max-width: 400px;">
        <tr><td style="border: 1px solid #ccc; padding: 8px;"><strong>Slot Number:</strong></td><td style="border: 1px solid #ccc; padding: 8px;">${slotIndex + 1}</td></tr>
        <tr><td style="border: 1px solid #ccc; padding: 8px;"><strong>Vehicle Number:</strong></td><td style="border: 1px solid #ccc; padding: 8px;">${vehicleNumber}</td></tr>
        <tr><td style="border: 1px solid #ccc; padding: 8px;"><strong>Payment Status:</strong></td><td style="border: 1px solid #ccc; padding: 8px;">Paid</td></tr>
      </table>
      <p>Thank you for using our Smart Parking System!</p>
      <p style="color:gray;">— Team Smart Parking</p>
    `
  };

  transporter.sendMail(mailOptions, (err, info) => {
    if (err) {
      console.error("❌ Email Error:", err);
      return res.status(500).json({ message: 'Slot booked, but failed to send email.' });
    }

    console.log("📧 Email sent:", info.response);

    res.json({
      message: 'Slot booked and email receipt sent.',
      parkingStatus: data.slots.map(s => s.available),
      adminDashboardData: data.bookings
    });
  });
});

app.listen(port, () => {
  console.log(`🚀 Server2 running at http://localhost:${port}`);
});
