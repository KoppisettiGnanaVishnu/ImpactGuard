const router = require("express").Router();
const apis = require("../controllers/apiController");
const releases = require("../controllers/releaseController");

router.post("/", apis.createApi);
router.get("/", apis.getApis);
router.get("/:id", apis.getApi);
router.post("/:id/consumers", apis.addConsumer);
router.post("/:id/releases", releases.checkRelease);

module.exports = router;
