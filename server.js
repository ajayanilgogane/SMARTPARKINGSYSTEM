const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();
const port = 3000;

// Allow cross-origin requests & JSON bodies
app.use(cors());
app.use(express.json());

// Initialize parking data with 50 distinct slots per location
let parkingData = {
  "Mishal Parking MSRTC": {
    slots: Array.from({ length: 50 }, () => ({ available: true, paid: false })),
    bookings: [] // To store booking details for admin view
  },
  "Shankar Mishra Parking": {
    slots: Array.from({ length: 50 }, () => ({ available: true, paid: false })),
    bookings: [] // To store booking details for admin view
  }
};

// Configure Nodemailer with Gmail + App Password
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: 'ajaygogane22222@gmail.com',
    pass: 'eqofgyufodxlrarp'   // your 16-char App Password
  }
});

// Verify SMTP settings on startup
transporter.verify(err => {
  if (err) {
    console.error("❌ SMTP configuration error:", err);
  } else {
    console.log("✅ SMTP server is ready to send emails");
  }
});

// === ENDPOINTS === //

// 1) Get current availability for a given location
app.get('/parkingStatus', (req, res) => {
  const location = req.query.location;
  const data = parkingData[location];
  
  if (!data) {
    return res.status(404).json({ message: 'Location not found' });
  }

  res.json({
    location,
    slots: data.slots.map(s => s.available)
  });
});

// 2) Admin toggles a slot’s status manually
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

// 3) User books a slot (with payment QR & email receipt)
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

  // Mark booked & paid
  data.slots[slotIndex] = { available: false, paid: true };

  // Add booking details to the admin view
  data.bookings.push({
    slotIndex: slotIndex + 1,  // 1-based index
    vehicleNumber,
    email,
    location
  });

  // Prepare email receipt (HTML)
  const mailOptions = {
    from: 'ajaygogane22222@gmail.com',
    to: email,
    subject: `Booking Receipt - ${location}`,
    html: `
      <h2 style="color:#2e6c80;">${location} - Booking Confirmation</h2>
      <p>Dear Customer,</p>
      <p>Your parking slot has been successfully booked at <strong>${location}</strong>.</p>
      <table style="border-collapse: collapse; width: 100%; max-width: 400px;">
        <tr>
          <td style="border: 1px solid #ccc; padding: 8px;"><strong>Slot Number:</strong></td>
          <td style="border: 1px solid #ccc; padding: 8px;">${slotIndex + 1}</td>
        </tr>
        <tr>
          <td style="border: 1px solid #ccc; padding: 8px;"><strong>Vehicle Number:</strong></td>
          <td style="border: 1px solid #ccc; padding: 8px;">${vehicleNumber}</td>
        </tr>
        <tr>
          <td style="border: 1px solid #ccc; padding: 8px;"><strong>Payment Status:</strong></td>
          <td style="border: 1px solid #ccc; padding: 8px;">Paid</td>
        </tr>
      </table>
      <p>Thank you for using our Smart Parking System!</p>
      <p style="color:gray;">— Team Smart Parking</p>
    `
  };

  // Send email receipt
  transporter.sendMail(mailOptions, (err, info) => {
    if (err) {
      console.error("❌ Email Error:", err);
      return res.status(500).json({ message: 'Slot booked, but failed to send email.' });
    }
    console.log("📧 Email sent:", info.response);

    // Return updated availability array and booking details for admin dashboard
    res.json({
      message: 'Slot booked and email receipt sent.',
      parkingStatus: data.slots.map(s => s.available),
      adminDashboardData: data.bookings  // Send the latest booking details to admin dashboard
    });
  });
});

// Start listening
app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});
