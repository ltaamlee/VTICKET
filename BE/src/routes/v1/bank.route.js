const express = require("express");
const router = express.Router();

const bankController = require("../../controllers/v1/bank/bank.controller");

router.get("/", bankController.list);
router.get("/:bin", bankController.detail);

module.exports = router;
