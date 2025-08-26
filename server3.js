const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Initialize 50 slots
let parkingSlots = Array.from({ length: 50 }, (_, i) => ({
  slotId: i + 1,
  available: true,
  email: null,
  vehicleNumber: null
}));

// Nodemailer transporter setup
const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: "ajaygogane224@gmail.com",
    pass: "elmevkkgajbsgcrj"  // your 16-char App Password
  }
});

// Verify SMTP
transporter.verify(err => {
  if (err) {
    console.error("❌ SMTP configuration error:", err);
  } else {
    console.log("✅ SMTP server is ready to send emails");
  }
});

// Get all slots
app.get("/getSlots", (req, res) => {
  res.json(parkingSlots);
});

// Update slot status (Admin)
app.post("/updateSlot", (req, res) => {
  const { slotId, available } = req.body;
  const slot = parkingSlots.find(s => s.slotId === slotId);
  if (!slot) {
    return res.status(400).json({ message: "Invalid slot ID." });
  }

  slot.available = available;
  if (available) {
    slot.email = null;
    slot.vehicleNumber = null;
  }

  res.json({ message: `Slot ${slotId} updated.` });
});

// Book a slot (User)
app.post("/bookSlot", async (req, res) => {
  const { slotId, email, vehicleNumber } = req.body;
  const slot = parkingSlots.find(s => s.slotId === slotId);

  if (!slot || !slot.available) {
    return res.status(400).json({ message: "Slot not available." });
  }

  // Mark as booked
  slot.available = false;
  slot.email = email;
  slot.vehicleNumber = vehicleNumber;

  const locationName = "Shankar Mishra Parking"; // (you can change if needed)

  const mailOptions = {
    from: transporter.options.auth.user,
    to: email,
    subject: `Booking Receipt - ${locationName}`,
    html: `
      <h2 style="color:#2e6c80;">${locationName} - Booking Confirmation</h2>
      <p>Dear Customer,</p>
      <p>Your parking slot has been successfully booked at <strong>${locationName}</strong>.</p>
      <table style="border-collapse: collapse; width: 100%; max-width: 400px;">
        <tr>
          <td style="border: 1px solid #ccc; padding: 8px;"><strong>Slot Number:</strong></td>
          <td style="border: 1px solid #ccc; padding: 8px;">${slot.slotId}</td>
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

  // Send email
  transporter.sendMail(mailOptions, (err, info) => {
    if (err) {
      console.error("❌ Email Error:", err);
      return res.status(500).json({ message: "Slot booked, but failed to send email." });
    }

    console.log("📧 Email sent:", info.response);

    res.json({
      message: "Slot booked and email receipt sent.",
      parkingStatus: parkingSlots.map(s => ({ slotId: s.slotId, available: s.available }))
    });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
