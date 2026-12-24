const mongoose = require("mongoose");
const Api = require("../models/Api");
const Consumer = require("../models/Consumer");
const Release = require("../models/Release");
const { listFields, findBrokenFields } = require("../services/compare");
const { httpError } = require("../middleware/errorHandler");

async function findApi(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid API id");
  const api = await Api.findById(id);
  if (!api) throw httpError(404, "API not found");
  return api;
}

// Checks the pasted text and returns it as a JavaScript object or list.
function parseResponse(text) {
  let response;
  try {
    response = JSON.parse(text);
  } catch {
    throw httpError(400, "The response is not valid JSON");
  }
  if (listFields(response).size === 0) {
    throw httpError(400, "The response must be a JSON object or list with at least one field");
  }
  return response;
}

async function createApi(req, res) {
  const { name, description, response } = req.body || {};
  const currentResponse = JSON.stringify(parseResponse(response), null, 2);

  try {
    res.status(201).json(await Api.create({ name, description, currentResponse }));
  } catch (err) {
    if (err.code === 11000) throw httpError(409, "An API with this name already exists");
    throw err;
  }
}

async function getApis(req, res) {
  res.json(await Api.find().select("-currentResponse").sort("name"));
}

// Everything the API page needs, in one request.
async function getApi(req, res) {
  const api = await findApi(req.params.id);
  const [consumers, releases] = await Promise.all([
    Consumer.find({ api: api._id }).sort("name"),
    Release.find({ api: api._id }).sort("-createdAt"),
  ]);
  const fields = [...listFields(JSON.parse(api.currentResponse)).keys()];
  res.json({ api, fields, consumers, releases });
}

async function addConsumer(req, res) {
  const api = await findApi(req.params.id);
  const { name, owner, fields } = req.body || {};

  if (!Array.isArray(fields) || fields.length === 0) {
    throw httpError(400, "Choose at least one field");
  }
  const known = listFields(JSON.parse(api.currentResponse));
  const unknown = fields.filter((field) => !known.has(field));
  if (unknown.length) throw httpError(400, `Not in the API response: ${unknown.join(", ")}`);

  const consumer = await Consumer.create({ api: api._id, name, owner, fields });

  // Releases still waiting must also consider this new consumer.
  const openReleases = await Release.find({ api: api._id, state: "open" });
  for (const release of openReleases) {
    const brokenFields = findBrokenFields(consumer.fields, release.changes);
    if (brokenFields.length) {
      await Release.updateOne(
        { _id: release._id, state: "open" },
        { $push: { impacts: { consumer: consumer._id, name: consumer.name, owner: consumer.owner, brokenFields } } }
      );
    }
  }
  res.status(201).json(consumer);
}

module.exports = { findApi, parseResponse, createApi, getApis, getApi, addConsumer };
