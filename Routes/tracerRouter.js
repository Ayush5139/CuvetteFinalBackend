const route = require("express").Router()
const { getAllLogs, test, getAllApicontrols, updateControls, getTracerLog } = require("../Controller/tracerController")

route.get("/getalllogs", getAllLogs)
route.get("/gettracerlog", getTracerLog)
route.get("/getapicontrol", getAllApicontrols)
route.post("/updatecontrols", updateControls)




module.exports = route