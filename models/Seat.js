const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    zone: {
      type: String,
      enum: ["vip", "premium", "general"],
      required: true,
    },
    label: {
      type: String, 
      required: true,
    },
    row: {
      type: String, 
      required: true,
    },
    number: {
      type: Number, 
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["available", "held", "booked"],
      default: "available",
    },
    heldBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    heldUntil: {
      type: Date,
      default: null, 
    },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

seatSchema.index({ event: 1, zone: 1, row: 1, number: 1 }, { unique: true });

seatSchema.pre(/^find/, async function (next) {
  await mongoose.model("Seat").updateMany(
    { status: "held", heldUntil: { $lt: new Date() } },
    { status: "available", heldBy: null, heldUntil: null }
  );
  next();
});

module.exports = mongoose.model("Seat", seatSchema);