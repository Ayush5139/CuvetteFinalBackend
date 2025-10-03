const { test } = require("../Controller/usercontroller")

const route = require("express").Router()


route.get("/test",test)


module.exports = route