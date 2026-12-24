const mongoose = require("mongoose");

// An app that uses an API, and the fields it depends on.
const consumerSchema = new mongoose.Schema(
  {
    api: { type: mongoose.Schema.Types.ObjectId, ref: "Api", required: true, index: true },
    name: { type: String, required: true, trim: true },
    owner: { type: String, required: true, trim: true },
    fields: { type: [String], required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Consumer", consumerSchema);
