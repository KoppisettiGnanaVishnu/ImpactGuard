const mongoose = require("mongoose");

const apiSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, trim: true, default: "" },
    currentVersion: { type: Number, default: 1 },
    currentResponse: { type: String, required: true }, // sample response, saved as JSON text
  },
  { timestamps: true }
);

module.exports = mongoose.model("Api", apiSchema);
